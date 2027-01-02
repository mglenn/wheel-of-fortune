import Game from './Game.js';
import domUpdates from './DOM.js';
import Player from './Player.js';
import wheelClicks from './wheelClicks.js';
import letterReveal from './letterReveal.js';
import { loadPuzzles } from './puzzleBank.js';
import sharedGame from './sharedGame.js';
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

// What the player can do now, and what happened last. In a shared game, the
// phones and the turn banner follow these.
let stage = 'lobby';
let note = '';
let secondsLeft = null;
let guessCount = 0;
let bonusResult = null;

const BONUS_SOLVE_SECONDS = 15;

// Milliseconds between each letter that lights up. The first is timed from the
// show. The bonus round has more letters to get through.
const LETTER_GAP = 1000;
const BONUS_LETTER_GAP = 500;

// Gives the wheel time to slide in before a phone spins it
const WHEEL_SLIDE_TIME = 1100;

// Shown in the turn banner when nothing has just happened
const TURN_HINTS = {
  choose: 'Spin, buy a vowel or solve the puzzle',
  wheel: 'Spin the wheel'
};

const VOWEL_PRICE = 100;
const MAX_GUESS_LENGTH = 60;

// Adding ?mode=test to the address shows the bonus round shortcut
const IS_TEST_MODE =
  new URLSearchParams(window.location.search).get('mode') === 'test';

$('.start-button').not('.shared-start').
  on('click', () => whenLoaded(() => init()));
$('.bonus-shortcut').not('.lobby-bonus-shortcut').
  prop('hidden', !IS_TEST_MODE).
  on('click', () => whenLoaded(bonusShortcutHandler));
$('.quit').on('click', quitHandler);
$('.spin-button').on('click', wheelHandler);
$('.solve-button').on('click', openSolveHandler);
$('.solve-popup').on('submit', e => {
  e.preventDefault();
  if (!$('body').hasClass('controls-hidden')) {
    solveHandler();
  }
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
// Safari may block a sound that hasn't been loaded or played during a click,
// and in a shared game nobody clicks on this page. This runs before the click
// is handled, so nothing is playing yet.
document.addEventListener('click', () => {
  music.concat(effects).filter(sound => sound !== wheelClicks).
    forEach(sound => sound.load());
}, { capture: true, once: true });
['click', 'keydown'].forEach(name => {
  document.addEventListener(name, () => wheelClicks.unlock(), true);
});
$('.shared-button').on('click', openLobbyHandler);
$('.lobby-back').on('click', closeLobbyHandler);
$('.shared-start').on('click', () => whenLoaded(startSharedGame));
$('.lobby-bonus-shortcut').prop('hidden', !IS_TEST_MODE).
  on('click', () => whenLoaded(sharedBonusShortcutHandler));
$('.lobby-remove').on('click', e => {
  sharedGame.removePlayer($(e.target).closest('.lobby-player').data('seat'));
});
$('.controls-button').on('click', () =>
  displayControls($('body').hasClass('controls-hidden')));
$('.skip-button').on('click', skipTurnHandler);

sharedGame.onAction = phoneActionHandler;
sharedGame.onPlayers = displayTurn;
if (sharedGame.resume()) {
  domUpdates.displayLobby(true);
}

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

function init(players) {
  if (!game.getPlayers(players)) {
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
  if (game.bonusRound) {
    setStage('bonus-intro', '');
  } else {
    setStage('choose', '');
  }
}

function quitHandler() {
  clearInterval(solveTimer);
  letterReveal.stop();
  domUpdates.lockControls(false);
  domUpdates.resetOnQuit();
  game.quitGame();
  leaveGame();
}

// Lights up each letter with a ding, then carries on with the game
function showLetters(squares, onDone) {
  domUpdates.lockControls(true);
  setStage('revealing');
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
  } else {
    setStage('choose');
  }
}

// The bonus round is the last one, so it ends the game instead. It pays only
// the bonus prize, not money for each letter.
function finishRound() {
  if (game.bonusRound) {
    round.bonusPlayer.wallet = 0;
    game.endRound();
    endBonusRound(true);
  } else {
    let currentRound = round;
    setStage('round-over', `${getActivePlayer().name} solved it!`);
    game.endRound();
    setTimeout(() => {
      // Does nothing if the player has quit in the meantime
      if (round === currentRound && game.round) {
        newRoundHandler();
      }
    }, 2500);
  }
}

function endBonusRound(didWin) {
  round.postBonusResult(didWin);
  bonusResult = {
    didWin,
    prize: round.bonusWheelValue,
    total: round.bonusPlayer.bankAcct + (didWin ? round.bonusWheelValue : 0),
    answer: puzzle.currentPuzzle.correct_answer
  };
  setStage('over', '');
}

function getActivePlayer() {
  return game.players[game.playerIndex];
}

function wheelHandler() {
  game.setUpWheel();
  setStage('wheel');
}

function openSolveHandler() {
  domUpdates.displaySolvePopup();
  setStage('solve', '');
}

function vowelPurchaseHandler() {
  if (getActivePlayer().wallet < VOWEL_PRICE) {
    return $('.vowel-error').css('display', 'unset');
  }
  domUpdates.highlightVowels();
}

function startBonusHandler() {
  domUpdates.startBonusRound();
  domUpdates.displayBonusHint('Spin to choose a prize envelope');
  domUpdates.displayWheel();
  setStage('wheel');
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
  setStage('bonus-pick', $('.bonus-instructions').text());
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
  secondsLeft = BONUS_SOLVE_SECONDS;
  domUpdates.displaySolveTime(secondsLeft);
  domUpdates.displaySolvePopup();
  setStage('solve', 'Solve the puzzle');
  clearInterval(solveTimer);
  solveTimer = setInterval(() => {
    secondsLeft--;
    domUpdates.displaySolveTime(secondsLeft);
    if (secondsLeft === 0) {
      solveHandler(true);
    } else {
      setStage('solve');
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
    leaveGame();
  }
}

// The player can keep guessing until the time runs out
function retryBonusSolve(guess) {
  if (guess.trim()) {
    playEffect(incorrectSound);
    domUpdates.askForAnotherGuess();
    guessCount++;
    setStage('solve', `Not "${guess.trim()}". Guess again`);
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
    endBonusRound(false);
  } else {
    playEffect(incorrectSound);
    endTurn(guess.trim() ? `${getActivePlayer().name} guessed "${guess}"` :
      `${getActivePlayer().name} didn't answer`);
  }
};

function spinHandler() {
  if (isSpinning) {
    return;
  }
  isSpinning = true;
  setStage('spinning', '');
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
  let { name } = getActivePlayer();
  if (wheel.currentValue === 'LOSE A TURN') {
    endTurn(`${name} lost a turn`);
    playEffect(loseTurnSound);
  } else if (wheel.currentValue === 'BANKRUPT') {
    playEffect(bankruptSound);
    getActivePlayer().wallet = 0;
    endTurn(`${name} went bankrupt`);
  } else {
    theme.pause()
    playLoopingAudio(chooseSound);
    chooseSound.volume = 0.8;
    if (game.bonusRound) {
      setStage('revealing', 'Prize chosen');
    } else {
      setStage('letter', `${name} spun $${wheel.currentValue}`);
    }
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
    wrongLetterHandler(currentGuess);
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
    wrongLetterHandler(currentGuess);
  }
}

function wrongLetterHandler(letter) {
  playEffect(incorrectSound);
  endTurn(`There's no ${letter}`);
}

function endTurn(reason) {
  game.endTurn();
  setStage('choose', reason);
}

// Shared games

function setStage(newStage, newNote = note) {
  stage = newStage;
  note = newNote;
  if (!game.bonusRound || stage !== 'solve') {
    secondsLeft = null;
  }
  displayTurn();
  sharedGame.publish(describeGame());
}

// Everything the phones need. This leaves out the answer and the bonus prize
// until the game is over, so nobody can look them up.
function describeGame() {
  if (stage === 'lobby') {
    return { stage };
  }
  return {
    stage,
    note,
    secondsLeft,
    guessCount,
    isBonus: game.bonusRound,
    round: game.round,
    category: puzzle.currentPuzzle.category,
    spinValue: stage === 'letter' ? wheel.currentValue : null,
    vowelPrice: VOWEL_PRICE,
    openLetters: getOpenLetters(),
    usedLetters: getUsedLetters(),
    activeSeat: getActivePlayer().seat,
    players: game.players.map(({ seat, name, wallet, bankAcct }) =>
      ({ seat, name, wallet, bankAcct })),
    result: stage === 'over' ? bonusResult : null
  };
}

function getOpenLetters() {
  return Array.from($('.keyboard-letters')).
    filter(key => game.bonusRound ? round.canPick($(key).text()) :
      !$(key).is('.disabled, .vowel-disabled')).
    map(key => $(key).text());
}

function getUsedLetters() {
  if (game.bonusRound) {
    return [...round.givenLetters, ...round.pickedLetters];
  }
  return Array.from($('.keyboard-letters.disabled, .vowel-disabled')).
    map(key => $(key).text());
}

// The banner takes the place of the hidden turn controls
function displayTurn() {
  let isPlaying = sharedGame.isOpen && stage !== 'lobby';
  domUpdates.displayShared(isPlaying);
  if (!isPlaying) {
    // Nobody could play if the phones have gone and the controls are hidden
    displayControls(true);
    return;
  }
  let player = getActivePlayer();
  let phone = sharedGame.players.find(({ seat }) => seat === player.seat);
  let isAway = !phone || !phone.isConnected;
  let canSkip = isAway && game.players.length > 1 && !game.bonusRound &&
    ['choose', 'letter', 'wheel', 'solve'].includes(stage);
  domUpdates.displayAwayPhones(sharedGame.players);
  let awayText = `${player.name}'s phone is disconnected`;
  if (game.bonusRound) {
    awayText += '. Show the turn controls (top right) to play here';
  }
  domUpdates.displayTurnBanner(`${player.name}'s turn`, isAway ? awayText :
    note || TURN_HINTS[stage] || '', canSkip);
}

function displayControls(isShown) {
  domUpdates.displayControls(isShown);
}

function openLobbyHandler() {
  $('.shared-button').prop('disabled', true);
  sharedGame.create().
    then(() => domUpdates.displayLobby(true), domUpdates.showSharedProblem).
    then(() => $('.shared-button').prop('disabled', false));
}

function closeLobbyHandler() {
  if (sharedGame.isOpen) {
    sharedGame.close();
  }
  domUpdates.displayLobby(false);
}

function startSharedGame() {
  if (!sharedGame.players.length) {
    return false;
  }
  init(sharedGame.players.map(({ name, seat }) => new Player(name, seat)));
  displayControls(!$('.hide-controls').prop('checked'));
  return true;
}

function sharedBonusShortcutHandler() {
  game.round = 4;
  if (startSharedGame()) {
    startBonusHandler();
  } else {
    game.round = 0;
  }
}

// Goes back to the lobby with the same players, or to the start page
function leaveGame() {
  setStage('lobby', '');
  domUpdates.displayLobby(sharedGame.isOpen);
}

function skipTurnHandler() {
  let { name } = getActivePlayer();
  if (stage === 'wheel') {
    domUpdates.hideWheel();
  }
  closeSolvePopup();
  endTurn(`${name}'s turn was skipped`);
}

function closeSolvePopup() {
  domUpdates.hideSolvePopup();
  $('.solve-input').val('');
}

// Each of these is allowed only at the stages listed, so a late or repeated
// tap does nothing
const phoneActions = {
  start: { stages: ['bonus-intro'], run: startBonusHandler },
  spin: { stages: ['choose', 'wheel'], run: spinFromPhone },
  letter: { stages: ['letter', 'bonus-pick'], run: pressLetter },
  vowel: { stages: ['choose'], run: buyVowelFromPhone },
  solve: { stages: ['choose'], run: openSolveHandler },
  cancel: { stages: ['solve'], run: cancelSolve },
  draft: { stages: ['solve'], run: ({ text }) => typeGuess(text) },
  answer: { stages: ['solve'], run: answerFromPhone }
};

function phoneActionHandler(seat, action) {
  let isKnown = Object.keys(phoneActions).includes(action.type);
  let isTheirTurn = stage !== 'lobby' && getActivePlayer().seat === seat;
  if (isKnown && isTheirTurn &&
    phoneActions[action.type].stages.includes(stage)) {
    phoneActions[action.type].run(action);
  }
  // Unlocks a phone whose action wasn't allowed
  if (action.type !== 'draft') {
    sharedGame.publish(describeGame());
  }
}

function spinFromPhone() {
  if (stage === 'wheel') {
    return spinHandler();
  }
  cancelVowel();
  wheelHandler();
  setStage('spinning', '');
  setTimeout(spinHandler, WHEEL_SLIDE_TIME);
}

// In case the laptop's vowel button was pressed first
function cancelVowel() {
  if ($('.active-vowel').length) {
    domUpdates.highlightVowels();
  }
}

// Presses the key on the laptop, so that the same rules apply
function pressLetter({ letter }) {
  let key = $('.keyboard-letters').filter((i, each) =>
    $(each).text() === letter);
  if (key.length && getOpenLetters().includes(letter)) {
    key.trigger('click');
  }
}

function buyVowelFromPhone({ letter }) {
  if (getActivePlayer().wallet < VOWEL_PRICE ||
    !['A', 'E', 'I', 'O', 'U'].includes(letter) ||
    !getOpenLetters().includes(letter)) {
    return;
  }
  if (!$('.active-vowel').length) {
    domUpdates.highlightVowels();
  }
  pressLetter({ letter });
}

function cancelSolve() {
  if (!game.bonusRound) {
    closeSolvePopup();
    setStage('choose');
  }
}

function typeGuess(text) {
  $('.solve-input').val(String(text || '').slice(0, MAX_GUESS_LENGTH));
}

function answerFromPhone({ text }) {
  typeGuess(text);
  solveHandler();
}
