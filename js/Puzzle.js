import domUpdates from './DOM.js';
import layoutPuzzle from './puzzleLayout.js';

const BOARD_COLUMNS = 14;

// So that spaces, hyphens and "&" or "and" don't matter in a guess
function simplify(text) {
  return text.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, '');
}

// The board's squares in the order the show lights them up: one column at a
// time from the right, and from top to bottom within a column
function getSquares() {
  return Array.from($('.letter-content')).
    map((box, i) => ({ box, column: i % BOARD_COLUMNS, i })).
    sort((a, b) => b.column - a.column || a.i - b.i).
    map(square => square.box);
}

class Puzzle {
  constructor(currentPuzzle) {
    this.currentPuzzle = currentPuzzle;
    this.puzzleLength = this.currentPuzzle.total_number_of_letters;
    this.correctCount = 0;
    this.numberCorrect = 0;
    this.completed = false;
  }

  populateBoard() {
    let puzzleArray = layoutPuzzle(this.currentPuzzle.correct_answer);
    domUpdates.populatePuzzleSquares(puzzleArray);
  }

  // Counts several letters at once and returns their squares
  countLetters(letters) {
    let found = letters.map(letter => this.countCorrectLetters(letter));
    return getSquares().
      filter(box => found.some(boxes => boxes.includes(box)));
  }

  checkIfConsonantEnabled(e) {
    if ($(e.target).hasClass('disabled') ||
      $(e.target).hasClass('temp-disabled') ||
      $(e.target).hasClass('keyboard-section')) {
      return false;
    } else {
      domUpdates.disableGuessedLetter(e);
      return true;
    }
  }

  checkGuess(guess) {
    if (this.currentPuzzle.correct_answer.toUpperCase().includes(guess)) {
      return true;
    }
    return false;
  }

  checkIfVowelAvailable(vowel, player, e) {
    if ($(e.target).hasClass('active-vowel')) {
      player.buyVowel();
      domUpdates.disableGuessedVowel(e);
      return this.countCorrectLetters(vowel);
    }
    return [];
  }

  // Returns the squares that hold the letter, ready to be shown
  countCorrectLetters(guess) {
    let boxes = getSquares().
      filter(box => $(box).text().toUpperCase() === guess);
    this.correctCount += boxes.length;
    this.numberCorrect = boxes.length;
    this.checkCompletion();
    return boxes;
  }

  checkCompletion() {
    if (this.correctCount === this.puzzleLength) {
      this.completed = true;
    }
  }

  isAnswer(guess) {
    return simplify(guess) === simplify(this.currentPuzzle.correct_answer);
  }

  solvePuzzle(guess) {
    if (this.isAnswer(guess)) {
      domUpdates.hideSolvePopup();
      domUpdates.yellCurrentSpin('CORRECT');
      setTimeout(domUpdates.yellCurrentSpin, 2000);
      this.completed = true;
      let letterBoxArray = Array.from($('.letter-content'));
      letterBoxArray.forEach(box => domUpdates.revealCorrectLetters(box));
      return true;
    } else {
      domUpdates.hideSolvePopup();
      domUpdates.yellCurrentSpin('INCORRECT');
      setTimeout(domUpdates.yellCurrentSpin, 2000);
      return false;
    }
  }
}


export default Puzzle;