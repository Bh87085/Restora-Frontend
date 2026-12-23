// What the customer's bill area should show. Pure functions, no React, so they can be tested.
//
// The browser only READS the payment. "Paid" means the backend says SUCCESSFUL, which is set
// only by Razorpay's verified webhook. The popup closing happily proves nothing.

// payment: the answer of GET /orders/{id}/payment (null if none was started yet).
export function billState(order, payment) {
  const status = payment?.status ?? null;
  if (status === "SUCCESSFUL") return "paid";
  if (status === "REFUND_PENDING" || status === "REFUNDED") return "refund";
  if (order.status === "CANCELLED") return "none";
  if (order.status !== "SERVED") return "not_yet"; // the bill opens when the order is served
  return status === "FAILED" ? "failed" : "payable";
}

// The order is paid only when the backend says so.
export const isPaid = (payment) => payment?.status === "SUCCESSFUL";

// After the popup reports success we must wait for the webhook. This is the pause between
// re-checks, a few quick ones (the webhook usually lands within seconds), then we stop.
export const CONFIRM_DELAYS_MS = [1500, 2500, 4000, 6000, 8000];
