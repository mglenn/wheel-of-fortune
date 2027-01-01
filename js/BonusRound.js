import data from './data.js';
import domUpdates from './DOM.js';
import Puzzle from './Puzzle.js';
import { pickPuzzle } from './puzzleBank.js';
import Wheel from './Wheel.js';
import Round from './Round.js';

const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const GIVEN_LETTERS = ['R', 'S', 'T', 'L', 'N', 'E'];
const VOWEL_PICKS = 1;
const CONSONANT_PICKS = 3;

function shuffle(items) {
  let shuffled = items.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

class BonusRound extends Round {
  constructor(puzzleBank) {
    super(puzzleBank);
    this.givenLetters = GIVEN_LETTERS;
    this.pickedLetters = [];
    this.bonusWheelValue = null;
    this.bonusPlayer = null;
  }

  // Each wedge hides an envelope with a prize in it
  generateBonusWheel() {
    let colors = data.bonusWheel.map(wedge => wedge.color);
    let labels = data.bonusWheel.map(wedge => wedge.label);
    return new Wheel(shuffle(data.bonusPrizes), colors, labels);
  }

  generateBonusPuzzle(lastPuzzle) {
    let puzzles = this.puzzleBank.filter(puzzle =>
      puzzle !== lastPuzzle.currentPuzzle);
    return new Puzzle(pickPuzzle(puzzles));
  }

  countPicksLeft() {
    let vowels = this.pickedLetters.filter(letter => VOWELS.includes(letter));
    return {
      vowels: VOWEL_PICKS - vowels.length,
      consonants: CONSONANT_PICKS + vowels.length - this.pickedLetters.length
    };
  }

  canPick(letter) {
    let left = this.countPicksLeft();
    return ![...this.givenLetters, ...this.pickedLetters].includes(letter) &&
      (VOWELS.includes(letter) ? left.vowels : left.consonants) > 0;
  }

  postBonusResult(didWin) {
    let prize = this.bonusWheelValue;
    let total = this.bonusPlayer.bankAcct + (didWin ? prize : 0);
    domUpdates.displayBonusResult(didWin, prize, total);
  }
}

export default BonusRound;
