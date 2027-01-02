// Tests how sounds are downloaded:
//   node --test test/loadAudio.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFile, loadOnce } from '../js/loadAudio.js';

// Answers each request with the next result
function mockFetch(t, results) {
  return t.mock.method(globalThis, 'fetch', async () => {
    let result = results.shift();
    if (result === 'offline') {
      throw new TypeError('Failed to fetch');
    }
    return new Response('sound', { status: result });
  });
}

test('a failed download is tried again', async t => {
  let fetch = mockFetch(t, ['offline', 500, 200]);
  let file = await loadFile('a.mp3', { gap: 1 });
  assert.equal(await file.text(), 'sound');
  assert.equal(fetch.mock.callCount(), 3);
});

test('a download gives up after the last try', async t => {
  let fetch = mockFetch(t, ['offline', 404, 200]);
  await assert.rejects(loadFile('a.mp3', { tries: 2, gap: 1 }), /404/);
  assert.equal(fetch.mock.callCount(), 2);
});

test('a sound loads once, but starts again after failing', async () => {
  let results = [Promise.reject(new Error('offline')), 'sound'];
  let load = loadOnce(async () => results.shift());
  await assert.rejects(load());
  assert.equal(await load(), 'sound');
  assert.equal(await load(), 'sound');
});
