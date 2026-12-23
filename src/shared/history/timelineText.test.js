import assert from "node:assert/strict";
import test from "node:test";

import { actorText, changeText, paymentText } from "./timelineText.js";

test("a status change reads as from -> to, and the first row says the order was created", () => {
  assert.equal(changeText({ from_status: "PLACED", to_status: "ACCEPTED_BY_WAITER" }), "Placed → Accepted by waiter");
  assert.equal(changeText({ from_status: null, to_status: "PLACED" }), "Order created (Placed)");
});

test("an empty actor means the system did it", () => {
  assert.equal(actorText({ changed_by: "Ravi" }), "by Ravi");
  assert.equal(actorText({ changed_by: null }), "by the system");
});

test("a payment line shows the label, the amount and the most useful reference", () => {
  const base = { amount: 250, razorpay_payment_id: null, razorpay_refund_id: null };
  assert.equal(paymentText({ ...base, status: "FAILED" }), "Failed ₹250");
  assert.equal(paymentText({ ...base, status: "SUCCESSFUL", razorpay_payment_id: "pay_1" }), "Paid ₹250 · pay_1");
  assert.equal(
    paymentText({ ...base, status: "REFUND_PENDING", razorpay_payment_id: "pay_1", razorpay_refund_id: "rfnd_1" }),
    "Refund requested ₹250 · rfnd_1",
  );
  assert.equal(paymentText({ ...base, status: "REFUND_PENDING", razorpay_payment_id: "pay_1" }), "Needs refund ₹250 · pay_1");
});
