import domUpdates from './DOM.js';
import layoutPuzzle from './puzzleLayout.js';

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

  // Shows several letters at once and says whether any were in the puzzle
  revealLetters(letters) {
    let countBefore = this.correctCount;
    letters.forEach(letter => this.countCorrectLetters(letter));
    return this.correctCount > countBefore;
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
      this.countCorrectLetters(vowel);
    }
  }

  countCorrectLetters(guess) {
    let numLetters = 0;
    let letterBoxArray = Array.from($('.letter-content'));
    letterBoxArray.forEach(box => {
      if ($(box).text().toUpperCase() === guess) {
        numLetters++;
        this.correctCount++;
        domUpdates.revealCorrectLetters(box);
      }
    });
    this.numberCorrect = numLetters;
    this.checkCompletion();
  }

  checkCompletion() {
    if (this.correctCount === this.puzzleLength) {
      this.completed = true;
    }
  }

  isAnswer(guess) {
    return guess === this.currentPuzzle.correct_answer.toLowerCase();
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