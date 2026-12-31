import domUpdates from './DOM.js';

class Wheel {
  constructor(spinValues, colors = []) {
    this.spinValues = spinValues;
    this.colors = colors;
    this.currentIndex = null;
    this.currentValue = null;
  }

  chooseWedge() {
    this.currentIndex = Math.floor(Math.random() * this.spinValues.length);
    return this.currentIndex;
  }

  grabSpinValue() {
    if (this.currentIndex === null) {
      this.chooseWedge();
    }
    this.currentValue = this.spinValues[this.currentIndex];
    this.currentIndex = null;
    domUpdates.updateCurrentSpin(this.currentValue);
  }
}


export default Wheel;