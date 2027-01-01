const chai = require('chai');
const expect = chai.expect;
const letterReveal = require('../js/letterReveal.js');

describe('Letter reveal', () => {

  it('should show letters one at a time in order', done => {
    let shown = [];
    letterReveal.start({
      squares: ['a', 'b', 'c'],
      gap: 40,
      onLetter: square => shown.push(square),
      onDone: () => {
        expect(shown).to.deep.equal(['a', 'b', 'c']);
        done();
      }
    });
    expect(shown).to.deep.equal(['a']);
    setTimeout(() => expect(shown).to.deep.equal(['a', 'b']), 60);
  });

  it('should show nothing more once stopped', done => {
    let shown = [];
    letterReveal.start({
      squares: ['a', 'b'],
      gap: 10,
      onLetter: square => shown.push(square),
      onDone: () => shown.push('done')
    });
    letterReveal.stop();
    setTimeout(() => {
      expect(shown).to.deep.equal(['a']);
      done();
    }, 600);
  });
});
