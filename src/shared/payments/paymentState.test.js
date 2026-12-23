import assert from "node:assert/strict";
import test from "node:test";

import { billState, isPaid } from "./paymentState.js";

const order = (status) => ({ status });
const pay = (status) => ({ status });

test("the bill opens only when the order is served", () => {
  for (const s of ["PLACED", "ACCEPTED_BY_WAITER", "SENT_TO_KITCHEN", "IN_PROGRESS", "READY"]) {
    assert.equal(billState(order(s), null), "not_yet");
  }
  assert.equal(billState(order("SERVED"), null), "payable");
});

test("an open payment can be opened again, a failed one is offered a retry", () => {
  assert.equal(billState(order("SERVED"), pay("PENDING")), "payable");
  assert.equal(billState(order("SERVED"), pay("PROCESSING")), "payable");
  assert.equal(billState(order("SERVED"), pay("FAILED")), "failed");
});

test("paid means the backend says SUCCESSFUL, whatever the order status shows", () => {
  assert.equal(billState(order("COMPLETED"), pay("SUCCESSFUL")), "paid");
  assert.equal(billState(order("SERVED"), pay("SUCCESSFUL")), "paid");
  assert.equal(isPaid(pay("SUCCESSFUL")), true);
  for (const s of ["PENDING", "PROCESSING", "FAILED", "REFUND_PENDING", "REFUNDED"]) assert.equal(isPaid(pay(s)), false);
  assert.equal(isPaid(null), false);
});

test("a cancelled order cannot be paid, and a refund is shown as a refund", () => {
  assert.equal(billState(order("CANCELLED"), null), "none");
  assert.equal(billState(order("CANCELLED"), pay("FAILED")), "none");
  assert.equal(billState(order("CANCELLED"), pay("REFUND_PENDING")), "refund");
  assert.equal(billState(order("CANCELLED"), pay("REFUNDED")), "refund");
});

test("a completed order without a payment record shows no bill action", () => {
  assert.equal(billState(order("COMPLETED"), null), "not_yet");
});
