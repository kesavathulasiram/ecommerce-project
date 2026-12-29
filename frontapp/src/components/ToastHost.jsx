import { useCallback, useEffect, useState } from "react";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { TOAST_EVENT } from "../utils/notify";

const LIFETIME_MS = 3800;
const MAX_VISIBLE = 4;

/** Renders the notifications sent through notify(). Mount once, near the app root. */
const ToastHost = () => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);

  useEffect(() => {
    const onToast = (event) => {
      const toast = event.detail;
      setToasts((list) => [...list.slice(-(MAX_VISIBLE - 1)), toast]);
      window.setTimeout(() => dismiss(toast.id), LIFETIME_MS);
    };

    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, [dismiss]);

  if (toasts.length === 0) return null;

  return (
    <div className="skp-toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`skp-toast is-${toast.tone}`}>
          <span className="skp-toast-icon" aria-hidden="true">
            {toast.tone === "error" ? (
              <ErrorOutlineRoundedIcon fontSize="small" />
            ) : (
              <CheckRoundedIcon fontSize="small" />
            )}
          </span>
          <span className="skp-toast-body">{toast.message}</span>
          <button
            type="button"
            className="skp-toast-close"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <CloseRoundedIcon fontSize="small" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ToastHost;
