import { useEffect, useRef, useState } from "react";

import { ApiError, apiFetch } from "../shared/api.js";
import { useAuth } from "../shared/auth/AuthContext.jsx";
import { formatTime } from "../shared/orderStatus.js";
import { CONFIRM_DELAYS_MS, billState, isPaid } from "../shared/payments/paymentState.js";
import { openCheckout } from "../shared/payments/razorpayCheckout.js";

// The messages for the ways starting a payment can be refused (the codes come from the backend).
function startErrorMessage(e) {
  const code = e instanceof ApiError ? e.detail?.code : null;
  if (code === "PAYMENTS_NOT_CONFIGURED") return "Online payment is not available right now. Please ask the staff.";
  if (code === "PAYMENT_PROVIDER_ERROR") return "The payment service did not answer. Please try again.";
  return e.message;
}

/**
 * The bill, the Pay button and the receipt.
 *
 * Trust rule: this screen never decides that an order is paid. After the popup says "done" it
 * only waits and re-reads the server, which changes only when Razorpay's webhook arrives.
 */
export default function BillPanel({ order, payment, onRefresh }) {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [gaveUp, setGaveUp] = useState(false);
  const timers = useRef([]);

  const paid = isPaid(payment);
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []); // leaving the screen stops the re-checks

  // Paid: stop waiting.
  useEffect(() => {
    if (paid) {
      clearTimers();
      setConfirming(false);
      setGaveUp(false);
    }
  }, [paid]);

  // After the popup reports success: re-read the server a few times, then stop and say so.
  function waitForServer() {
    clearTimers();
    setConfirming(true);
    setGaveUp(false);
    let at = 0;
    CONFIRM_DELAYS_MS.forEach((delay) => {
      at += delay;
      timers.current.push(setTimeout(onRefresh, at));
    });
    timers.current.push(setTimeout(() => setGaveUp(true), at + 500));
  }

  async function pay() {
    setError("");
    setBusy(true);
    try {
      const start = await apiFetch(`/orders/${order.id}/pay`, { method: "POST" });
      await openCheckout(start, {
        name: user?.full_name,
        email: user?.email,
        onSubmitted: waitForServer,
        onFailed: (message) => {
          setError(message);
          onRefresh();
        },
        onDismiss: () => setBusy(false),
      });
    } catch (e) {
      setError(startErrorMessage(e));
      // The order may have been paid or changed meanwhile (409): show the truth.
      if (e instanceof ApiError && e.status === 409) onRefresh();
      setBusy(false);
    }
  }

  const state = billState(order, payment);

  if (state === "none" || state === "not_yet") return null;

  if (state === "refund") {
    return (
      <section className="bill">
        <h2>Payment</h2>
        <p>
          {payment.status === "REFUNDED"
            ? `Your payment of ₹${payment.amount} has been refunded.`
            : `Your payment of ₹${payment.amount} will be refunded. This order is no longer active.`}
        </p>
      </section>
    );
  }

  if (state === "paid") {
    return (
      <section className="bill bill--paid">
        <h2>Receipt</h2>
        <p className="bill__ok">Payment received. Thank you!</p>
        <div className="bill__row"><span>Order</span><span>#{order.id} · Table {order.table_number}</span></div>
        <div className="bill__row"><span>Amount paid</span><strong>₹{payment.amount}</strong></div>
        <div className="bill__row"><span>Paid on</span><span>{formatTime(payment.updated_at)}</span></div>
        {payment.reference && <div className="bill__row"><span>Reference</span><span>{payment.reference}</span></div>}
        <button type="button" className="btn btn--ghost btn--small" onClick={() => window.print()}>
          Print receipt
        </button>
      </section>
    );
  }

  // payable or failed
  return (
    <section className="bill">
      <h2>Your bill</h2>
      <div className="bill__row"><span>Total to pay</span><strong>₹{order.total}</strong></div>
      {state === "failed" && <p className="signin__error">Your last payment did not go through. You can try again.</p>}
      {confirming ? (
        <p className="bill__notice" role="status">
          {gaveUp
            ? "We have not heard back from the bank yet. This screen updates by itself as soon as we do. Please do not pay twice."
            : "Confirming your payment… this takes a few seconds."}
          {gaveUp && (
            <>
              {" "}
              <button type="button" className="btn btn--ghost btn--small" onClick={waitForServer}>Check again</button>
            </>
          )}
        </p>
      ) : (
        <button type="button" className="btn btn--primary" onClick={pay} disabled={busy}>
          {busy ? "Opening payment…" : `Pay ₹${order.total}`}
        </button>
      )}
      {error && <p className="signin__error" role="alert">{error}</p>}
      <p className="bill__notice">Test mode: no real money is charged.</p>
    </section>
  );
}
