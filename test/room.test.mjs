// Tests the shared game's rooms against a running copy of the game:
//   npx wrangler@4 dev
//   node --test test/room.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';

const SERVER = process.env.GAME_URL || 'http://localhost:8787';

async function createRoom() {
  let response = await fetch(`${SERVER}/api/rooms`, { method: 'POST' });
  return response.json();
}

// Connects, sends one message and remembers everything that comes back
async function connect(code, hello) {
  let socket = new WebSocket(
    `${SERVER.replace('http', 'ws')}/api/rooms/${code}/socket`);
  let messages = [];
  let closed = new Promise(resolve => {
    socket.onclose = ({ code: closeCode, reason }) =>
      resolve({ code: closeCode, reason });
  });
  socket.onmessage = ({ data }) => messages.push(JSON.parse(data));
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = reject;
  });
  let client = {
    closed,
    messages,
    send: message => socket.send(JSON.stringify(message)),
    close: () => socket.close(),
    async find(isMatch) {
      for (let i = 0; i < 100; i++) {
        let message = messages.findLast(isMatch);
        if (message) {
          return message;
        }
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      throw new Error(`No match in ${JSON.stringify(messages)}`);
    }
  };
  client.send(hello);
  return client;
}

async function setUpGame(...names) {
  let { code, hostKey } = await createRoom();
  let host = await connect(code, { type: 'host', key: hostKey });
  let phones = [];
  for (let name of names) {
    let phone = await connect(code, { type: 'join', name });
    phone.seat = await phone.find(({ type }) => type === 'joined');
    phones.push(phone);
  }
  return { code, hostKey, host, phones };
}

async function getRefusal(code, hello) {
  let client = await connect(code, hello);
  let { code: closeCode, reason } = await client.closed;
  assert.equal(closeCode, 4002);
  return reason;
}

test('gives each player a seat and tells the laptop', async () => {
  let { host, phones } = await setUpGame('Anna', '  Ben  ');
  assert.deepEqual(phones.map(({ seat }) => [seat.seat, seat.name]),
    [[1, 'Anna'], [2, 'Ben']]);
  let { players } = await host.find(({ players }) =>
    players && players.length === 2);
  assert.deepEqual(players[1], { seat: 2, name: 'Ben', isConnected: true });
  host.send({ type: 'end' });
});

test('refuses players who can\'t join', async () => {
  let { code, host } = await setUpGame('Anna', 'Ben');
  assert.equal(await getRefusal(code, { type: 'join', name: ' ' }), 'name');
  assert.equal(await getRefusal(code, { type: 'join', name: 'anna' }), 'taken');
  await connect(code, { type: 'join', name: 'Cleo' });
  await host.find(({ players }) => players && players.length === 3);
  assert.equal(await getRefusal(code, { type: 'join', name: 'Dan' }), 'full');
  host.send({ type: 'end' });
});

test('refuses new players after the start', async () => {
  let { code, host, phones } = await setUpGame('Anna');
  host.send({ type: 'state', state: { stage: 'choose' } });
  await phones[0].find(({ state }) => state && state.stage === 'choose');
  assert.equal(await getRefusal(code, { type: 'join', name: 'Ben' }),
    'started');
  host.send({ type: 'end' });
});

test('refuses a wrong code or a laptop without the key', async () => {
  let { code, host } = await setUpGame();
  assert.equal(await getRefusal('AAAA', { type: 'join', name: 'Anna' }),
    'missing');
  assert.equal(await getRefusal(code, { type: 'host', key: 'guess' }),
    'missing');
  host.send({ type: 'end' });
});

test('labels each action with the seat it came from', async () => {
  let { host, phones } = await setUpGame('Anna', 'Ben');
  phones[1].send({ type: 'action', seat: 1, action: { type: 'spin' } });
  assert.deepEqual(await host.find(({ type }) => type === 'action'),
    { type: 'action', seat: 2, action: { type: 'spin' } });
  host.send({ type: 'end' });
});

test('ignores a phone that pretends to be the laptop', async () => {
  let { host, phones } = await setUpGame('Anna');
  phones[0].send({ type: 'state', state: { stage: 'over' } });
  phones[0].send({ type: 'end' });
  phones[0].send({ type: 'action', action: { type: 'spin' } });
  await host.find(({ type }) => type === 'action');
  assert.ok(phones[0].messages.every(({ state }) =>
    !state || state.stage === 'lobby'));
  host.send({ type: 'end' });
});

test('gives a seat back after a phone drops out', async () => {
  let { code, host, phones } = await setUpGame('Anna', 'Ben');
  let { token } = phones[1].seat;
  host.send({ type: 'state', state: { stage: 'choose' } });
  phones[1].send({ type: 'away', isAway: true });
  await host.find(({ players }) => players && players[1] &&
    !players[1].isConnected);
  phones[1].close();
  let back = await connect(code, { type: 'join', token });
  assert.equal((await back.find(({ type }) => type === 'joined')).seat, 2);
  let latest = await back.find(({ type }) => type === 'update');
  assert.equal(latest.state.stage, 'choose');
  back.close();
  await new Promise(resolve => setTimeout(resolve, 200));
  let byName = await connect(code, { type: 'join', name: 'ben' });
  assert.equal((await byName.find(({ type }) => type === 'joined')).seat, 2);
  host.send({ type: 'end' });
});

test('never shows one player\'s token to another', async () => {
  let { host, phones } = await setUpGame('Anna', 'Ben');
  await phones[0].find(({ players }) => players && players.length === 2);
  assert.ok(![...host.messages, ...phones[0].messages].some(message =>
    JSON.stringify(message).includes(phones[1].seat.token)));
  host.send({ type: 'end' });
});

test('closes the room and frees the code at the end', async () => {
  let { code, host, phones } = await setUpGame('Anna');
  host.send({ type: 'end' });
  assert.deepEqual(await phones[0].closed, { code: 4000, reason: 'ended' });
  assert.equal(await getRefusal(code, { type: 'join', name: 'Anna' }),
    'missing');
});
