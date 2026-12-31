import Player from './Player.js';
import drawWheel from './wheelGraphic.js';
import { drawFrame, spinTo } from './wheelMotion.js';

function formatMoney(amount) {
  return `$${amount.toLocaleString('en-US')}`;
}

const domUpdates = {

  getPlayerNames() {
    let players = [];
    players.push(this.getPlayerOne());
    players.push(this.getPlayerTwo());
    players.push(this.getPlayerThree());
    return players;
  },

  getPlayerOne() {
    if ($('.player1-name').val()) {
      var playerOne = new Player($('.player1-name').val());
    } else {
      var playerOne = new Player('Player 1');
    }
    return playerOne;
  },
  
  getPlayerTwo() {
    if ($('.player2-name').val()) {
      var playerTwo = new Player($('.player2-name').val());
    } else {
      var playerTwo = new Player('Player 2');
    }
    return playerTwo;
  },
  
  getPlayerThree() {
    if ($('.player3-name').val()) {
      var playerThree = new Player($('.player3-name').val());
    } else {
      var playerThree = new Player('Player 3');
    }
    return playerThree;
  },

  clearInputs() {
    $('.player1-name').val('');
    $('.player2-name').val('');
    $('.player3-name').val('');
  },

  goToGameScreen() {
    $('.home-screen').css('display', 'none');
    $('.popup-cover').css('display', 'none');
  },

  displayNames(players, index) {
    players.forEach((player, i) => {
      let box = $(`.player${i + 1}-box`);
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
    spinTo(wedgeIndex * 360 / wedgeCount);
  },

  hideWheel() {
    $('.popup-cover').css('display', 'none');
    $('.wheel').toggleClass('slide-in');
  },

  populatePuzzleSquares(puzzle) {
    let letterBoxArray = Array.from($('.letter-content'));
    let revealSound = new Audio('./audio/reveal.mp3');
    revealSound.play();
    puzzle.forEach((letter, i) => {
      let isLetter = !['-', '&', '\'', ' '].includes(letter);
      $(letterBoxArray[i]).text(letter);
      $(letterBoxArray[i]).css('opacity', isLetter ? 0 : 1);
      $(letterBoxArray[i]).parent().toggleClass('lit', letter !== ' ');
    });
  },

  showBonusLetters() {
    let letterBoxArray = Array.from($('.lit .letter-content'));
    for (let i = 0; i < 7; i++) {
      let rand = Math.floor(Math.random() * letterBoxArray.length);
      $(letterBoxArray[rand]).css('opacity', 1);
    }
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
  },

  resetPuzzleSquares() {
    let letterBoxArray = Array.from($('.letter-content'));
    letterBoxArray.forEach(box => {
      $(box).text('');
      $(box).parent().removeClass('lit');
    })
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
    $('.wheel-circle').html(drawWheel(wheel.spinValues, wheel.colors));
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

  disableKeyboard() {
    let keyboardLetters = Array.from($('.keyboard-letters'));
    keyboardLetters.forEach(letter => {
      if (!$(letter).hasClass('vowel')) {
        $(letter).toggleClass('temp-disabled');
      }
    })
  },

  displaySolvePopup() {
    $('.solve-popup').css('display', 'flex');
    $('.solve-input').focus();
  },

  hideSolvePopup() {
    $('.solve-popup').css('display', 'none');
  },

  updateBankAccts(winner, i) {
    $(`.player${i + 1}-box .player-bank-num`).
      text(formatMoney(winner.bankAcct));
  },

  clearBankAccts() {
    $('.player-bank-num').text(formatMoney(0));
  },

  displayBonusIntro(winner, score) {
    $('.popup-cover').css('display', 'unset');
    $('.bonus-round-intro').css('display', 'flex');
    $('.name-of-bonus-player').text(winner);
    $('.winner-money-pre-bonus').text(score);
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

  resetOnQuit() {
    $('.vowel-error').css('display', 'none');
    $('.solve-popup').css('display', 'none');
    $('.solve-input').val('');
  }

}

export default domUpdates;