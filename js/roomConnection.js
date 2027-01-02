const PING_GAP = 15000;
const PONG_LIMIT = 5000;
const FIRST_RETRY = 500;
const LONGEST_RETRY = 5000;

// The room closes a connection with one of these when it shouldn't come back
const FINAL_CODES = 4000;

// Keeps a laptop or a phone connected to its room. `getHello` returns the first
// message of each connection, which says who this is.
export default function connectToRoom(code, { getHello, onMessage, onStatus,
  onEnd }) {
  let socket;
  let retryTimer;
  let pongTimer;
  let retryGap = FIRST_RETRY;
  let isFinished = false;

  function open() {
    clearTimeout(retryTimer);
    let current = new WebSocket(
      `${location.origin.replace('http', 'ws')}/api/rooms/${code}/socket`);
    socket = current;
    current.addEventListener('open', () => {
      current.send(JSON.stringify(getHello()));
    });
    current.addEventListener('message', ({ data }) => {
      clearTimeout(pongTimer);
      if (current !== socket || data === 'pong') {
        return;
      }
      retryGap = FIRST_RETRY;
      onStatus(true);
      onMessage(JSON.parse(data));
    });
    current.addEventListener('close', event => {
      if (current === socket) {
        handleClose(event);
      }
    });
  }

  function handleClose({ code: closeCode, reason }) {
    clearTimeout(pongTimer);
    if (isFinished) {
      return;
    }
    if (closeCode >= FINAL_CODES) {
      finish();
      return onEnd(reason);
    }
    onStatus(false);
    clearTimeout(retryTimer);
    retryTimer = setTimeout(open, retryGap);
    retryGap = Math.min(retryGap * 2, LONGEST_RETRY);
  }

  // A connection can die without closing, so it is replaced if the room
  // doesn't answer
  function ping() {
    if (socket.readyState !== WebSocket.OPEN) {
      return;
    }
    socket.send('ping');
    clearTimeout(pongTimer);
    pongTimer = setTimeout(() => {
      socket.close();
      onStatus(false);
      open();
    }, PONG_LIMIT);
  }

  // Phones pause the page while they're locked, so check as soon as it's back
  function wake() {
    if (document.visibilityState !== 'visible') {
      return;
    }
    if (socket.readyState === WebSocket.OPEN) {
      ping();
    } else if (socket.readyState !== WebSocket.CONNECTING) {
      open();
    }
  }

  let pingTimer = setInterval(ping, PING_GAP);
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  open();

  function finish() {
    isFinished = true;
    clearInterval(pingTimer);
    clearTimeout(retryTimer);
    clearTimeout(pongTimer);
    document.removeEventListener('visibilitychange', wake);
    window.removeEventListener('online', wake);
  }

  return {
    send(message) {
      let isOpen = socket.readyState === WebSocket.OPEN;
      if (isOpen) {
        socket.send(JSON.stringify(message));
      }
      return isOpen;
    },

    close() {
      finish();
      socket.close();
    }
  };
}
