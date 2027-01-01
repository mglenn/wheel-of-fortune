const PAUSE_AFTER_LAST = 500;

let timers = [];

const letterReveal = {

  // Shows the squares one at a time, a set number of milliseconds apart
  start({ squares, gap, onLetter, onDone }) {
    this.stop();
    onLetter(squares[0]);
    timers = squares.slice(1).map((square, i) =>
      setTimeout(() => onLetter(square), (i + 1) * gap));
    timers.push(
      setTimeout(onDone, (squares.length - 1) * gap + PAUSE_AFTER_LAST));
  },

  stop() {
    timers.forEach(clearTimeout);
    timers = [];
  }
};

export default letterReveal;
