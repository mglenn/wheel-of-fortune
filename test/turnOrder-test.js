const chai = require('chai');
const expect = chai.expect;
const spies = require('chai-spies');
chai.use(spies);

global.domUpdates = require('../js/DOM.js');
global.data = require('../js/data.js');
const Game = require('../js/Game.js');

describe('Turn order', () => {

  function getTurns(playerCount) {
    let game = new Game();
    game.players = Array.from({ length: playerCount }, () => ({}));
    return [1, 2, 3, 4].map(() => {
      game.endTurn();
      return game.playerIndex;
    });
  }

  beforeEach(() => {
    chai.spy.on(global.domUpdates, ['newPlayerTurn', 'disableKeyboard'],
      () => true);
  });

  afterEach(() => {
    chai.spy.restore(global.domUpdates);
  });

  it('should rotate between three players', () => {
    expect(getTurns(3)).to.deep.equal([1, 2, 0, 1]);
  });

  it('should alternate between two players', () => {
    expect(getTurns(2)).to.deep.equal([1, 0, 1, 0]);
  });

  it('should stay with a single player', () => {
    expect(getTurns(1)).to.deep.equal([0, 0, 0, 0]);
  });
});
