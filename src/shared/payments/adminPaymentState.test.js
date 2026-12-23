import assert from "node:assert/strict";
import test from "node:test";

import { canAcknowledge, canRefund, needsAttention, paymentLabel, refundRequested } from "./adminPaymentState.js";

const pay = (status, extra = {}) => ({ status, razorpay_refund_id: null, acknowledged_at: null, ...extra });

test("only a payment waiting for its refund can be refunded", () => {
  assert.equal(canRefund(pay("REFUND_PENDING")), true);
  for (const s of ["PENDING", "PROCESSING", "SUCCESSFUL", "FAILED", "REFUNDED"]) {
    assert.equal(canRefund(pay(s)), false);
  }
});

test("after the refund was requested the button is gone and we wait for Razorpay", () => {
  const asked = pay("REFUND_PENDING", { razorpay_refund_id: "rfnd_1" });
  assert.equal(canRefund(asked), false);
  assert.equal(refundRequested(asked), true);
  assert.equal(refundRequested(pay("REFUND_PENDING")), false);
});

test("acknowledge is offered once, and only when money is involved", () => {
  assert.equal(canAcknowledge(pay("SUCCESSFUL")), true);
  assert.equal(canAcknowledge(pay("SUCCESSFUL", { acknowledged_at: "2026-12-23T10:00:00Z" })), false);
  assert.equal(canAcknowledge(pay("PENDING")), false);
  assert.equal(canAcknowledge(pay("FAILED")), false);
});

test("attention means an unseen payment or a refund that is still to do", () => {
  assert.equal(needsAttention(pay("SUCCESSFUL")), true);
  assert.equal(needsAttention(pay("SUCCESSFUL", { acknowledged_at: "x" })), false);
  assert.equal(needsAttention(pay("REFUND_PENDING", { acknowledged_at: "x" })), true);
  assert.equal(needsAttention(pay("PENDING")), false);
});

test("labels are friendly, unknown statuses pass through", () => {
  assert.equal(paymentLabel("SUCCESSFUL"), "Paid");
  assert.equal(paymentLabel("SOMETHING_NEW"), "SOMETHING_NEW");
});
