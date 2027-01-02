import connectToRoom from './roomConnection.js';

const STORAGE_KEY = 'phone-seat';
const USED_LETTERS_KEY = 'hide-used-letters';
const VOWELS = ['A', 'E', 'I', 'O', 'U'];
const LETTERS = Array.from('BCDFGHJKLMNPQRSTVWXYZAEIOU');
const ALPHABET = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
const LAST_SECONDS = 3;

// The other tab is still using the seat, so it stays saved
const REPLACED = 'Opened elsewhere';

const ENDINGS = {
  ended: 'The game has been closed',
  removed: 'You were taken out of the game',
  [REPLACED]: 'You\'re playing in another tab'
};

// What the other players are told while someone takes their turn
const ACTIVITIES = {
  choose: 'Choosing what to do',
  wheel: 'About to spin',
  spinning: 'Spinning the wheel',
  letter: 'Picking a letter',
  revealing: 'Showing the letters',
  solve: 'Solving the puzzle',
  'bonus-intro': 'Getting ready for the bonus round',
  'bonus-pick': 'Picking letters'
};

let $ = selector => document.querySelector(selector);
let connection;
let mySeat;
let update;
let isWaiting = false;
let isBuyingVowel = false;
let areUsedLettersHidden = loadChoice();
let lastGuessCount = 0;
let wakeLock;

// Storage can be turned off, in which case a refresh has to join again by name
function loadSeat() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (error) {
    return {};
  }
}

function saveSeat(seat) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seat));
  } catch (error) {
    // Nothing else depends on this
  }
}

function loadChoice() {
  try {
    return localStorage.getItem(USED_LETTERS_KEY) === 'true';
  } catch (error) {
    return false;
  }
}

function saveChoice() {
  try {
    localStorage.setItem(USED_LETTERS_KEY, areUsedLettersHidden);
  } catch (error) {
    // It goes back to showing them after a refresh
  }
}

function join(code, name, token) {
  let isJoined = false;
  let hello = { type: 'join', name, token };
  $('.join-form button').disabled = true;
  $('.join-problem').textContent = 'Joining';
  connection = connectToRoom(code, {
    // After a dropped connection, the token gets the same seat back
    getHello: () => hello,
    onMessage: message => {
      if (message.type === 'joined') {
        isJoined = true;
        mySeat = message.seat;
        hello = { type: 'join', name: message.name, token: message.token };
        saveSeat({ code, name: message.name, token: message.token });
        showGame();
      } else if (message.type === 'refused') {
        showJoinForm(message.message);
      } else if (message.type === 'update') {
        update = message;
        isWaiting = false;
        render();
      }
    },
    onStatus: isOnline => {
      if (isJoined) {
        showConnection(isOnline ? '' : 'Reconnecting');
      } else if (!isOnline) {
        $('.join-problem').textContent = 'Can\'t reach the game. Trying again';
      }
    },
    onEnd: reason => {
      if (ENDINGS[reason]) {
        showJoinForm(ENDINGS[reason]);
      }
    }
  });
}

function showConnection(text) {
  $('.connection-note').hidden = !text;
  $('.connection-note').textContent = text;
}

function showJoinForm(problem) {
  let { code = '', name = '' } = loadSeat();
  if (problem !== ENDINGS[REPLACED]) {
    saveSeat({ name });
  }
  showConnection('');
  $('.game').hidden = true;
  $('.join-form').hidden = false;
  $('.join-form button').disabled = false;
  $('.join-problem').textContent = problem;
  $('.code-input').value = $('.code-input').value || code;
  $('.name-input').value = $('.name-input').value || name;
  if (wakeLock) {
    wakeLock.release();
    wakeLock = null;
  }
}

function showGame() {
  $('.join-form').hidden = true;
  $('.game').hidden = false;
  document.activeElement.blur();
  keepAwake();
}

// Stops the phone from locking itself between turns, where it allows that
function keepAwake() {
  if (navigator.wakeLock && document.visibilityState === 'visible') {
    navigator.wakeLock.request('screen').then(lock => {
      wakeLock = lock;
    }, () => {});
  }
}

// Ignores everything else until the laptop answers, so a double tap can't
// count twice
function act(action) {
  if (!isWaiting && connection.send({ type: 'action', action })) {
    isWaiting = true;
    isBuyingVowel = false;
    render();
  }
}

function formatMoney(amount) {
  return `$${amount.toLocaleString('en-US')}`;
}

function makeElement(tag, className, text) {
  let element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function renderPlayers(players, { activeSeat, isBonus }) {
  $('.players').replaceChildren(...players.map(player => {
    let box = makeElement('li', 'player', '');
    let phone = update.players.find(({ seat }) => seat === player.seat);
    let isHere = phone && phone.isConnected;
    box.dataset.seat = player.seat;
    box.classList.toggle('active', player.seat === activeSeat);
    box.append(makeElement('p', 'player-name',
      player.seat === mySeat ? `${player.name} (you)` : player.name));
    if (player.wallet !== undefined) {
      box.append(makeElement('p', 'player-score',
        formatMoney(isBonus ? player.bankAcct : player.wallet)));
      box.append(makeElement('p', 'player-bank', isHere ?
        `Bank ${formatMoney(player.bankAcct)}` : 'Disconnected'));
    } else if (!isHere) {
      box.append(makeElement('p', 'player-bank', 'Disconnected'));
    }
    return box;
  }));
}

// Which set of buttons to show, if it's this player's turn
function getPanel({ stage }) {
  if (stage === 'choose') {
    return isBuyingVowel ? 'letters' : 'choose';
  }
  return {
    wheel: 'wheel',
    letter: 'letters',
    solve: 'solve',
    'bonus-intro': 'start',
    'bonus-pick': 'letters'
  }[stage];
}

function getMyHeading(state) {
  if (isBuyingVowel) {
    return 'Pick a vowel';
  }
  return {
    letter: `${formatMoney(state.spinValue || 0)} a letter`,
    solve: 'Solve it',
    spinning: 'Spinning',
    revealing: 'Showing the letters',
    'bonus-intro': 'You\'re in the bonus round!',
    'bonus-pick': 'Your letters'
  }[state.stage] || 'Your turn';
}

function getMyNote(state) {
  if (isBuyingVowel) {
    return `It costs ${formatMoney(state.vowelPrice)}`;
  }
  return {
    letter: 'Pick a consonant',
    spinning: 'Watch the big screen',
    revealing: 'Watch the big screen'
  }[state.stage] || state.note;
}

function renderLobby() {
  setText('Waiting to start', 'You\'re in!',
    'The game starts on the big screen');
  showPanel('lobby');
}

function renderResult({ result, activeSeat, players }) {
  let { name } = players.find(({ seat }) => seat === activeSeat);
  let who = activeSeat === mySeat ? 'You' : name;
  setText('Game over', result.didWin ? `${who} won the bonus!` :
    `${who} ran out of time`, `The answer was ${result.answer}. ` +
    `Final score ${formatMoney(result.total)}`);
  showPanel(null);
}

function renderTurn(state) {
  let isMyTurn = state.activeSeat === mySeat;
  let active = state.players.find(({ seat }) => seat === state.activeSeat);
  let place = state.isBonus ? 'Bonus round' : `Round ${state.round}`;
  if (state.stage === 'round-over') {
    setText(place, state.note, 'The next round is about to start');
    return showPanel(null);
  }
  if (isMyTurn) {
    setText(`${place}: ${state.category}`, getMyHeading(state),
      getMyNote(state));
  } else {
    setText(`${place}: ${state.category}`, `${active.name}'s turn`,
      state.note || ACTIVITIES[state.stage]);
  }
  showPanel(isMyTurn ? getPanel(state) : null);
}

function setText(round, heading, note) {
  $('.round').textContent = round;
  $('.heading').textContent = heading;
  $('.note').textContent = note;
}

function showPanel(name) {
  document.querySelectorAll('.panel').forEach(panel => {
    let isShown = panel.dataset.panel === name;
    let isOpening = isShown && panel.hidden;
    panel.hidden = !isShown;
    // Locking the answer box would close the phone's keyboard
    panel.inert = name !== 'solve' &&
      (isWaiting || !update.isHostConnected);
    if (isOpening && name === 'solve') {
      $('.answer-input').value = '';
      $('.answer-input').focus();
    }
  });
}

function renderChoices({ openLetters, vowelPrice, players }) {
  let { wallet } = players.find(({ seat }) => seat === mySeat);
  let hasVowels = openLetters.some(letter => VOWELS.includes(letter));
  let button = $('.vowel-choice');
  let canAfford = wallet >= vowelPrice;
  button.disabled = !hasVowels || !canAfford;
  button.textContent = 'Buy a vowel';
  button.append(makeElement('span', 'button-note', !hasVowels ?
    'None left' : canAfford ? formatMoney(vowelPrice) :
      `You need ${formatMoney(vowelPrice)}`));
  $('.spin-choice').disabled =
    openLetters.every(letter => VOWELS.includes(letter));
}

function renderKeys({ stage, openLetters }) {
  let shown = LETTERS.filter(letter => stage === 'bonus-pick' ||
    VOWELS.includes(letter) === isBuyingVowel);
  $('.keys').classList.toggle('only-vowels', isBuyingVowel);
  $('.keys').replaceChildren(...shown.map(letter => {
    let key = makeElement('button', 'key', letter);
    key.type = 'button';
    key.classList.toggle('vowel', VOWELS.includes(letter));
    key.disabled = !openLetters.includes(letter);
    return key;
  }));
  $('.vowel-back').hidden = !isBuyingVowel;
}

// The laptop's own letters may be hidden, so every phone can show them
function renderUsedLetters({ usedLetters = [] }) {
  $('.used-button').textContent =
    `${areUsedLettersHidden ? 'Show' : 'Hide'} used letters`;
  $('.used-button').setAttribute('aria-expanded', !areUsedLettersHidden);
  $('.used-letters').hidden = areUsedLettersHidden;
  $('.used-letters').replaceChildren(...ALPHABET.map(letter => {
    let isUsed = usedLetters.includes(letter);
    let item = makeElement('li', isUsed ? 'is-used' : '', letter);
    item.setAttribute('aria-hidden', !isUsed);
    return item;
  }));
}

function renderTimer({ secondsLeft }) {
  let isTimed = secondsLeft !== null;
  $('.timer').hidden = !isTimed;
  $('.timer').textContent = secondsLeft;
  $('.timer').classList.toggle('time-low', secondsLeft <= LAST_SECONDS);
  $('.solve-back').hidden = isTimed;
}

function render() {
  let { state, players, isHostConnected } = update;
  let isPlaying = state.stage !== 'lobby';
  let isMyTurn = isPlaying && state.activeSeat === mySeat;
  if (!isMyTurn || state.stage !== 'choose') {
    isBuyingVowel = false;
  }
  showConnection(isHostConnected ? '' :
    'The big screen is disconnected. Waiting for it to come back');
  document.body.classList.toggle('my-turn', isMyTurn);
  $('.used').hidden = !isPlaying || state.stage === 'over';
  renderPlayers(isPlaying ? state.players : players, state);
  if (!isPlaying) {
    return renderLobby();
  }
  if (state.stage === 'over') {
    return renderResult(state);
  }
  renderTurn(state);
  renderUsedLetters(state);
  if (isMyTurn) {
    renderChoices(state);
    renderKeys(state);
    renderTimer(state);
    // A wrong guess in the bonus round starts again with an empty box
    if (state.guessCount !== lastGuessCount) {
      $('.answer-input').value = '';
    }
  }
  lastGuessCount = state.guessCount;
}

$('.join-form').addEventListener('submit', event => {
  event.preventDefault();
  let code = $('.code-input').value.trim().toUpperCase();
  let name = $('.name-input').value.trim();
  let saved = loadSeat();
  if (!/^[A-Z]{4}$/.test(code)) {
    $('.join-problem').textContent = 'The code is four letters';
    return;
  }
  join(code, name, saved.code === code ? saved.token : undefined);
});

$('.game').addEventListener('click', ({ target }) => {
  let button = target.closest('button');
  if (!button) {
    return;
  }
  if (button.dataset.action) {
    act({ type: button.dataset.action });
  } else if (button.matches('.key')) {
    act({
      type: isBuyingVowel ? 'vowel' : 'letter', letter: button.textContent
    });
  } else if (button.matches('.vowel-choice, .vowel-back')) {
    isBuyingVowel = button.matches('.vowel-choice');
    render();
  } else if (button.matches('.used-button')) {
    areUsedLettersHidden = !areUsedLettersHidden;
    saveChoice();
    render();
  }
});

$('.leave-button').addEventListener('click', () => {
  connection.send({ type: 'leave' });
});

// The big screen shows the answer as it's typed
$('.answer-input').addEventListener('input', ({ target }) => {
  connection.send({
    type: 'action', action: { type: 'draft', text: target.value }
  });
});

$('[data-panel="solve"]').addEventListener('submit', event => {
  event.preventDefault();
  let text = $('.answer-input').value;
  if (text.trim()) {
    act({ type: 'answer', text });
  }
});

document.addEventListener('visibilitychange', () => {
  if (!connection || $('.game').hidden) {
    return;
  }
  let isAway = document.visibilityState !== 'visible';
  connection.send({ type: 'away', isAway });
  if (!isAway) {
    keepAwake();
  }
});

// A refreshed phone goes straight back to its game
function start() {
  let saved = loadSeat();
  let code = (new URLSearchParams(location.search).get('code') || '').
    toUpperCase();
  $('.code-input').value = code || saved.code || '';
  $('.name-input').value = saved.name || '';
  if (saved.token && (!code || code === saved.code)) {
    join(saved.code, saved.name, saved.token);
  } else {
    (code ? $('.name-input') : $('.code-input')).focus();
  }
}

start();
