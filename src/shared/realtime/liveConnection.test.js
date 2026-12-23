// Run with: npm test   (Node's built-in test runner, no extra packages)
import assert from "node:assert/strict";
import { test } from "node:test";

import { createLiveConnection } from "./liveConnection.js";

class FakeSocket {
  constructor(ticket) {
    this.ticket = ticket;
    this.readyState = 1;
    this.sent = [];
    this.closed = false;
  }
  send(text) {
    this.sent.push(text);
  }
  close() {
    this.closed = true;
    this.readyState = 3;
  }
  // helpers the tests use to play the server's part
  say(data) {
    this.onmessage({ data: typeof data === "string" ? data : JSON.stringify(data) });
  }
  drop() {
    this.readyState = 3;
    this.onclose();
  }
}

// A clock we control: timers only run when the test says so.
function fakeTimers() {
  let nextId = 1;
  const pending = new Map();
  return {
    pending,
    setTimeout: (fn, ms) => (pending.set(nextId, { fn, ms, repeat: false }), nextId++),
    clearTimeout: (id) => pending.delete(id),
    setInterval: (fn, ms) => (pending.set(nextId, { fn, ms, repeat: true }), nextId++),
    clearInterval: (id) => pending.delete(id),
    timeouts: () => [...pending.values()].filter((t) => !t.repeat),
    intervals: () => [...pending.values()].filter((t) => t.repeat),
    // run the one waiting retry timer
    fireRetry() {
      const [id, t] = [...pending.entries()].find(([, t]) => !t.repeat);
      pending.delete(id);
      t.fn();
    },
  };
}

const tick = () => new Promise((resolve) => setImmediate(resolve)); // let async code finish

function setup({ ticket } = {}) {
  let counter = 0;
  ticket ??= () => "T" + ++counter; // a different ticket every time, like the real server
  const timers = fakeTimers();
  const sockets = [];
  const events = [];
  const statuses = [];
  const tickets = [];
  const connection = createLiveConnection({
    getTicket: async () => {
      const t = await ticket();
      tickets.push(t);
      return t;
    },
    openSocket: (t) => {
      const s = new FakeSocket(t);
      sockets.push(s);
      return s;
    },
    onEvent: (e) => events.push(e),
    onStatus: (s) => statuses.push(s),
    timers,
    random: () => 1, // no random shortening, so delays are exact
  });
  return { connection, timers, sockets, events, statuses, tickets };
}

test("connects with the ticket and reports live once the server greets us", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  assert.equal(t.sockets.length, 1);
  assert.equal(t.sockets[0].ticket, t.tickets[0]);
  assert.deepEqual(t.statuses, []); // not live until greeted
  t.sockets[0].say({ type: "connected", role: "waiter" });
  assert.deepEqual(t.statuses, [true]);
  assert.deepEqual(t.events, []); // the greeting is not an order event, and it is the first connect
});

test("order events are forwarded; pongs, bad data and unknown types are ignored", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  const ws = t.sockets[0];
  ws.say({ type: "connected", role: "kitchen" });
  ws.say({ type: "order.placed", order_id: 1, status: "PLACED" });
  ws.say({ type: "order.updated", order_id: 1, status: "ACCEPTED_BY_WAITER" });
  ws.say({ type: "payment.updated", order_id: 1, status: "SUCCESSFUL" });
  ws.say("pong");
  ws.say("not json {");
  ws.say({ type: "something.else" });
  ws.say({ type: "paymentx.updated" });
  assert.deepEqual(t.events, [
    { type: "order.placed", order_id: 1, status: "PLACED" },
    { type: "order.updated", order_id: 1, status: "ACCEPTED_BY_WAITER" },
    { type: "payment.updated", order_id: 1, status: "SUCCESSFUL" },
  ]);
});

test("after a drop it reconnects with a NEW ticket and asks the screen to resync", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  t.sockets[0].say({ type: "connected", role: "waiter" });
  t.sockets[0].drop();
  assert.deepEqual(t.statuses, [true, false]);
  assert.equal(t.timers.timeouts().length, 1); // a retry is waiting

  t.timers.fireRetry();
  await tick();
  assert.equal(t.sockets.length, 2);
  assert.notEqual(t.tickets[0], t.tickets[1]); // a ticket works only once
  assert.deepEqual(t.events, []); // nothing until we are greeted again
  t.sockets[1].say({ type: "connected", role: "waiter" });
  assert.deepEqual(t.events, [{ type: "resync" }]);
});

test("waits longer after each failure (1s, 2s, 4s ... max 30s) and starts over after a success", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  const delays = [];
  for (let i = 0; i < 8; i++) {
    t.sockets.at(-1).drop(); // refused before any greeting
    delays.push(t.timers.timeouts()[0].ms);
    t.timers.fireRetry();
    await tick();
  }
  assert.deepEqual(delays, [1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000]);

  t.sockets.at(-1).say({ type: "connected", role: "waiter" });
  t.sockets.at(-1).drop();
  assert.equal(t.timers.timeouts()[0].ms, 1000);
});

test("a failing ticket request is retried", async () => {
  let calls = 0;
  const t = setup({
    ticket: () => {
      calls += 1;
      if (calls === 1) throw new Error("network down");
      return "good";
    },
  });
  t.connection.start();
  await tick();
  assert.equal(t.sockets.length, 0);
  assert.equal(t.timers.timeouts().length, 1);
  t.timers.fireRetry();
  await tick();
  assert.equal(t.sockets.length, 1);
  assert.equal(t.sockets[0].ticket, "good");
});

test("when the user may not connect (no ticket) it gives up quietly", async () => {
  const t = setup({ ticket: () => null });
  // the test helper pushes the ticket into a list; null must still reach the connection
  t.connection.start();
  await tick();
  assert.equal(t.sockets.length, 0);
  assert.equal(t.timers.timeouts().length, 0);
  assert.deepEqual(t.statuses, [false]);
});

test("stop closes the socket, cancels the retry and never reconnects", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  const ws = t.sockets[0];
  ws.say({ type: "connected", role: "waiter" });
  t.connection.stop();
  assert.equal(ws.closed, true);
  assert.equal(t.timers.pending.size, 0); // the ping timer is gone too
  ws.onclose(); // the browser's close event arrives late
  assert.equal(t.timers.pending.size, 0);
  assert.equal(t.sockets.length, 1);
});

test("stop while waiting for the ticket opens nothing", async () => {
  const t = setup();
  t.connection.start();
  t.connection.stop(); // before the ticket arrived
  await tick();
  assert.equal(t.sockets.length, 0);
});

test("stop while a retry is waiting cancels it", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  t.sockets[0].drop();
  assert.equal(t.timers.timeouts().length, 1);
  t.connection.stop();
  assert.equal(t.timers.pending.size, 0);
});

test("pings only while the connection is open, and stops pinging after a drop", async () => {
  const t = setup();
  t.connection.start();
  await tick();
  const ws = t.sockets[0];
  ws.say({ type: "connected", role: "waiter" });
  const [ping] = t.timers.intervals();
  assert.equal(ping.ms, 25000);
  ping.fn();
  assert.deepEqual(ws.sent, ["ping"]);
  ws.drop();
  assert.equal(t.timers.intervals().length, 0);
});
