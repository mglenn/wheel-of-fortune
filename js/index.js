import Game from './Game.js';
import domUpdates from './DOM.js';
import wheelClicks from './wheelClicks.js';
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
let round;
let puzzle;
let wheel;
let isSpinning = false;

$('.start-button').on('click', init);
$('.quit').on('click', quitHandler);
$('.spin-button').on('click', game.setUpWheel);
$('.solve-button').on('click', domUpdates.displaySolvePopup);
$('.solve-input-button').on('click', solveHandler);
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

function newRoundHandler() {
  round = game.startRound();
  domUpdates.displayNames(game.players, game.playerIndex);
  if (game.bonusRound) {
    round.bonusPlayer = game.endGame();
    puzzle = round.generateBonusPuzzle(game.lastPuzzle);
    wheel = round.generateBonusWheel();
    domUpdates.highlightVowels();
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
  game.bonusRound ? puzzle.populateBonus() : 
    puzzle.populateBoard();
  domUpdates.updateCategory(puzzle);
  domUpdates.displayWheelValues(wheel);
  domUpdates.newRoundKeyboard();
}

function quitHandler() {
  domUpdates.resetOnQuit();
  game.quitGame();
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
    solveBonusHandler(true);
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
  domUpdates.displayWheel();
  domUpdates.highlightVowels();
}

function newGameHandler(e) {
  if ($(e.target).hasClass('new-game')) {
    domUpdates.resetGameDisplay();
    game.quitGame();
  }
}

function solveHandler() {
  let guess = $('.solve-input').val().toLowerCase();
  $('.solve-input').val('');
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
    solveBonusHandler(result);
  } else {
    playEffect(incorrectSound);
    game.endTurn();
  }
};

function solveBonusHandler(result) {
  if (result) {
    round.didWinBonus = true;
    round.postBonusResult();
  } else {
    round.didWinBonus = false;
    round.postBonusResult();
  }
}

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
    domUpdates.yellCurrentSpin(wheel.currentValue);
    setTimeout(domUpdates.yellCurrentSpin, 2000);
    badSpinHandler();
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
  puzzle.checkIfVowelAvailable(currentGuess, currentTurn, e);
  if (isGuessCorrect) {
    checkIfPuzzleSolved();
    playEffect(letterSound);
  } else {
    wrongLetterHandler();
  }
  game.bonusRound ? domUpdates.enableLetters() : null;
}

function consonantGuessHandler(currentGuess, currentTurn, e) {
  if (!puzzle.checkIfConsonantEnabled(e)) {
    return;
  }
  if (puzzle.checkGuess(currentGuess)) {
    puzzle.countCorrectLetters(currentGuess);
    currentTurn.guessCorrectLetter(puzzle.numberCorrect, wheel.currentValue);
    checkIfPuzzleSolved();
    playEffect(letterSound);
  } else {
    wrongLetterHandler();
  }
  if (game.bonusRound && !puzzle.completed) {
    game.clickCounter(round);
  }
}

// The bonus round has one player, so a wrong letter doesn't pass the turn
function wrongLetterHandler() {
  playEffect(incorrectSound);
  game.bonusRound ? domUpdates.disableKeyboard() : game.endTurn();
}
