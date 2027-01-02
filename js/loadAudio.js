const TRIES = 5;
const FIRST_RETRY = 500;
const SAMPLE_RATE = 44100;

// Long enough for the music on a slow connection
const TIME_LIMIT = 30000;

function wait(time) {
  return new Promise(resolve => setTimeout(resolve, time));
}

// Downloads a whole file, waiting twice as long before each new try
async function loadFile(path, { tries = TRIES, gap = FIRST_RETRY } = {}) {
  try {
    let response = await fetch(path, {
      signal: AbortSignal.timeout(TIME_LIMIT)
    });
    if (!response.ok) {
      throw new Error(`${path} gave a ${response.status} error`);
    }
    return await response.blob();
  } catch (error) {
    if (tries <= 1) {
      throw error;
    }
    await wait(gap);
    return loadFile(path, { tries: tries - 1, gap: gap * 2 });
  }
}

// An offline context can decode sounds before the first click on the page
async function loadSound(path) {
  let file = await loadFile(path);
  return new OfflineAudioContext(1, 1, SAMPLE_RATE).
    decodeAudioData(await file.arrayBuffer());
}

// Loads once and remembers the result. If every try failed, the next call
// starts again.
function loadOnce(load) {
  let loading;
  return () => {
    if (!loading) {
      loading = load();
      loading.catch(() => {
        loading = null;
      });
    }
    return loading;
  };
}

export { SAMPLE_RATE, loadFile, loadSound, loadOnce };
