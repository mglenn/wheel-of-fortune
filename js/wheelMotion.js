// Angles are in degrees, clockwise from the top of the wheel before it is
// tilted back. The marker sits at the front.
const MARKER_ANGLE = 180;
const FULL_SPINS = 4;
const RAMP_DURATION = 1000;
const SLOW_DURATION = 4300;
const SPIN_DURATION = RAMP_DURATION + SLOW_DURATION;
const KEYFRAMES = 200;

const PEG_COUNT = 72;
const PEG_SPACING = 360 / PEG_COUNT;
const PEG_RADIUS = 0.984;
const PEG_HEIGHT = 0.12;
const PEG_WIDTH = 5;

// How far a peg drags the marker: it touches slightly early because both have
// some width, then slips free
const PEG_CONTACT = 0.6;
const PEG_RELEASE = 2;
const SPRING_STIFFNESS = 14400;
const SPRING_DAMPING = 70;

let wheelAngle = 0;
let markerPush = 0;
let markerSpeed = 0;

function mod(value, size) {
  return (value % size + size) % size;
}

function toRadians(degrees) {
  return degrees * Math.PI / 180;
}

// How much of the spin is complete (0 to 1) after a number of milliseconds. The
// wheel speeds up smoothly during the ramp, then slows to a stop. The shares
// are set so that the speed is the same on both sides of the join.
function spinProgress(time) {
  let slowShare = 1 / (1 + 1.5 * RAMP_DURATION / SLOW_DURATION);
  let rampShare = 1 - slowShare;
  if (time < RAMP_DURATION) {
    let t = time / RAMP_DURATION;
    return rampShare * (2 * Math.pow(t, 3) - Math.pow(t, 4));
  }
  let left = 1 - Math.min((time - RAMP_DURATION) / SLOW_DURATION, 1);
  return rampShare + slowShare * (1 - Math.pow(left, 3));
}

// Matches the CSS perspective, so pegs drawn on the canvas sit on the wheel
function getCamera() {
  let style = getComputedStyle(document.querySelector('.wheel-tilt'));
  let tilt = toRadians(parseFloat(style.getPropertyValue('--tilt')));
  let radius = parseFloat(style.width) / 2;
  let canvas = document.querySelector('.wheel-pegs');
  return {
    distance: parseFloat(style.perspective),
    sin: Math.sin(tilt),
    cos: Math.cos(tilt),
    radius,
    centerX: parseFloat(getComputedStyle(canvas).width) / 2,
    centerY: parseFloat(style.top) + radius
  };
}

function project(camera, angle, height) {
  let reach = camera.radius * PEG_RADIUS;
  let x = reach * Math.sin(toRadians(angle));
  let y = -reach * Math.cos(toRadians(angle));
  let depth = y * camera.sin + height * camera.cos;
  let scale = camera.distance / (camera.distance - depth);
  return {
    x: camera.centerX + x * scale,
    y: camera.centerY + (y * camera.cos - height * camera.sin) * scale,
    scale
  };
}

function strokePeg(context, base, top, shift, width, color) {
  context.strokeStyle = color;
  context.lineWidth = width * base.scale;
  context.beginPath();
  context.moveTo(base.x + shift * base.scale, base.y);
  context.lineTo(top.x + shift * top.scale, top.y);
  context.stroke();
}

function drawPegs() {
  let camera = getCamera();
  let canvas = document.querySelector('.wheel-pegs');
  let style = getComputedStyle(canvas);
  let ratio = window.devicePixelRatio || 1;
  let width = parseFloat(style.width);
  let height = parseFloat(style.height);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  let context = canvas.getContext('2d');
  context.scale(ratio, ratio);
  context.lineCap = 'round';
  let pegs = [];
  for (let i = 0; i < PEG_COUNT; i++) {
    let angle = wheelAngle + (i + 0.5) * PEG_SPACING;
    pegs.push({
      base: project(camera, angle, 0),
      top: project(camera, angle, PEG_HEIGHT * camera.radius)
    });
  }
  pegs.sort((a, b) => a.base.y - b.base.y);
  pegs.forEach(({ base, top }) => {
    strokePeg(context, base, top, 0, PEG_WIDTH, '#37355c');
    strokePeg(context, base, top, -0.3, PEG_WIDTH * 0.62, '#9a98cc');
    strokePeg(context, base, top, -0.9, PEG_WIDTH * 0.22, '#f4f2ff');
  });
}

function drawMarker() {
  let camera = getCamera();
  let marker = document.querySelector('.wheel-marker');
  let front = project(camera, MARKER_ANGLE, PEG_HEIGHT * camera.radius / 2);
  let reach = camera.radius * PEG_RADIUS * front.scale;
  let pushed = reach * Math.sin(toRadians(markerPush));
  let length = parseFloat(getComputedStyle(marker).
    getPropertyValue('--marker-reach'));
  marker.style.transform = `rotate(${-Math.atan(pushed / length)}rad)`;
}

// Moves the marker on by one millisecond
function stepMarker() {
  let pegTravel = mod(wheelAngle + PEG_SPACING / 2 - MARKER_ANGLE +
    PEG_CONTACT, PEG_SPACING);
  markerSpeed -= (SPRING_STIFFNESS * markerPush +
    SPRING_DAMPING * markerSpeed) / 1000;
  markerPush += markerSpeed / 1000;
  if (pegTravel < PEG_RELEASE && markerPush < pegTravel) {
    markerPush = pegTravel;
    markerSpeed = 0;
  }
}

// When each peg slips free of the marker, in milliseconds from the start
function getPegTimes(start, turn) {
  let countPegs = time => Math.floor((start + turn * spinProgress(time) +
    PEG_SPACING / 2 - MARKER_ANGLE + PEG_CONTACT - PEG_RELEASE) / PEG_SPACING);
  let times = [];
  for (let time = 1; time <= SPIN_DURATION; time++) {
    if (countPegs(time) > countPegs(time - 1)) {
      times.push(time);
    }
  }
  return times;
}

function drawFrame() {
  drawPegs();
  drawMarker();
}

function spinTo(wedgeAngle) {
  let circle = document.querySelector('.wheel-circle');
  let start = wheelAngle;
  let turn = FULL_SPINS * 360 + mod(MARKER_ANGLE - wedgeAngle - start, 360);
  // Sampled from the same curve as the pegs below, so they stay in step
  let frames = Array.from({ length: KEYFRAMES + 1 }, (_, i) => {
    let angle = start + turn * spinProgress(SPIN_DURATION * i / KEYFRAMES);
    return { transform: `rotate(${angle}deg)` };
  });
  let spin = circle.animate(frames, {
    duration: SPIN_DURATION,
    fill: 'forwards'
  });
  let elapsed = 0;

  function advance() {
    let now = Math.min(spin.currentTime || 0, SPIN_DURATION);
    let done = spin.playState === 'finished';
    // After the wheel stops, give the marker a moment to spring back
    let target = done ? Math.max(elapsed + 16, SPIN_DURATION) : now;
    while (elapsed < target) {
      elapsed++;
      wheelAngle = start + turn * spinProgress(elapsed);
      stepMarker();
    }
    if (done && elapsed > SPIN_DURATION + 300) {
      wheelAngle = mod(start + turn, 360);
      markerPush = 0;
      markerSpeed = 0;
      circle.style.transform = `rotate(${wheelAngle}deg)`;
      spin.cancel();
    } else {
      requestAnimationFrame(advance);
    }
    drawFrame();
  }

  requestAnimationFrame(advance);
  return { spin, pegTimes: getPegTimes(start, turn) };
}

export { drawFrame, getPegTimes, spinTo, SPIN_DURATION };
