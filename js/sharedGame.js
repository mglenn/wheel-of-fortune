import connectToRoom from './roomConnection.js';
import drawQrCode from './vendor/qrcode.js';

const STORAGE_KEY = 'shared-game';
const CHECK_GAP = 20000;

let connection;
let checkTimer;
let lastState = { stage: 'lobby' };

function showProblem(text) {
  $('.lobby-note').text(text).addClass('name-needed');
}

function drawCode(link) {
  let qrCode = drawQrCode(0, 'M');
  qrCode.addData(link);
  qrCode.make();
  $('.lobby-qr').html(qrCode.createSvgTag({ scalable: true, margin: 2 }));
}

// The laptop's side of a shared game. It shows the code and who has joined,
// and keeps the phones up to date with the game.
const sharedGame = {
  isOpen: false,
  players: [],
  onAction: null,
  onPlayers: null,

  // Carries on with the same code if the page was refreshed
  resume() {
    let saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      this.connect(JSON.parse(saved));
    }
    return Boolean(saved);
  },

  create() {
    return fetch('/api/rooms', { method: 'POST' }).
      then(response => {
        if (!response.ok) {
          throw new Error(`The room gave a ${response.status} error`);
        }
        return response.json();
      }).
      then(room => {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(room));
        this.connect(room);
      });
  },

  connect({ code, hostKey }) {
    let isConnected = false;
    this.isOpen = true;
    this.players = [];
    this.displayCode(code);
    connection = connectToRoom(code, {
      getHello: () => ({ type: 'host', key: hostKey }),
      onMessage: message => this.hear(message),
      onStatus: isOnline => {
        // The phones may have missed something while this was disconnected
        if (isOnline && !isConnected) {
          this.publish(lastState);
        }
        isConnected = isOnline;
        $('body').toggleClass('room-offline', !isOnline);
      },
      onEnd: reason => this.forget(reason)
    });
    clearInterval(checkTimer);
    checkTimer = setInterval(() =>
      connection.send({ type: 'check' }), CHECK_GAP);
  },

  displayCode(code) {
    $('.game-code').text(code);
    $('.join-address').text(`${location.host}/join`);
    $('.lobby-note').text('Waiting for players to join').
      removeClass('name-needed');
    drawCode(`${location.origin}/join?code=${code}`);
    this.displayPlayers();
  },

  hear(message) {
    if (message.type === 'players') {
      this.players = message.players;
      this.displayPlayers();
      this.onPlayers();
    } else if (message.type === 'action' && message.action) {
      this.onAction(message.seat, message.action);
    }
  },

  displayPlayers() {
    [1, 2, 3].forEach(seat => {
      let player = this.players.find(each => each.seat === seat);
      let slot = $(`.lobby-player[data-seat="${seat}"]`);
      slot.toggleClass('joined', Boolean(player)).
        toggleClass('phone-away', Boolean(player) && !player.isConnected);
      slot.find('.lobby-player-name').
        text(player ? player.name : 'Waiting for a player');
    });
    $('.shared-start').prop('disabled', !this.players.length);
    if (this.players.length) {
      $('.lobby-note').text(this.players.length === 3 ?
        'Everyone\'s here' : 'Start when everyone has joined').
        removeClass('name-needed');
    }
  },

  publish(state) {
    lastState = state;
    if (this.isOpen) {
      connection.send({ type: 'state', state });
    }
  },

  removePlayer(seat) {
    connection.send({ type: 'remove', seat });
  },

  // Closes the room for everyone, so the code stops working
  close() {
    connection.send({ type: 'end' });
    connection.close();
    this.forget();
  },

  // A game that is already being played carries on without the phones
  forget(reason) {
    clearInterval(checkTimer);
    sessionStorage.removeItem(STORAGE_KEY);
    this.isOpen = false;
    this.players = [];
    this.displayPlayers();
    $('.shared-start').prop('disabled', true);
    if (reason) {
      showProblem(reason === 'Opened elsewhere' ?
        'This game is open in another tab' :
        'This code has expired. Go back to get a new one');
      this.onPlayers();
    }
  }
};

export default sharedGame;
