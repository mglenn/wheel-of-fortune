const COLUMNS = 14;
const ROWS = 4;
// The top and bottom rows have no screens in their corners
const SHORT_ROW = 12;
const FIRST_ROW = { 1: 1, 2: 1, 3: 0, 4: 0 };

// Every way to split the words into a number of lines, keeping their order
function splitWords(words, lineCount) {
  if (lineCount === 1) {
    return [[words.join(' ')]];
  }
  let options = [];
  for (let i = 1; i <= words.length - lineCount + 1; i++) {
    let line = words.slice(0, i).join(' ');
    splitWords(words.slice(i), lineCount - 1).forEach(rest => {
      options.push([line, ...rest]);
    });
  }
  return options;
}

function longestLine(lines) {
  return Math.max(...lines.map(line => line.length));
}

// Uses as few lines as will fit, then picks the most even split. Lines wider
// than the short rows are a last resort, as they leave no room to centre.
function chooseLines(answer) {
  let words = answer.trim().split(/\s+/);
  let attempts = [1, 2, 3, 4].map(count => ({ count, limit: SHORT_ROW })).
    concat([1, 2].map(count => ({ count, limit: COLUMNS })));
  for (let { count, limit } of attempts) {
    let options = splitWords(words, count).
      filter(lines => longestLine(lines) <= limit).
      sort((a, b) => longestLine(a) - longestLine(b));
    if (options.length) {
      return options[0];
    }
  }
  throw new Error(`"${answer}" does not fit on the board`);
}

// Returns the character for each of the 56 squares, row by row. As on the show,
// lines share a left edge and the phrase as a whole is centred.
function layoutPuzzle(answer) {
  let lines = chooseLines(answer);
  let left = Math.floor((COLUMNS - longestLine(lines)) / 2);
  let squares = Array(ROWS * COLUMNS).fill(' ');
  lines.forEach((line, i) => {
    let start = (FIRST_ROW[lines.length] + i) * COLUMNS + left;
    [...line].forEach((letter, j) => {
      squares[start + j] = letter;
    });
  });
  return squares;
}

export default layoutPuzzle;
