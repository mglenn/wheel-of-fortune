import Player from './Player.js';
import drawWheel from './wheelGraphic.js';
import { drawFrame, spinTo } from './wheelMotion.js';

function formatMoney(amount) {
  return `$${amount.toLocaleString('en-US')}`;
}

const domUpdates = {

  // A seat with a blank name is left out of the game
  getPlayerNames() {
    return [1, 2, 3].
      map(seat => new Player($(`.player${seat}-name`).val().trim(), seat)).
      filter(player => player.name);
  },

  showNameNeeded() {
    $('.name-note').text('Enter at least one name to start').
      addClass('name-needed');
    $('.player1-name').focus();
  },

  showLoadingProblem() {
    $('.name-note').text('The puzzles didn\'t load. Refresh to try again').
      addClass('name-needed');
  },

  clearInputs() {
    $('.player1-name').val('');
    $('.player2-name').val('');
    $('.player3-name').val('');
    $('.name-note').text('Leave a name blank to play with fewer people').
      removeClass('name-needed');
  },

  displayMuteState(name, isMuted) {
    let button = $(`.${name}-button`);
    let label = button.attr('aria-label');
    button.attr({
      'aria-pressed': isMuted,
      title: isMuted ? label.replace('Mute', 'Unmute') : label
    });
  },

  // For the bonus round shortcut, which works without any names
  fillMissingName() {
    if (!this.getPlayerNames().length) {
      $('.player1-name').val('Player 1');
    }
  },

  goToGameScreen() {
    $('.home-screen').css('display', 'none');
    $('.popup-cover').css('display', 'none');
  },

  displayNames(players, index) {
    $('.player').hide();
    players.forEach((player, i) => {
      let box = $(`.player${player.seat}-box`);
      box.show();
      box.find('.player-name').text(player.name);
      box.find('.player-score').text(formatMoney(player.wallet));
      box.find('.player-bank-num').text(formatMoney(player.bankAcct));
      box.toggleClass('active-player', i === index);
    });
  },

  displayWinner(winner, score) {
    $('.active-player .player-name').text(`${winner} WINS!!`);
    $('.active-player .player-score').text(formatMoney(score));
  },

  goToHomeScreen() {
    $('body').removeClass('bonus-round');
    $('.home-screen').css('display', 'flex');
    $('.popup-cover').css('display', 'unset');
  },

  displayWheel() {
    $('.popup-cover').css('display', 'unset');
    $('.wheel').toggleClass('slide-in');
  },

  spinWheel(wedgeIndex, wedgeCount) {
    $('.vowel-error').css('display', 'none');
    return spinTo(wedgeIndex * 360 / wedgeCount);
  },

  hideWheel() {
    $('.popup-cover').css('display', 'none');
    $('.wheel').toggleClass('slide-in');
  },

  populatePuzzleSquares(puzzle) {
    let letterBoxArray = Array.from($('.letter-content'));
    puzzle.forEach((letter, i) => {
      let isLetter = !['-', '&', '\'', ' '].includes(letter);
      $(letterBoxArray[i]).text(letter);
      $(letterBoxArray[i]).css('opacity', isLetter ? 0 : 1);
      $(letterBoxArray[i]).parent().toggleClass('lit', letter !== ' ');
    });
  },

  displayBonusHint(hint) {
    $('.bonus-instructions').text(hint);
  },

  // Highlights the letters in play and unlocks those that can still be picked
  displayBonusKeys(lettersInPlay, canPick) {
    Array.from($('.keyboard-letters')).forEach(key => {
      let letter = $(key).text();
      let isOpen = canPick(letter);
      $(key).toggleClass('picked', lettersInPlay.includes(letter));
      $(key).toggleClass('temp-disabled', !isOpen);
      $(key).toggleClass('active-vowel', isOpen && $(key).hasClass('vowel'));
    });
  },

  newRoundKeyboard() {
    let keyboardLetters = Array.from($('.keyboard-letters'));
    keyboardLetters.forEach(letter => {
      if ($(letter).hasClass('disabled')) {
        $(letter).removeClass('disabled');
      } else if ($(letter).hasClass('vowel-disabled')) {
        $(letter).removeClass('vowel-disabled');
      }
    });
    this.resetVowels();
    this.disableKeyboard();
    $('.keyboard-letters').removeClass('picked');
  },

  resetPuzzleSquares() {
    let letterBoxArray = Array.from($('.letter-content'));
    letterBoxArray.forEach(box => {
      $(box).text('');
      $(box).parent().removeClass('lit');
    })
  },

  // Stops the next move from being made while letters are still appearing
  lockControls(isLocked) {
    $('.keyboard-section, .turn-buttons').prop('inert', isLocked);
  },

  disableGuessedLetter(event) {
    if ($(event.target).hasClass('keyboard-letters')) {
      $(event.target).addClass('disabled')
    }
  },

  revealCorrectLetters(box) {
    $(box).css('opacity', 1);
  },

  resetVowels() {
    let keyboardLetters = Array.from($('.keyboard-letters'));
    keyboardLetters.forEach(letter => {
      if ($(letter).hasClass('vowel')) {
        $(letter).removeClass('vowel-disabled');
        $(letter).removeClass('active-vowel');
        $(letter).addClass('temp-disabled');
      }
    });
  },

  resetKeyboard() {
    let keyboardLetters = Array.from($('.keyboard-letters'));
    keyboardLetters.forEach(letter => {
      if (!['A', 'E', 'I', 'O', 'U'].includes($(letter).text())) {
        $(letter).removeClass('vowel');
      }
    });
  },

  newPlayerTurn(players, index) {
    domUpdates.displayNames(players, index);
  },

  highlightVowels() {
    let keyboardLetters = Array.from($('.keyboard-letters'));
    keyboardLetters.forEach(letter => {
      if ($(letter).hasClass('vowel') &&
       !$(letter).hasClass('vowel-disabled')) {
        $(letter).toggleClass('active-vowel');
      } else {
        if (!$(letter).hasClass('disabled')) {
          $(letter).addClass('temp-disabled');
        }
      }
    });
  },

  disableGuessedVowel(event) {
    if ($(event.target).hasClass('vowel')) {
      $(event.target).toggleClass('vowel-disabled');
    }
  },

  updateWallet(player) {
    $('.active-player .player-score').text(formatMoney(player.wallet));
  },

  yellCurrentSpin(value) {
    if (value) {
      $('.yell-box').text(value);
    }
    $('.yell-box').toggleClass('yell-active');
  },

  updateCategory(puzzle) {
    $('.hint-value').text(puzzle.currentPuzzle.category)
  },

  displayWheelValues(wheel) {
    $('.wheel-circle').html(drawWheel(wheel));
    drawFrame();
  },

  enableLetters() {
    let keyboardLetters = Array.from($('.keyboard-letters'));
    keyboardLetters.forEach(letter => {
      if ($(letter).hasClass('temp-disabled')) {
        $(letter).toggleClass('temp-disabled');
      }
    });
  },

  // Locks every letter until the next spin or vowel purchase
  disableKeyboard() {
    $('.keyboard-letters').addClass('temp-disabled').
      removeClass('active-vowel');
  },

  displaySolvePopup() {
    $('.solve-prompt').text('Enter your guess:');
    $('.solve-popup').css('display', 'flex');
    $('.solve-input').focus();
  },

  // Keeps the guess box open and gives it a shake
  askForAnotherGuess() {
    $('.solve-prompt').text('Not quite, guess again:');
    $('.solve-input').focus();
    $('.solve-popup')[0].animate({
      transform: [0, -12, 12, -8, 8, 0].map(x => `translateX(${x}px)`)
    }, 350);
  },

  displaySolveTime(secondsLeft) {
    $('.solve-timer').text(secondsLeft).
      toggleClass('time-low', secondsLeft <= 3);
  },

  hideSolvePopup() {
    $('.solve-popup').css('display', 'none');
  },

  updateBankAccts(winner) {
    $(`.player${winner.seat}-box .player-bank-num`).
      text(formatMoney(winner.bankAcct));
  },

  clearBankAccts() {
    $('.player-bank-num').text(formatMoney(0));
  },

  displayBonusIntro(winner, score) {
    $('.popup-cover').css('display', 'unset');
    $('.bonus-round-intro').css('display', 'flex');
    $('.name-of-bonus-player').text(winner);
    $('.win-message').text(' MOVES TO THE BONUS ROUND!');
    $('.start-bonus-round').show();
    $('.new-game').hide();
    $('.prize').hide();
    $('.winner-money-pre-bonus').text(formatMoney(score));
  },

  displayBonusResult(didWin, prize, total) {
    $('.popup-cover').css('display', 'unset');
    $('.bonus-round-intro').css('display', 'flex');
    $('.win-message').text(didWin ? ' WINS THE BONUS!' : ' RAN OUT OF TIME!');
    $('.prize-label').text(didWin ? 'You won' : 'The prize was');
    $('.prize-amount').text(formatMoney(prize));
    $('.prize').show();
    $('.winner-money-pre-bonus').text(formatMoney(total));
    $('.start-bonus-round').hide();
    $('.new-game').show();
  },

  startBonusRound() {
    $('.popup-cover').css('display', 'none');
    $('.bonus-round-intro').css('display', 'none');
    $('body').addClass('bonus-round');
  },

  resetGameDisplay() {
    $('.bonus-round-intro').css('display', 'none');
    $('.popup-cover').css('display', 'none');
  },

  displayLobby(isShown) {
    $('.home-screen').toggleClass('in-lobby', isShown);
  },

  showSharedProblem() {
    $('.name-note').text('Shared games can\'t be reached. Try again shortly').
      addClass('name-needed');
  },

  displayShared(isShared) {
    $('body').toggleClass('shared-game', isShared);
    $('.player').removeClass('phone-away');
  },

  displayAwayPhones(phones) {
    [1, 2, 3].forEach(seat => {
      let phone = phones.find(each => each.seat === seat);
      $(`.player${seat}-box`).
        toggleClass('phone-away', !phone || !phone.isConnected);
    });
  },

  displayTurnBanner(heading, text, canSkip) {
    $('.turn-heading').text(heading);
    $('.turn-note').text(text);
    $('.skip-button').prop('hidden', !canSkip);
  },

  displayControls(isShown) {
    let label = isShown ? 'Hide turn controls' : 'Show turn controls';
    $('body').toggleClass('controls-hidden', !isShown);
    $('.solve-input').prop('readonly', !isShown);
    $('.controls-button').attr({
      'aria-label': label,
      'aria-pressed': !isShown,
      title: label
    });
  },

  resetOnQuit() {
    $('.vowel-error').css('display', 'none');
    $('.solve-popup').css('display', 'none');
    $('.solve-input').val('');
  }

}

export default domUpdates;