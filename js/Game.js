import data from './data.js';
import domUpdates from './DOM.js';
import Round from './Round.js';
import BonusRound from './BonusRound.js';

class Game {
  constructor() {
    this.round = 0;
    this.bonusRound = false;
    this.players = null;
    this.playerIndex = 0;
    this.puzzles = [];
    this.lastPuzzle= {};
    this.winner = null;
  }

  getPlayers(players = domUpdates.getPlayerNames()) {
    this.players = players;
    if (!this.players.length) {
      domUpdates.showNameNeeded();
      return false;
    }
    domUpdates.clearInputs();
    domUpdates.goToGameScreen();
    return true;
  }

  startRound() {
    this.round++;
    $('.round-num').text(this.round);
    // One word in round 1, up to four words in round 4 and the bonus round
    let wordCount = Math.min(this.round, 4);
    let puzzleBank = this.puzzles.filter(puzzle =>
      puzzle.number_of_words === wordCount);
    if (this.round === 6) {
      return;
    } else if (this.round === 5) {
      this.bonusRound = true;
      $('.round-num').text('$');
      return new BonusRound(puzzleBank);
    } else {
      return new Round(puzzleBank, data.wheel);
    }
  }

  endTurn() {
    this.playerIndex = (this.playerIndex + 1) % this.players.length;
    domUpdates.newPlayerTurn(this.players, this.playerIndex);
    domUpdates.disableKeyboard();
  }

  endRound() {
    let winner = this.players[this.playerIndex];
    winner.bankAcct += winner.wallet;
    domUpdates.updateBankAccts(winner);
    domUpdates.displayWinner(winner.name, winner.wallet);
    this.players.forEach(player => {
      player.wallet = 0;
    });
  }

  endGame() {
    let winner = this.players.slice().sort((a, b) => {
      return b.bankAcct - a.bankAcct;
    })[0];
    let winningScore = winner.bankAcct;
    this.playerIndex = this.players.indexOf(winner);
    domUpdates.displayNames(this.players, this.playerIndex);
    domUpdates.displayBonusIntro(winner.name, winningScore);
    return winner;
  }

  quitGame() {
    this.round = 0;
    this.playerIndex = 0;
    this.bonusRound = false;
    domUpdates.goToHomeScreen();
    domUpdates.resetPuzzleSquares();
    domUpdates.resetKeyboard();
    domUpdates.clearBankAccts();
  }

  setUpWheel() {
    domUpdates.enableLetters();
    domUpdates.displayWheel();
  }

  tearDownWheel(wheel, round) {
    domUpdates.hideWheel();
    wheel.grabSpinValue();
    if (this.bonusRound) {
      round.bonusWheelValue = wheel.currentValue;
    }
  }
}


export default Game;