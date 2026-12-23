// Small rules for the admin payments screen. Pure functions, no React, so they can be tested.
// The buttons only decide what to SHOW. The server checks every rule again.

export const PAYMENT_LABELS = {
  PENDING: "Waiting for payment",
  PROCESSING: "Processing",
  SUCCESSFUL: "Paid",
  FAILED: "Failed",
  REFUND_PENDING: "Needs refund",
  REFUNDED: "Refunded",
};

export const paymentLabel = (status) => PAYMENT_LABELS[status] ?? status;

// Only a payment that is waiting for its refund can be refunded.
// Once a refund id exists the request was already sent: we now wait for Razorpay's webhook.
export const canRefund = (p) => p.status === "REFUND_PENDING" && !p.razorpay_refund_id;
export const refundRequested = (p) => p.status === "REFUND_PENDING" && Boolean(p.razorpay_refund_id);

// Money arrived (or is being returned) and nobody has looked at it yet.
export const canAcknowledge = (p) => p.acknowledged_at == null && ["SUCCESSFUL", "REFUND_PENDING", "REFUNDED"].includes(p.status);

// Money states the admin must look at: paid but unseen, or waiting for a refund.
export const needsAttention = (p) => p.status === "REFUND_PENDING" || canAcknowledge(p);
