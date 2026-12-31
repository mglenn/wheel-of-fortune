const chai = require('chai');
const expect = chai.expect;
const layoutPuzzle = require('../js/puzzleLayout.js');
const data = require('../js/data.js');

function getRows(answer) {
  let squares = layoutPuzzle(answer).join('');
  return [0, 14, 28, 42].map(start => squares.slice(start, start + 14));
}

describe('Puzzle layout', () => {

  it('should centre a short answer on the second row', () => {
    expect(getRows('Teapot')).to.deep.equal([
      '              ',
      '    Teapot    ',
      '              ',
      '              '
    ]);
  });

  it('should keep words whole and centre the phrase', () => {
    expect(getRows('There\'s Something About Mary')).to.deep.equal([
      '  There\'s     ',
      '  Something   ',
      '  About Mary  ',
      '              '
    ]);
  });

  it('should add a row rather than fill the full width', () => {
    expect(getRows('Red Hot Chili Peppers')).to.deep.equal([
      '   Red Hot    ',
      '   Chili      ',
      '   Peppers    ',
      '              '
    ]);
  });

  it('should fit every puzzle without using the missing corners', () => {
    Object.keys(data.puzzles).forEach(key => {
      data.puzzles[key].puzzle_bank.forEach(puzzle => {
        let squares = layoutPuzzle(puzzle.correct_answer);
        expect(squares).to.have.lengthOf(56);
        expect([0, 13, 42, 55].map(i => squares[i]).join('')).to.equal('    ');
        expect(squares.join('').trim().split(/\s+/)).to.deep.equal(
          puzzle.correct_answer.trim().split(/\s+/));
      });
    });
  });
});
