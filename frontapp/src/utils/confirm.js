/**
 * Styled confirmation dialogs that replace the browser's confirm() boxes.
 * confirmAction() resolves true when the visitor confirms and false otherwise.
 * <ConfirmHost /> (mounted once in App.jsx) renders the dialog.
 */

export const CONFIRM_EVENT = "skp:confirm";

export const confirmAction = (title, options = {}) =>
  new Promise((resolve) => {
    if (typeof window === "undefined") {
      resolve(false);
      return;
    }

    window.dispatchEvent(
      new CustomEvent(CONFIRM_EVENT, {
        detail: {
          title,
          description: options.description || "",
          confirmLabel: options.confirmLabel || "Confirm",
          cancelLabel: options.cancelLabel || "Cancel",
          resolve
        }
      })
    );
  });

export default confirmAction;
