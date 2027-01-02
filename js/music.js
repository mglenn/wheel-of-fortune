import { loadFile, loadOnce } from './loadAudio.js';

// The music drops to this share of its volume while an effect plays
const DUCKED_LEVEL = 0.25;
const STEP_TIME = 30;
const FADE_DOWN_TIME = 90;
const FADE_UP_TIME = 500;

let tracks = [];
let level = 1;
let duckedUntil = 0;
let fadeTimer;

function fade() {
  let isDucked = performance.now() < duckedUntil;
  let step = STEP_TIME * (1 - DUCKED_LEVEL);
  level = isDucked ? Math.max(level - step / FADE_DOWN_TIME, DUCKED_LEVEL) :
    Math.min(level + step / FADE_UP_TIME, 1);
  tracks.forEach(track => track.applyVolume());
  if (level === 1 && !isDucked) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

// Makes the music quieter for a while, in milliseconds
function duckMusic(time) {
  duckedUntil = Math.max(duckedUntil, performance.now() + time);
  if (!fadeTimer) {
    fadeTimer = setInterval(fade, STEP_TIME);
  }
}

// A looping track. It plays from a copy in memory, because Safari can fail to
// replay a file from a server that only sends whole files, as ours does.
class Music {
  constructor(path) {
    this.path = path;
    this.audio = new Audio();
    this.audio.loop = true;
    this.fullVolume = 1;
    this.isWanted = false;
    this.load = loadOnce(async () => {
      this.audio.src = URL.createObjectURL(await loadFile(path));
    });
    this.load().catch(() => {});
    tracks.push(this);
  }

  // Safari needs this during a click before it lets the track play later
  unlock() {
    this.audio.load();
  }

  async play() {
    this.isWanted = true;
    try {
      await this.load();
      if (this.isWanted) {
        await this.audio.play();
      }
    } catch (error) {
      // Pausing a track that is about to start also ends up here
      if (this.isWanted) {
        console.warn(`Could not play ${this.path}:`, error);
      }
    }
  }

  pause() {
    this.isWanted = false;
    this.audio.pause();
  }

  applyVolume() {
    this.audio.volume = this.fullVolume * level;
  }

  set volume(value) {
    this.fullVolume = value;
    this.applyVolume();
  }

  get muted() {
    return this.audio.muted;
  }

  set muted(value) {
    this.audio.muted = value;
  }
}

export { Music, duckMusic };
