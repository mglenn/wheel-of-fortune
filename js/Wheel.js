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
  }
}


export default Wheel;