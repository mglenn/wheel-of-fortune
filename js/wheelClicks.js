// Six single clicks cut from Wheel Spin.mp3, one after another
const CLICK_FILE = './audio/Wheel Clicks.wav';
const CLICK_COUNT = 6;
const SAMPLE_RATE = 44100;

// Clicks closer together than this (in milliseconds) are made quieter, so that
// the wheel isn't louder at full speed
const FULL_VOLUME_GAP = 40;
const VOLUME = 0.5;

// How long the marker takes to visibly flick back once a peg slips free, in
// seconds
const FLICK_DELAY = 0.024;

let context;
let output;
let clicks;
let isMuted = false;

fetch(CLICK_FILE).
  then(response => response.arrayBuffer()).
  then(file => new OfflineAudioContext(1, 1, SAMPLE_RATE).
    decodeAudioData(file)).
  then(decoded => {
    clicks = decoded.getChannelData(0);
  });

// Mixes one click per peg into a single sound
function mixClicks(pegTimes) {
  let size = clicks.length / CLICK_COUNT;
  let length = Math.ceil(pegTimes[pegTimes.length - 1] / 1000 * SAMPLE_RATE);
  let buffer = context.createBuffer(1, length + size, SAMPLE_RATE);
  let sound = buffer.getChannelData(0);
  pegTimes.forEach((time, i) => {
    let gap = i ? time - pegTimes[i - 1] : FULL_VOLUME_GAP;
    let volume = VOLUME * Math.sqrt(Math.min(gap / FULL_VOLUME_GAP, 1)) *
      (0.8 + 0.2 * Math.random());
    let from = Math.floor(Math.random() * CLICK_COUNT) * size;
    let to = Math.round(time / 1000 * SAMPLE_RATE);
    for (let j = 0; j < size; j++) {
      sound[to + j] += clicks[from + j] * volume;
    }
  });
  return buffer;
}

const wheelClicks = {

  // Browsers only let sound start after a click or key press on the page. This
  // has to be called during one, so that a phone can spin the wheel later.
  unlock() {
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.connect(context.destination);
      this.muted = isMuted;
    }
    if (context.state !== 'running') {
      context.resume();
    }
  },

  get muted() {
    return isMuted;
  },

  set muted(value) {
    isMuted = value;
    if (output) {
      output.gain.value = isMuted ? 0 : 1;
    }
  },

  // Joins the animation wherever it has got to, allowing for the time that
  // sound takes to reach the speakers
  play({ spin, pegTimes }) {
    if (!clicks) {
      return;
    }
    this.unlock();
    let source = context.createBufferSource();
    source.buffer = mixClicks(pegTimes);
    source.connect(output);
    Promise.all([context.resume(), spin.ready]).then(() => {
      if (spin.playState === 'running') {
        let delay = context.outputLatency || context.baseLatency || 0;
        let elapsed = (performance.now() - spin.startTime) / 1000;
        source.start(0, Math.max(elapsed + delay - FLICK_DELAY, 0));
      }
    });
  }

}

export default wheelClicks;
