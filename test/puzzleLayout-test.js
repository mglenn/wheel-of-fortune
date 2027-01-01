const chai = require('chai');
const expect = chai.expect;
const layoutPuzzle = require('../js/puzzleLayout.js');
const fs = require('fs');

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
    fs.readdirSync(`${__dirname}/../puzzles`).forEach(file => {
      require(`../puzzles/${file}`).puzzles.forEach(answer => {
        let squares = layoutPuzzle(answer);
        expect(squares).to.have.lengthOf(56);
        expect([0, 13, 42, 55].map(i => squares[i]).join('')).to.equal('    ');
        let rows = [0, 14, 28, 42].map(i => squares.slice(i, i + 14).join(''));
        expect(rows.join(' ').trim().split(/\s+/)).to.deep.equal(
          answer.split(' '));
      });
    });
  });
});
