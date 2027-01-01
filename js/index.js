import Game from './Game.js';
import domUpdates from './DOM.js';
import wheelClicks from './wheelClicks.js';
import letterReveal from './letterReveal.js';
import { loadPuzzles } from './puzzleBank.js';
import { SPIN_DURATION } from './wheelMotion.js';

let loseTurnSound = new Audio('./audio/Buzzer.mp3');
let incorrectSound = new Audio('./audio/Incorrect.mp3');
let chooseSound = new Audio('./audio/choose.mp3');
let letterSound = new Audio('./audio/Letter.mp3');
let theme = new Audio('./audio/theme.mp3');
let solveSound = new Audio('./audio/solve.mp3');
let bankruptSound = new Audio('./audio/Bankrupt.mp3');
let newPuzzleSound = new Audio('./audio/New Puzzle.mp3');
let bonusWinSound = new Audio('./audio/Bonus Round Win.mp3');
let bonusLostSound = new Audio('./audio/Bonus Round Lost.mp3');
let music = [theme, chooseSound];
let effects = [loseTurnSound, incorrectSound, letterSound, solveSound,
  wheelClicks, bankruptSound, newPuzzleSound, bonusWinSound, bonusLostSound];

// This recording is much louder than the others
bonusWinSound.volume = 0.35;

let game = new Game();
let puzzlesLoading = loadPuzzles();
let round;
let puzzle;
let wheel;
let isSpinning = false;
let solveTimer;

const BONUS_SOLVE_SECONDS = 15;

// Milliseconds between each letter that lights up. The first is timed from the
// show. The bonus round has more letters to get through.
const LETTER_GAP = 1000;
const BONUS_LETTER_GAP = 500;

// Adding ?mode=test to the address shows the bonus round shortcut
const IS_TEST_MODE =
  new URLSearchParams(window.location.search).get('mode') === 'test';

$('.start-button').on('click', () => whenLoaded(init));
$('.bonus-shortcut').prop('hidden', !IS_TEST_MODE).
  on('click', () => whenLoaded(bonusShortcutHandler));
$('.quit').on('click', quitHandler);
$('.spin-button').on('click', game.setUpWheel);
$('.solve-button').on('click', domUpdates.displaySolvePopup);
$('.solve-popup').on('submit', e => {
  e.preventDefault();
  solveHandler();
});
$('.wheel-tilt, .wheel-marker').on('click', spinHandler);
$('.vowel-button').on('click', vowelPurchaseHandler);
$('.start-bonus-round').on('click', startBonusHandler);
$('.bonus-round-intro').on('click', newGameHandler);
$('.keyboard-section').on('click', keyboardHandler);
$('.music-button').on('click', () => muteHandler('music', music));
$('.effects-button').on('click', () => muteHandler('effects', effects));
$('.turn-buttons').on('click', () => {
  theme.volume = 0.7;
});

// The puzzles are usually ready long before anyone presses a button
function whenLoaded(action) {
  puzzlesLoading.then(puzzles => {
    game.puzzles = puzzles;
    action();
  }, domUpdates.showLoadingProblem);
}

// Starts from the beginning even if the sound is still playing
function playEffect(sound) {
  sound.currentTime = 0;
  sound.play();
}

function playLoopingAudio(audioObject)  {
  audioObject.play();
  audioObject.addEventListener('ended', () => {
    audioObject.play();
  });
}

function muteHandler(name, sounds) {
  let isMuted = !sounds[0].muted;
  sounds.forEach(sound => {
    sound.muted = isMuted;
  });
  domUpdates.displayMuteState(name, isMuted);
}

function init() {
  if (!game.getPlayers()) {
    return;
  }
  newRoundHandler();
  setTimeout(() => {
    playLoopingAudio(theme);
  }, 1000);
}

// Skips the first four rounds
function bonusShortcutHandler() {
  domUpdates.fillMissingName();
  game.round = 4;
  init();
  startBonusHandler();
}

function newRoundHandler() {
  round = game.startRound();
  domUpdates.displayNames(game.players, game.playerIndex);
  if (game.bonusRound) {
    round.bonusPlayer = game.endGame();
    puzzle = round.generateBonusPuzzle(game.lastPuzzle);
    wheel = round.generateBonusWheel();
  } else {
    puzzle = round.generatePuzzle();
    game.lastPuzzle = puzzle;
    wheel = round.generateWheelValue();
  }
  setUpRound();
}

function setUpRound() {
  domUpdates.resetPuzzleSquares();
  playEffect(newPuzzleSound);
  puzzle.populateBoard();
  domUpdates.updateCategory(puzzle);
  domUpdates.displayWheelValues(wheel);
  domUpdates.newRoundKeyboard();
}

function quitHandler() {
  clearInterval(solveTimer);
  letterReveal.stop();
  domUpdates.lockControls(false);
  domUpdates.resetOnQuit();
  game.quitGame();
}

// Lights up each letter with a ding, then carries on with the game
function showLetters(squares, onDone) {
  domUpdates.lockControls(true);
  letterReveal.start({
    squares,
    gap: game.bonusRound ? BONUS_LETTER_GAP : LETTER_GAP,
    onLetter: square => {
      domUpdates.revealCorrectLetters(square);
      playEffect(letterSound);
    },
    onDone: () => {
      domUpdates.lockControls(false);
      onDone();
    }
  });
}

function checkIfPuzzleSolved() {
  if (puzzle.completed) {
    domUpdates.yellCurrentSpin('CORRECT');
    chooseSound.pause();
    playLoopingAudio(theme);
    playEffect(game.bonusRound ? bonusWinSound : solveSound);
    setTimeout(domUpdates.yellCurrentSpin, 2000);
    finishRound();
  }
}

// The bonus round is the last one, so it ends the game instead. It pays only
// the bonus prize, not money for each letter.
function finishRound() {
  if (game.bonusRound) {
    round.bonusPlayer.wallet = 0;
    game.endRound();
    round.postBonusResult(true);
  } else {
    game.endRound();
    setTimeout(newRoundHandler, 2500);
  }
}

function vowelPurchaseHandler() {
  if (game.players[game.playerIndex].wallet < 100) {
    return $('.vowel-error').css('display', 'unset');
  }
  domUpdates.highlightVowels();
}

function startBonusHandler() {
  domUpdates.startBonusRound();
  domUpdates.displayBonusHint('Spin to choose a prize envelope');
  domUpdates.displayWheel();
}

// Shows R, S, T, L, N and E, then lets the player pick their own letters
function giveBonusLetters() {
  showBonusLetters(round.givenLetters, displayBonusPicks);
}

function showBonusLetters(letters, onDone) {
  let squares = puzzle.countLetters(letters);
  if (squares.length) {
    showLetters(squares, onDone);
  } else {
    playEffect(incorrectSound);
    onDone();
  }
}

function displayBonusPicks() {
  let { consonants, vowels } = round.countPicksLeft();
  let left = [];
  if (consonants) {
    left.push(`${consonants} consonant${consonants > 1 ? 's' : ''}`);
  }
  if (vowels) {
    left.push(`${vowels} vowel`);
  }
  domUpdates.displayBonusHint(left.length ? `Pick ${left.join(' and ')}` :
    'Solve the puzzle');
  domUpdates.displayBonusKeys([...round.givenLetters, ...round.pickedLetters],
    letter => round.canPick(letter));
}

// The picks are shown together once the player has chosen them all
function pickBonusLetter(letter) {
  if (!round.canPick(letter)) {
    return;
  }
  round.pickedLetters.push(letter);
  displayBonusPicks();
  let { consonants, vowels } = round.countPicksLeft();
  if (!consonants && !vowels) {
    afterBonusPause(revealBonusPicks, 1000);
  }
}

function revealBonusPicks() {
  showBonusLetters(round.pickedLetters, () => {
    if (puzzle.completed) {
      checkIfPuzzleSolved();
    } else {
      afterBonusPause(startBonusSolve, 500);
    }
  });
}

// When the time runs out, whatever has been typed counts as the guess
function startBonusSolve() {
  let secondsLeft = BONUS_SOLVE_SECONDS;
  domUpdates.displaySolveTime(secondsLeft);
  domUpdates.displaySolvePopup();
  clearInterval(solveTimer);
  solveTimer = setInterval(() => {
    secondsLeft--;
    domUpdates.displaySolveTime(secondsLeft);
    if (secondsLeft === 0) {
      solveHandler(true);
    }
  }, 1000);
}

// Does nothing if the player has quit in the meantime
function afterBonusPause(action, time) {
  let currentRound = round;
  setTimeout(() => {
    if (game.bonusRound && round === currentRound) {
      action();
    }
  }, time);
}

function newGameHandler(e) {
  if ($(e.target).hasClass('new-game')) {
    domUpdates.resetGameDisplay();
    game.quitGame();
  }
}

// The player can keep guessing until the time runs out
function retryBonusSolve(guess) {
  if (guess.trim()) {
    playEffect(incorrectSound);
    domUpdates.askForAnotherGuess();
  }
}

function solveHandler(isTimeUp = false) {
  let guess = $('.solve-input').val().toLowerCase();
  $('.solve-input').val('');
  if (game.bonusRound && !isTimeUp && !puzzle.isAnswer(guess)) {
    return retryBonusSolve(guess);
  }
  clearInterval(solveTimer);
  let result = puzzle.solvePuzzle(guess);
  if (result) {
    chooseSound.pause();
    playLoopingAudio(theme);
    playEffect(game.bonusRound ? bonusWinSound : solveSound);
    finishRound();
  } else if (game.bonusRound) {
    chooseSound.pause();
    playLoopingAudio(theme);
    playEffect(bonusLostSound);
    round.postBonusResult(false);
  } else {
    playEffect(incorrectSound);
    game.endTurn();
  }
};

function spinHandler() {
  if (isSpinning) {
    return;
  }
  isSpinning = true;
  wheelClicks.play(
    domUpdates.spinWheel(wheel.chooseWedge(), wheel.spinValues.length));
  setTimeout(() => {
    isSpinning = false;
    game.tearDownWheel(wheel, round);
    domUpdates.yellCurrentSpin(game.bonusRound ? 'PRIZE CHOSEN' :
      wheel.currentValue);
    setTimeout(domUpdates.yellCurrentSpin, 2000);
    badSpinHandler();
    game.bonusRound ? afterBonusPause(giveBonusLetters, 2200) : null;
  }, SPIN_DURATION + 800);
}

function badSpinHandler() {
  if (wheel.currentValue === 'LOSE A TURN') {
    game.endTurn();
    playEffect(loseTurnSound);
  } else if (wheel.currentValue === 'BANKRUPT') {
    playEffect(bankruptSound);
    game.players[game.playerIndex].wallet = 0;
    game.endTurn();
  } else {
    theme.pause()
    playLoopingAudio(chooseSound);
    chooseSound.volume = 0.8;
  }
}

function keyboardHandler(e) {
  chooseSound.volume = 0.7;
  $('.vowel-error').css('display', 'none');
  let currentTurn = game.players[game.playerIndex];
  let currentGuess = $(e.target).text();
  if (game.bonusRound) {
    if ($(e.target).is('.keyboard-letters:not(.temp-disabled)')) {
      pickBonusLetter(currentGuess);
    }
    return;
  }
  if (['A', 'E', 'I', 'O', 'U'].includes(currentGuess)) {
    vowelGuessHandler(currentGuess, currentTurn, e);
  } else {
    consonantGuessHandler(currentGuess, currentTurn, e);
  }
}

function vowelGuessHandler(currentGuess, currentTurn, e) {
  if (!$(e.target).hasClass('active-vowel')) {
    return;
  } else {
    guessActiveVowel(currentGuess, currentTurn, e); 
  }
}

function guessActiveVowel(currentGuess, currentTurn, e) {
  let isGuessCorrect = puzzle.checkGuess(currentGuess);
  let squares = puzzle.checkIfVowelAvailable(currentGuess, currentTurn, e);
  if (isGuessCorrect) {
    showLetters(squares, checkIfPuzzleSolved);
  } else {
    wrongLetterHandler();
  }
}

function consonantGuessHandler(currentGuess, currentTurn, e) {
  if (!puzzle.checkIfConsonantEnabled(e)) {
    return;
  }
  if (puzzle.checkGuess(currentGuess)) {
    let squares = puzzle.countCorrectLetters(currentGuess);
    domUpdates.disableKeyboard();
    showLetters(squares, () => {
      currentTurn.guessCorrectLetter(squares.length, wheel.currentValue);
      checkIfPuzzleSolved();
    });
  } else {
    wrongLetterHandler();
  }
}

function wrongLetterHandler() {
  playEffect(incorrectSound);
  game.endTurn();
}
