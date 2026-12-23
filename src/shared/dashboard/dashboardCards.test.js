import assert from "node:assert/strict";
import test from "node:test";

import { dashboardGroups, formatRupees } from "./dashboardCards.js";

const data = {
  orders_today: 12, revenue_today: 12500, completed_today: 9, cancelled_today: 1,
  pending: 2, in_preparation: 3, stuck_placed: 1, stuck_after_minutes: 10, active_waiters: 4, active_kitchen: 2,
};

const cardMap = (d) => Object.fromEntries(dashboardGroups(d).flatMap((g) => g.cards).map((c) => [c.key, c]));

test("there are three groups, and every number from the server is shown once", () => {
  const groups = dashboardGroups(data);
  assert.deepEqual(groups.map((g) => g.title), ["Today", "Right now", "Staff on the system"]);
  const keys = groups.flatMap((g) => g.cards.map((c) => c.key)).sort();
  // stuck_after_minutes is not a card of its own: it is part of the "stuck" card's label.
  assert.deepEqual(keys, Object.keys(data).filter((k) => k !== "stuck_after_minutes").sort());
});

test("revenue is shown in rupees with Indian digit grouping", () => {
  assert.equal(formatRupees(0), "₹0");
  assert.equal(formatRupees(250), "₹250");
  assert.equal(formatRupees(125000), "₹1,25,000");
  assert.equal(cardMap(data).revenue_today.value, "₹12,500");
});

test("stuck orders name the limit and are highlighted only when there are some", () => {
  const stuck = cardMap(data).stuck_placed;
  assert.equal(stuck.label, "Waiting over 10 min");
  assert.equal(stuck.warn, true);
  assert.equal(cardMap({ ...data, stuck_placed: 0 }).stuck_placed.warn, false);
  assert.equal(cardMap({ ...data, stuck_after_minutes: 5 }).stuck_placed.label, "Waiting over 5 min");
});

test("waiting orders are highlighted only when there are some", () => {
  assert.equal(cardMap(data).pending.warn, true);
  assert.equal(cardMap({ ...data, pending: 0 }).pending.warn, false);
});
