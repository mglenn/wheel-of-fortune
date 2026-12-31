import data from './data.js';
import Puzzle from './Puzzle.js';
import Wheel from './Wheel.js';

class Round {
  constructor(puzzleBank, wheelValue) {
    this.puzzleBank = puzzleBank;
    this.wheelValue = wheelValue;
  }

  generatePuzzle() {
    let randomIndex = Math.floor(Math.random() * this.puzzleBank.length);
    return new Puzzle(this.puzzleBank[randomIndex]);
  }

  generateWheelValue() {
    let wheelVals = data.wheel.map(wedge => wedge.value);
    let wheelColors = data.wheel.map(wedge => wedge.color);
    return new Wheel(wheelVals, wheelColors);
  }
}


export default Round;