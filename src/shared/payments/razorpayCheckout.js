// Razorpay Checkout: the popup where the customer enters card / UPI details.
// Those details go straight to Razorpay. Our page never sees them.

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let loading = null;

// Load Razorpay's script once. Not bundled: it must come from Razorpay itself.
export function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loading = null; // allow a retry
        script.remove();
        reject(new Error("Could not load the payment window. Check your connection and try again."));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

/**
 * Open the popup for a payment the backend created.
 *
 * `start` is the answer of POST /orders/{id}/pay. Amount and order id come from OUR server.
 * Callbacks:
 *   onSubmitted()  - the popup says the payment went through. Only a HINT: wait for the server.
 *   onFailed(msg)  - Razorpay reported a failed attempt (the customer can try again in the popup).
 *   onDismiss()    - the customer closed the popup.
 */
export async function openCheckout(start, { name, email, onSubmitted, onFailed, onDismiss }) {
  await loadCheckout();
  const popup = new window.Razorpay({
    key: start.key_id,
    order_id: start.razorpay_order_id,
    amount: start.amount_paise,
    currency: start.currency,
    name: "Restora",
    description: `Order payment (₹${start.amount})`,
    prefill: { name, email },
    theme: { color: "#c2410c" },
    handler: () => onSubmitted(),
    modal: { ondismiss: () => onDismiss() },
  });
  popup.on("payment.failed", (response) => onFailed(response?.error?.description || "The payment failed."));
  popup.open();
}
