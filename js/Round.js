import data from './data.js';
import Puzzle from './Puzzle.js';
import { pickPuzzle } from './puzzleBank.js';
import Wheel from './Wheel.js';

class Round {
  constructor(puzzleBank, wheelValue) {
    this.puzzleBank = puzzleBank;
    this.wheelValue = wheelValue;
  }

  generatePuzzle() {
    return new Puzzle(pickPuzzle(this.puzzleBank));
  }

  generateWheelValue() {
    let wheelVals = data.wheel.map(wedge => wedge.value);
    let wheelColors = data.wheel.map(wedge => wedge.color);
    return new Wheel(wheelVals, wheelColors);
  }
}


export default Round;