import audioOutput from './audioOutput.js';
import { SAMPLE_RATE, loadOnce, loadSound } from './loadAudio.js';

// Six single clicks cut from Wheel Spin.mp3, one after another
const CLICK_FILE = './audio/Wheel Clicks.wav';
const CLICK_COUNT = 6;

// Clicks closer together than this (in milliseconds) are made quieter, so that
// the wheel isn't louder at full speed
const FULL_VOLUME_GAP = 40;
const VOLUME = 0.5;

// How long the marker takes to visibly flick back once a peg slips free, in
// seconds
const FLICK_DELAY = 0.024;

let output;
let clicks;
let isMuted = false;

const loadClicks = loadOnce(async () => {
  clicks = (await loadSound(CLICK_FILE)).getChannelData(0);
});
loadClicks().catch(() => {});

// Mixes one click per peg into a single sound
function mixClicks(pegTimes) {
  let size = clicks.length / CLICK_COUNT;
  let length = Math.ceil(pegTimes[pegTimes.length - 1] / 1000 * SAMPLE_RATE);
  let buffer = audioOutput.context.createBuffer(1, length + size, SAMPLE_RATE);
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
      // Tries again in time for the next spin
      loadClicks().catch(error =>
        console.warn(`Could not load ${CLICK_FILE}:`, error));
      return;
    }
    let unlocked = audioOutput.unlock();
    let { context } = audioOutput;
    if (!output) {
      output = context.createGain();
      output.connect(context.destination);
      this.muted = isMuted;
    }
    let source = context.createBufferSource();
    source.buffer = mixClicks(pegTimes);
    source.connect(output);
    Promise.all([unlocked, spin.ready]).then(() => {
      if (spin.playState === 'running') {
        let delay = context.outputLatency || context.baseLatency || 0;
        let elapsed = (performance.now() - spin.startTime) / 1000;
        source.start(0, Math.max(elapsed + delay - FLICK_DELAY, 0));
      }
    });
  }

}

export default wheelClicks;
