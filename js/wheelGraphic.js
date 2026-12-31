const RIM = 480;
const HUB = 175;
const TEXT_START = 462;
const TEXT_END = 192;
const CAP_HEIGHT = 0.65;
const LETTER_WIDTH = 0.6;
const MAX_STRETCH = 1.5;
const BONUS_COLORS = ['#dda6d4', '#f66a50', '#a8d6ee', '#fff07e', '#82d99c',
  '#ff8f2e'];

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

function drawWedge(value, color, index, wedgeAngle) {
  let half = wedgeAngle * Math.PI / 360;
  let x = (RIM * Math.sin(half)).toFixed(2);
  let y = (-RIM * Math.cos(half)).toFixed(2);
  return `<g transform="rotate(${index * wedgeAngle})">` +
    `<path class="wheel-wedge" fill="${color}" ` +
    `d="M0 0L-${x} ${y}A${RIM} ${RIM} 0 0 1 ${x} ${y}Z"/>` +
    `${drawLabel(value, wedgeAngle)}</g>`;
}

function drawWheel(values, colors = []) {
  let wedgeAngle = 360 / values.length;
  let wedges = values.map((value, i) => {
    let color = colors[i] || BONUS_COLORS[i % BONUS_COLORS.length];
    return drawWedge(value, color, i, wedgeAngle);
  }).join('');
  return '<svg class="wheel-graphic" viewBox="-500 -500 1000 1000" ' +
    `role="img" aria-label="Prize wheel">${wedges}` +
    `<circle class="wheel-rim" r="${RIM + 8}"/>` +
    `<circle class="wheel-hub" r="${HUB}"/></svg>`;
}

export default drawWheel;
