// The live connection to the backend, with no React in it so it can be tested on its own.
//
// What it does:
//   1. asks for a one-time ticket (getTicket), then opens the WebSocket with it;
//   2. forwards the small events ("order.placed", "order.updated", "payment.updated") to onEvent;
//   3. if the connection drops, waits a little (longer each time) and connects again with a
//      NEW ticket (a ticket works only once);
//   4. after a reconnect it sends {type: "resync"}, because events sent while we were
//      offline are gone. The screen answers by refetching over REST, which is always right.
//
// Everything it needs from outside is passed in, which is what lets the tests fake it.

const PING_MS = 25000; // a small "ping" now and then keeps the connection open through proxies
const FIRST_DELAY_MS = 1000;
const MAX_DELAY_MS = 30000;

export function createLiveConnection({
  getTicket, // async () => ticket string, or null when this user may not connect (give up)
  openSocket, // (ticket) => WebSocket
  onEvent,
  onStatus = () => {},
  timers = { setTimeout, clearTimeout, setInterval, clearInterval },
  random = Math.random,
}) {
  let stopped = true;
  let socket = null;
  let retryTimer = null;
  let pingTimer = null;
  let attempt = 0;
  let connectedBefore = false;

  function stopPing() {
    if (pingTimer !== null) timers.clearInterval(pingTimer);
    pingTimer = null;
  }

  function startPing(ws) {
    stopPing();
    pingTimer = timers.setInterval(() => {
      if (ws.readyState === 1) ws.send("ping");
    }, PING_MS);
  }

  function retryLater() {
    if (stopped) return;
    // 1s, 2s, 4s ... up to 30s. Randomised a little so a whole restaurant of phones does
    // not reconnect in the same instant after a server restart.
    const base = Math.min(MAX_DELAY_MS, FIRST_DELAY_MS * 2 ** attempt);
    attempt += 1;
    retryTimer = timers.setTimeout(connect, base * (0.5 + random() / 2));
  }

  async function connect() {
    retryTimer = null;
    let ticket;
    try {
      ticket = await getTicket();
    } catch {
      retryLater(); // network trouble: try again later
      return;
    }
    if (stopped) return; // we were stopped while waiting for the ticket
    if (ticket === null) {
      onStatus(false); // not allowed to connect (signed out, or must change password)
      return;
    }

    const ws = openSocket(ticket);
    socket = ws;

    ws.onmessage = (message) => {
      if (socket !== ws) return;
      if (message.data === "pong") return;
      let event;
      try {
        event = JSON.parse(message.data);
      } catch {
        return;
      }
      if (event.type === "connected") {
        attempt = 0; // a good connection: the next failure starts from a short wait again
        startPing(ws);
        onStatus(true);
        if (connectedBefore) onEvent({ type: "resync" });
        connectedBefore = true;
      } else if (typeof event.type === "string" && /^(order|payment)\./.test(event.type)) {
        onEvent(event);
      }
    };

    ws.onclose = () => {
      if (socket !== ws) return; // an old socket we already replaced or stopped
      socket = null;
      stopPing();
      onStatus(false);
      retryLater();
    };

    ws.onerror = () => {}; // an error is always followed by a close, which does the work
  }

  return {
    start() {
      if (!stopped) return;
      stopped = false;
      connect();
    },
    stop() {
      stopped = true;
      if (retryTimer !== null) timers.clearTimeout(retryTimer);
      retryTimer = null;
      stopPing();
      const ws = socket;
      socket = null; // so its close event does not trigger a reconnect
      if (ws) ws.close();
    },
  };
}
