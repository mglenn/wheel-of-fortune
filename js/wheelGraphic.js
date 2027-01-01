const RIM = 480;
const HUB = 190;
const TEXT_START = 462;
const TEXT_END = 205;
const CAP_HEIGHT = 0.65;
const LETTER_WIDTH = 0.6;
const MAX_STRETCH = 1.5;
const BONUS_LETTER_BASE = 372;
const BONUS_LETTER_SIZE = 92;
const STAR_RADIUS = 402;
// Where the stars go for each number of stars, around the middle of the letters
const STAR_PLACES = {
  1: [[0, 0]],
  2: [[0, -19], [0, 19]],
  3: [[-19, -16], [19, -16], [0, 18]]
};

// Everything is drawn for the wedge at the top of the wheel, centred on (0, 0),
// then rotated into place.

function drawLetter(letter, baseline, size, stretch, className) {
  return `<text class="${className}" transform="translate(0 ${-baseline}) ` +
    `scale(${stretch.toFixed(2)} 1)" font-size="${size.toFixed(1)}">` +
    `${letter}</text>`;
}

// Stacks letters from the rim towards the hub, shrinking as the wedge narrows
function drawStack(letters, start, end, wedgeAngle, className) {
  let gap = 6;
  let weights = letters.map((letter, i) => {
    return letter === '$' ? 0.7 : 1.15 - 0.4 * i / letters.length;
  });
  let totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let room = start - end - gap * (letters.length - 1);
  let radius = start;
  return letters.map((letter, i) => {
    let height = Math.min(room * weights[i] / totalWeight, 80);
    let size = height / CAP_HEIGHT;
    let baseline = radius - height;
    let wedgeWidth = 2 * baseline * Math.tan(wedgeAngle * Math.PI / 360);
    let stretch = Math.min(wedgeWidth * 0.72 / (size * LETTER_WIDTH),
      MAX_STRETCH);
    radius = baseline - gap;
    return drawLetter(letter, baseline, size, stretch, className);
  }).join('');
}

function drawLabel(value, wedgeAngle) {
  if (value === 'LOSE A TURN') {
    return drawLetter('LOSE', 430, 42, 1, 'wheel-ink') +
      drawLetter('A', 402, 28, 1, 'wheel-ink') +
      drawStack([...'TURN'], 392, TEXT_END, wedgeAngle, 'wheel-ink');
  }
  if (value === 'BANKRUPT') {
    return drawStack([...value], TEXT_START, TEXT_END, wedgeAngle,
      'wheel-bankrupt');
  }
  return drawStack([...`$${value}`], TEXT_START, TEXT_END, wedgeAngle,
    'wheel-number');
}

function drawStar(x, y) {
  let points = Array.from({ length: 10 }, (_, i) => {
    let reach = i % 2 ? 7 : 17;
    let angle = i * Math.PI / 5;
    return `${(x + reach * Math.sin(angle)).toFixed(1)},` +
      `${(y - reach * Math.cos(angle)).toFixed(1)}`;
  });
  return `<polygon class="bonus-letter" points="${points.join(' ')}"/>`;
}

// A letter or some stars, with the slot that holds the envelope below
function drawBonusLabel(label) {
  let slot = '<rect class="bonus-slot" x="-6" y="-345" width="12" ' +
    'height="125" rx="2"/><path class="bonus-envelope" d="M0 -340V-225"/>';
  if (label[0] === '★') {
    return slot + STAR_PLACES[label.length].map(([x, y]) =>
      drawStar(x, y - STAR_RADIUS)).join('');
  }
  return slot + drawLetter(label, BONUS_LETTER_BASE, BONUS_LETTER_SIZE, 1,
    'bonus-letter');
}

function drawBonusHub() {
  let lights = Array.from({ length: 8 }, (_, i) =>
    '<circle class="bonus-light" cy="-176" r="6" ' +
      `transform="rotate(${i * 45})"/>`
  ).join('');
  return '<defs><radialGradient id="bonus-hub" cx=".4" cy=".35" r=".75">' +
    '<stop offset="0" stop-color="#fdfdff"/>' +
    '<stop offset=".55" stop-color="#c3c8dc"/>' +
    '<stop offset="1" stop-color="#7d86ad"/></radialGradient></defs>' +
    `<circle class="bonus-ring" r="${HUB}"/>${lights}` +
    '<circle class="bonus-hub" r="160" fill="url(#bonus-hub)"/>';
}

function drawWedge(label, color, index, wedgeAngle) {
  let half = wedgeAngle * Math.PI / 360;
  let x = (RIM * Math.sin(half)).toFixed(2);
  let y = (-RIM * Math.cos(half)).toFixed(2);
  return `<g transform="rotate(${index * wedgeAngle})">` +
    `<path class="wheel-wedge" fill="${color}" ` +
    `d="M0 0L-${x} ${y}A${RIM} ${RIM} 0 0 1 ${x} ${y}Z"/>` +
    `${label}</g>`;
}

function drawWheel({ spinValues, colors, labels }) {
  let wedgeAngle = 360 / spinValues.length;
  let wedges = spinValues.map((value, i) => {
    let label = labels ? drawBonusLabel(labels[i]) :
      drawLabel(value, wedgeAngle);
    return drawWedge(label, colors[i], i, wedgeAngle);
  }).join('');
  let hub = labels ? drawBonusHub() : `<circle class="wheel-hub" r="${HUB}"/>`;
  return '<svg class="wheel-graphic" viewBox="-496 -496 992 992" ' +
    `role="img" aria-label="Prize wheel">${wedges}` +
    `<circle class="wheel-rim" r="${RIM + 8}"/>` +
    `${hub}</svg>`;
}

export default drawWheel;
