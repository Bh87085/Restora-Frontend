// Wording for the admin order timeline. Pure functions, no React, so they can be tested.

import { adminStatusLabel } from "../orderStatus.js";
import { paymentLabel } from "../payments/adminPaymentState.js";

// "Placed → Accepted by waiter". The very first row has no "from": the order was just created.
export function changeText(change) {
  const to = adminStatusLabel(change.to_status);
  return change.from_status ? `${adminStatusLabel(change.from_status)} → ${to}` : `Order created (${to})`;
}

// Empty "changed_by" means the system did it, for example a successful payment completing the order.
export const actorText = (change) => (change.changed_by ? `by ${change.changed_by}` : "by the system");

// "Paid ₹250 · pay_abc", "Failed ₹250", "Refund requested ₹250 · rfnd_x".
export function paymentText(payment) {
  const label = payment.razorpay_refund_id && payment.status === "REFUND_PENDING"
    ? "Refund requested"
    : paymentLabel(payment.status);
  const ref = payment.razorpay_refund_id ?? payment.razorpay_payment_id;
  return `${label} ₹${payment.amount}${ref ? ` · ${ref}` : ""}`;
}
