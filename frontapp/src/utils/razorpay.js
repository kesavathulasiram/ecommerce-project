import API, { getErrorMessage } from "../services/api";

const CHECKOUT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

let scriptPromise = null;

const loadCheckout = () => {
  if (window.Razorpay) return Promise.resolve();

  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = CHECKOUT_SRC;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("Could not load the payment window. Check your internet connection."));
      };
      document.body.appendChild(script);
    });
  }

  return scriptPromise;
};

/**
 * Pays an order that is waiting for online payment.
 * 1. the server creates the Razorpay order (the amount comes from our database)
 * 2. Razorpay Checkout opens in the browser (UPI, cards, net banking ...)
 * 3. the result is sent to the server, which verifies the signature before the order counts as paid
 *
 * Resolves with { paid: true } or { paid: false, message } (closed window / failed payment).
 * Only the PUBLIC key id is ever used here; the secret stays on the server.
 */
export const payForOrder = async (orderId) => {
  let details;

  try {
    details = (await API.post("/payments/razorpay/order", { orderId })).data;
    await loadCheckout();
  } catch (error) {
    return { paid: false, message: getErrorMessage(error, error?.message || "Could not start the payment") };
  }

  return new Promise((resolve) => {
    const checkout = new window.Razorpay({
      key: details.keyId,
      amount: details.amount,
      currency: details.currency,
      name: "SKP SHOPPING",
      description: `Order #${orderId}`,
      order_id: details.razorpayOrderId,
      prefill: { name: details.name, email: details.email, contact: details.phone },
      theme: { color: "#0B1F3A" },
      modal: {
        ondismiss: () => resolve({ paid: false, message: "Payment was not completed. You can pay again from your orders page." }),
      },
      handler: async (response) => {
        try {
          await API.post("/payments/razorpay/verify", {
            orderId,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          resolve({ paid: true });
        } catch (error) {
          resolve({ paid: false, message: getErrorMessage(error, "We could not verify the payment.") });
        }
      },
    });

    // A failed attempt is shown (and can be retried) inside the Razorpay window itself, so nothing to do here.
    checkout.on("payment.failed", () => {});

    checkout.open();
  });
};
