import { GameRoom } from './GameRoom.js';

// No vowels, so that a code never spells a word, and no Y to mistake for V
const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ';
const CODE_LENGTH = 4;
const CODE_ATTEMPTS = 10;

function makeCode() {
  let picks = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(picks, pick => CODE_LETTERS[pick % CODE_LETTERS.length]).
    join('');
}

async function createRoom(env) {
  for (let i = 0; i < CODE_ATTEMPTS; i++) {
    let code = makeCode();
    let hostKey = await env.ROOMS.getByName(code).create();
    if (hostKey) {
      return Response.json({ code, hostKey });
    }
  }
  return Response.json({ error: 'No free codes' }, { status: 503 });
}

// The game's own files are served before this runs, so only the shared game's
// requests and missing pages arrive here
export default {
  fetch(request, env) {
    let { pathname } = new URL(request.url);
    if (pathname === '/api/rooms' && request.method === 'POST') {
      return createRoom(env);
    }
    let match = pathname.match(/^\/api\/rooms\/([A-Z]{4})\/socket$/);
    if (match && request.headers.get('Upgrade') === 'websocket') {
      return env.ROOMS.getByName(match[1]).fetch(request);
    }
    return new Response('Not found', { status: 404 });
  }
};

export { GameRoom };
