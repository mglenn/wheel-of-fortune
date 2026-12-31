const chai = require('chai');
const expect = chai.expect;
const { getPegTimes, SPIN_DURATION } = require('../js/wheelMotion.js');

describe('Wheel clicks', () => {

  it('should click once for each of the 72 pegs in a turn', () => {
    expect(getPegTimes(0, 1440)).to.have.lengthOf(288);
    expect(getPegTimes(45, 1530)).to.have.lengthOf(306);
  });

  it('should slow down and finish before the wheel stops', () => {
    let times = getPegTimes(0, 1500);
    let gaps = times.slice(1).map((time, i) => time - times[i]);
    expect(times[times.length - 1]).to.be.below(SPIN_DURATION);
    expect(gaps[gaps.length - 1]).to.be.above(200);
    expect(Math.min(...gaps)).to.be.below(10);
  });
});
