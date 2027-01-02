let context;

// The wheel clicks and the sound effects share one output
const audioOutput = {

  // Browsers only let sound start after a click or key press on the page. This
  // has to be called during one, so that a phone can play sounds later. Safari
  // can also pause the output by itself, so this starts it again.
  unlock() {
    if (!context) {
      context = new AudioContext();
    }
    return context.state === 'running' ? Promise.resolve() : context.resume();
  },

  get context() {
    return context;
  }
};

export default audioOutput;
