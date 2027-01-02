import audioOutput from './audioOutput.js';
import { loadSound, loadOnce } from './loadAudio.js';
import { duckMusic } from './music.js';

// An effect that can't start within this many milliseconds is skipped, as it
// would no longer match what is on the screen
const LATE_LIMIT = 1500;

function failAfter(time) {
  return new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error('It was not ready in time')), time);
  });
}

// A short sound that is kept in memory, so nothing has to be downloaded or
// rewound when it plays
class SoundEffect {
  constructor(path, volume = 1) {
    this.path = path;
    this.volume = volume;
    this.isMuted = false;
    this.playCount = 0;
    this.load = loadOnce(() => loadSound(path));
    this.load().catch(() => {});
  }

  // Starts from the beginning even if the sound is still playing
  async play() {
    let playCount = ++this.playCount;
    try {
      let [sound] = await Promise.race([
        Promise.all([this.load(), audioOutput.unlock()]),
        failAfter(LATE_LIMIT)
      ]);
      if (playCount === this.playCount) {
        this.start(sound);
      }
    } catch (error) {
      console.warn(`Could not play ${this.path}:`, error);
    }
  }

  start(sound) {
    let { context } = audioOutput;
    if (this.source) {
      this.source.stop();
    }
    this.source = context.createBufferSource();
    this.source.buffer = sound;
    this.output = context.createGain();
    this.source.connect(this.output).connect(context.destination);
    this.applyVolume();
    this.source.start();
    if (!this.isMuted) {
      duckMusic(sound.duration * 1000);
    }
  }

  applyVolume() {
    if (this.output) {
      this.output.gain.value = this.isMuted ? 0 : this.volume;
    }
  }

  get muted() {
    return this.isMuted;
  }

  set muted(value) {
    this.isMuted = value;
    this.applyVolume();
  }
}

export default SoundEffect;
