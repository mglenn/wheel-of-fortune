/* global WebSocketPair, WebSocketRequestResponsePair */
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 3;
const MAX_NAME_LENGTH = 16;
const MAX_SOCKETS = 20;
const MAX_MESSAGE_LENGTH = 16000;
const HOUR = 60 * 60 * 1000;

// A room is deleted once its game has been left alone for this long
const ROOM_LIFETIME = 6 * HOUR;

// Phones send a ping every 15 seconds. One that goes quiet for this long has
// locked, lost its signal or closed the page.
const QUIET_LIMIT = 50 * 1000;

// Browsers don't try to reconnect after a code of 4000 or more
const CLOSED = 4000;
const REPLACED = 4001;
const REFUSED = 4002;

const REFUSALS = {
  missing: 'There\'s no game with that code',
  name: 'Enter your name',
  taken: 'Someone is already using that name',
  started: 'That game has already started',
  full: 'That game already has three players'
};

function send(socket, message) {
  try {
    socket.send(JSON.stringify(message));
  } catch (error) {
    // The socket has just closed, which webSocketClose deals with
  }
}

function getInfo(socket) {
  return socket.deserializeAttachment() || {};
}

function setInfo(socket, changes) {
  socket.serializeAttachment({ ...getInfo(socket), ...changes });
}

function cleanName(name) {
  return String(name || '').replace(/[\p{C}\s]+/gu, ' ').trim().
    slice(0, MAX_NAME_LENGTH).trim();
}

// Passes messages between one laptop and its players' phones. The laptop runs
// the game, so the room never knows the answer to the puzzle. Everything it
// needs is stored, because Cloudflare unloads it whenever nobody is talking.
export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(async () => {
      this.room = await ctx.storage.get('room');
    });
  }

  // Returns the key that proves who the laptop is, or null if the code is taken
  async create() {
    if (this.room) {
      return null;
    }
    this.room = {
      hostKey: crypto.randomUUID(),
      players: [],
      state: { stage: 'lobby' },
      updatedAt: Date.now()
    };
    this.save();
    await this.ctx.storage.setAlarm(Date.now() + ROOM_LIFETIME);
    return this.room.hostKey;
  }

  save() {
    this.ctx.storage.put('room', this.room);
  }

  fetch() {
    if (this.ctx.getWebSockets().length >= MAX_SOCKETS) {
      return new Response('Too many connections', { status: 429 });
    }
    let [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, data) {
    let message;
    try {
      message = data.length <= MAX_MESSAGE_LENGTH && JSON.parse(data);
    } catch (error) {
      return;
    }
    if (!message || typeof message !== 'object') {
      return;
    }
    if (!this.room) {
      return this.refuse(socket, 'missing');
    }
    let { role } = getInfo(socket);
    if (role === 'host') {
      this.hearHost(socket, message);
    } else if (role === 'player') {
      this.hearPlayer(socket, message);
    } else if (message.type === 'host') {
      this.addHost(socket, message);
    } else if (message.type === 'join') {
      this.addPlayer(socket, message);
    }
  }

  webSocketClose(socket) {
    this.drop(socket);
  }

  webSocketError(socket) {
    this.drop(socket);
  }

  drop(socket) {
    let { role } = getInfo(socket);
    setInfo(socket, { role: null });
    if (role && this.room) {
      this.tellEveryone();
    }
  }

  // Each connection replaces an older one from the same laptop or player
  replace(role, seat) {
    this.getSockets(role).
      filter(socket => getInfo(socket).seat === seat).
      forEach(socket => this.close(socket, REPLACED, 'Opened elsewhere'));
  }

  close(socket, code, reason) {
    setInfo(socket, { role: null });
    socket.close(code, reason);
  }

  refuse(socket, reason) {
    send(socket, { type: 'refused', reason, message: REFUSALS[reason] });
    this.close(socket, REFUSED, reason);
  }

  addHost(socket, { key }) {
    if (key !== this.room.hostKey) {
      return this.refuse(socket, 'missing');
    }
    this.replace('host');
    setInfo(socket, { role: 'host' });
    this.tellEveryone();
  }

  hearHost(socket, message) {
    if (message.type === 'state' && message.state) {
      this.room.state = message.state;
      this.room.updatedAt = Date.now();
      this.save();
      this.tellPhones();
    } else if (message.type === 'remove' && !this.hasStarted()) {
      this.removePlayer(message.seat);
    } else if (message.type === 'end') {
      return this.end();
    } else if (message.type === 'check' &&
      getInfo(socket).seen !== this.describePlayers()) {
      // A phone has gone quiet without saying so
      this.tellEveryone();
    }
  }

  hasStarted() {
    return this.room.state.stage !== 'lobby';
  }

  // A phone that reloads or reconnects gets its seat back with its token. One
  // that has lost the token can use its old name, if that phone is gone.
  findSeat(name, token) {
    let { players } = this.room;
    let sameName = players.find(player =>
      player.name.toLowerCase() === name.toLowerCase());
    let player = players.find(each => token && each.token === token);
    if (player) {
      return { player };
    }
    if (!name) {
      return { refusal: 'name' };
    }
    if (sameName) {
      return this.isConnected(sameName.seat) ? { refusal: 'taken' } :
        { player: sameName };
    }
    if (this.hasStarted()) {
      return { refusal: 'started' };
    }
    if (players.length >= MAX_PLAYERS) {
      return { refusal: 'full' };
    }
    return { player: this.createPlayer(name) };
  }

  createPlayer(name) {
    let { players } = this.room;
    let seat = [1, 2, 3].find(number =>
      !players.some(player => player.seat === number));
    let player = { seat, name, token: crypto.randomUUID() };
    players.push(player);
    players.sort((a, b) => a.seat - b.seat);
    this.save();
    return player;
  }

  addPlayer(socket, { name, token }) {
    let { player, refusal } = this.findSeat(cleanName(name), token);
    if (refusal) {
      return this.refuse(socket, refusal);
    }
    this.replace('player', player.seat);
    setInfo(socket, {
      role: 'player', seat: player.seat, isAway: false, since: Date.now()
    });
    send(socket, { type: 'joined', ...player });
    this.tellEveryone();
  }

  removePlayer(seat) {
    this.getSockets('player').
      filter(socket => getInfo(socket).seat === seat).
      forEach(socket => this.close(socket, CLOSED, 'removed'));
    this.room.players = this.room.players.filter(player =>
      player.seat !== seat);
    this.save();
    this.tellEveryone();
  }

  // The laptop decides if an action is allowed, such as whose turn it is. The
  // seat comes from the connection, so a phone can't act for anyone else.
  hearPlayer(socket, message) {
    let { seat } = getInfo(socket);
    if (message.type === 'action') {
      this.getSockets('host').forEach(host =>
        send(host, { type: 'action', seat, action: message.action }));
    } else if (message.type === 'away') {
      setInfo(socket, { isAway: Boolean(message.isAway) });
      this.tellEveryone();
    } else if (message.type === 'leave' && !this.hasStarted()) {
      this.removePlayer(seat);
    }
  }

  getSockets(role) {
    return this.ctx.getWebSockets().filter(socket =>
      socket.readyState === WebSocket.OPEN && getInfo(socket).role === role);
  }

  isConnected(seat) {
    return this.getSockets('player').some(socket => {
      let info = getInfo(socket);
      let ping = this.ctx.getWebSocketAutoResponseTimestamp(socket);
      let lastHeard = Math.max(ping ? ping.getTime() : 0, info.since);
      return info.seat === seat && !info.isAway &&
        Date.now() - lastHeard < QUIET_LIMIT;
    });
  }

  // Leaves out the tokens, which are secret
  getPlayers() {
    return this.room.players.map(({ seat, name }) =>
      ({ seat, name, isConnected: this.isConnected(seat) }));
  }

  describePlayers() {
    return JSON.stringify(this.getPlayers());
  }

  tellEveryone() {
    let players = this.getPlayers();
    this.getSockets('host').forEach(host => {
      setInfo(host, { seen: JSON.stringify(players) });
      send(host, { type: 'players', players });
    });
    this.tellPhones();
  }

  tellPhones() {
    let update = {
      type: 'update',
      state: this.room.state,
      players: this.getPlayers(),
      isHostConnected: this.getSockets('host').length > 0
    };
    this.getSockets('player').forEach(phone => send(phone, update));
  }

  async end() {
    this.ctx.getWebSockets().forEach(socket =>
      this.close(socket, CLOSED, 'ended'));
    this.room = undefined;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async alarm() {
    let expiry = this.room ? this.room.updatedAt + ROOM_LIFETIME : 0;
    if (expiry > Date.now()) {
      await this.ctx.storage.setAlarm(expiry);
    } else {
      await this.end();
    }
  }
}
