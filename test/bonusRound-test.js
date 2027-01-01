const chai = require('chai');
const expect = chai.expect;
global.data = require('../js/data.js');
global.domUpdates = require('../js/DOM.js');
global.Puzzle = require('../js/Puzzle.js');
global.Wheel = require('../js/Wheel.js');
global.Round = require('../js/Round.js');
const BonusRound = require('../js/BonusRound.js');

const puzzleBank = global.data.puzzles['four_word_answers'].puzzle_bank;

describe('Bonus Round Class', () => {

  var bonusRound;

  function pick(letters) {
    letters.split('').forEach(letter => {
      expect(bonusRound.canPick(letter)).to.equal(true);
      bonusRound.pickedLetters.push(letter);
    });
  }

  beforeEach(() => {
    bonusRound = new BonusRound(puzzleBank);
  });

  it('should hide a prize in each of the 24 envelopes', () => {
    let wheel = bonusRound.generateBonusWheel();
    expect(wheel.spinValues).to.have.lengthOf(24);
    expect(wheel.spinValues).to.have.members(global.data.bonusPrizes);
    expect(wheel.colors).to.have.lengthOf(24);
    expect(wheel.labels.join('')).to.equal('AMERICA’S★GAME★★SPIN&amp;WIN★★★');
  });

  it('should not repeat the last puzzle', () => {
    let lastPuzzle = new global.Puzzle(puzzleBank[0]);
    bonusRound.puzzleBank = puzzleBank.slice(0, 2);
    for (let i = 0; i < 20; i++) {
      expect(bonusRound.generateBonusPuzzle(lastPuzzle).currentPuzzle).
        to.equal(puzzleBank[1]);
    }
  });

  it('should not let the player pick R, S, T, L, N or E', () => {
    expect('RSTLNE'.split('').some(letter => bonusRound.canPick(letter))).
      to.equal(false);
  });

  it('should allow three consonants and one vowel in any order', () => {
    pick('CADM');
    expect(bonusRound.countPicksLeft()).to.deep.equal(
      { vowels: 0, consonants: 0 });
    expect(bonusRound.canPick('H')).to.equal(false);
    expect(bonusRound.canPick('O')).to.equal(false);
  });

  it('should not allow a second vowel or a repeated letter', () => {
    pick('OC');
    expect(bonusRound.canPick('A')).to.equal(false);
    expect(bonusRound.canPick('C')).to.equal(false);
    expect(bonusRound.canPick('D')).to.equal(true);
  });

  it('should have the right letter count for every puzzle', () => {
    Object.keys(global.data.puzzles).forEach(key => {
      global.data.puzzles[key].puzzle_bank.forEach(puzzle => {
        expect(puzzle.correct_answer.match(/[a-z]/gi)).
          to.have.lengthOf(puzzle.total_number_of_letters);
      });
    });
  });
});
