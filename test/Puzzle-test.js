const chai = require('chai');
const expect = chai.expect;
const Puzzle = require('../js/Puzzle.js');
const spies = require('chai-spies');
chai.use(spies);
global.domUpdates = require('../js/DOM.js');
chai.spy.on(global.domUpdates, ['populatePuzzleSquares',
  'revealCorrectLetters'], () => true);
global.$ = item => item === '.letter-content' ? [...'Armchair'] :
  { text: () => item };



describe('Puzzle', () => {

  var puzzle;

  beforeEach(() => {
    puzzle = new Puzzle({  
      category: 'Around The House',
      number_of_words: 1,
      total_number_of_letters: 8,
      first_word: 8,
      description: 'Location or object(s) found within a typical house.',
      correct_answer: 'Armchair',
    });
  });

  it('should keep track of the current puzzle', () => {
    expect(puzzle.currentPuzzle).to.deep.equal({  
      category: 'Around The House',
      number_of_words: 1,
      total_number_of_letters: 8,
      first_word: 8, 
      description: 'Location or object(s) found within a typical house.',
      correct_answer: 'Armchair',
    });
  });

  it('should set up the board with the current puzzle', () => {
    let squares = [...`${' '.repeat(17)}Armchair`.padEnd(56)];
    puzzle.populateBoard();
    expect(domUpdates.populatePuzzleSquares).to.have.been.called(1);
    expect(domUpdates.populatePuzzleSquares).to.have.been.called.with(squares);
  });

  it('should be able to check whether a guess is correct', () => {
    let result = puzzle.checkGuess('C');
    expect(result).to.equal(true);
  });

  it('should be able to check whether a guess is incorrect', () => {
    let result = puzzle.checkGuess('K');
    expect(result).to.equal(false);
  });

  it('should find the squares that hold a letter', () => {
    expect(puzzle.countCorrectLetters('C')).to.deep.equal(['c']);
    expect(puzzle.countCorrectLetters('K')).to.deep.equal([]);
  });

  it('should find several letters at once, from the right', () => {
    expect(puzzle.countLetters(['I', 'K', 'C'])).to.deep.equal(['i', 'c']);
    expect(puzzle.correctCount).to.equal(2);
  });

  it('should light up columns from the right, each from the top', () => {
    let original = global.$;
    let box = (letter, id) => ({ letter, id });
    let board = Array(56).fill().map((_, i) => box(' ', i));
    [15, 30, 43, 48].forEach(i => board[i] = box('A', i));
    global.$ = item => item === '.letter-content' ? board :
      { text: () => item.letter };
    let squares = puzzle.countCorrectLetters('A');
    global.$ = original;
    expect(squares.map(square => square.id)).to.deep.equal([48, 30, 15, 43]);
  });

  it('should indicate how many correct letters there are', () => {
    puzzle.countCorrectLetters('C');
    expect(puzzle.numberCorrect).to.equal(1);
  });

  it('should keep track of how many letters have been revealed', () => {
    puzzle.countCorrectLetters('C');
    expect(puzzle.correctCount).to.equal(1);
  });

  it('should indicate when the puzzle is complete', () => {
    expect(puzzle.completed).to.equal(false);
    puzzle.correctCount = 8;
    puzzle.checkCompletion();
    expect(puzzle.completed).to.equal(true);
  });
});





