const fs = require('fs');
const chai = require('chai');
const expect = chai.expect;
const layoutPuzzle = require('../js/puzzleLayout.js');
const { buildPuzzles, pickPuzzle } = require('../js/puzzleBank.js');

global.domUpdates = {};
global.layoutPuzzle = layoutPuzzle;
const Puzzle = require('../js/Puzzle.js');

const files = fs.readdirSync(`${__dirname}/../puzzles`);
const puzzles = [].concat(...files.map(file =>
  buildPuzzles(require(`../puzzles/${file}`))));

describe('Puzzle bank', () => {

  it('should work out the words and letters in an answer', () => {
    let [puzzle] = buildPuzzles(
      { category: 'Phrase', puzzles: ['Wine & Dine-In'] });
    expect(puzzle.number_of_words).to.equal(2);
    expect(puzzle.total_number_of_letters).to.equal(10);
    expect(puzzle.category).to.equal('Phrase');
  });

  it('should only have answers the board can show', () => {
    puzzles.forEach(({ correct_answer: answer }) => {
      expect(answer).to.match(/^[A-Za-z '&-]+$/);
      expect(layoutPuzzle(answer)).to.have.lengthOf(56);
    });
  });

  it('should have one to four words in every answer', () => {
    puzzles.forEach(puzzle => {
      expect(puzzle.number_of_words).to.be.within(1, 4);
    });
  });

  it('should have several puzzles in every category for each round', () => {
    [1, 2, 3, 4].forEach(count => {
      files.forEach(file => {
        let { category } = require(`../puzzles/${file}`);
        expect(puzzles.filter(puzzle => puzzle.category === category &&
          puzzle.number_of_words === count).length).to.be.above(3);
      });
    });
  });

  it('should pick from small categories as often as large ones', () => {
    let bank = [{ category: 'A' }].concat(Array(99).fill({ category: 'B' }));
    let small = Array(1000).fill().
      filter(() => pickPuzzle(bank).category === 'A');
    expect(small.length).to.be.within(400, 600);
  });

  it('should ignore spaces, hyphens and "&" when checking a guess', () => {
    let isAnswer = (answer, guess) =>
      new Puzzle({ correct_answer: answer }).isAnswer(guess);
    expect(isAnswer('Roll-Top Desk', 'roll top desk')).to.equal(true);
    expect(isAnswer('Broom & Dustpan', 'broom and dustpan')).to.equal(true);
    expect(isAnswer('Baby\'s Highchair', 'babys high chair')).to.equal(true);
    expect(isAnswer('Roll-Top Desk', 'roll top desks')).to.equal(false);
    expect(isAnswer('Roll-Top Desk', '')).to.equal(false);
  });
});
