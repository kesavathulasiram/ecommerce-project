/**
 * In-app notifications that replace the browser's alert() boxes.
 * notify() can be called from components, hooks and plain service code, because it only
 * dispatches a window event. <ToastHost /> (mounted once in App.jsx) renders the stack.
 */

export const TOAST_EVENT = "skp:toast";

const ERROR_PATTERN =
  /fail|error|cannot|can't|could not|unable|invalid|please|must|only|expired|wrong|denied|required|already|sorry|not allowed|not found|no longer|too (many|large|big|long)|unauthori[sz]ed|forbidden|try again|not available|does not|do not|not (valid|allowed|possible|in stock)/i;

/** Picks the tone from the wording. Messages that describe a problem get the error style. */
export const toneFor = (message = "") => (ERROR_PATTERN.test(String(message)) ? "error" : "success");

/** Fired after any change to the cart (add, quantity, remove, order placed). The navbar listens and recounts. */
export const CART_CHANGED_EVENT = "skp:cart-changed";

export const notifyCartChanged = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(CART_CHANGED_EVENT));
};

let counter = 0;

/** Shows a short message. tone is "success" or "error"; when omitted it is worked out from the text. */
export const notify = (message, tone) => {
  const text = String(message ?? "").trim();

  if (!text || typeof window === "undefined") return;

  counter += 1;
  window.dispatchEvent(
    new CustomEvent(TOAST_EVENT, {
      detail: {
        id: `${Date.now()}-${counter}`,
        message: text,
        tone: tone || toneFor(text)
      }
    })
  );
};

export default notify;
