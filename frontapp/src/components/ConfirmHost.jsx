import { useEffect, useId, useRef, useState } from "react";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import { CONFIRM_EVENT } from "../utils/confirm";

/** Renders the confirmations requested through confirmAction(). Mount once, near the app root. */
const ConfirmHost = () => {
  const [request, setRequest] = useState(null);
  const pending = useRef(null);
  const titleId = useId();

  const settle = (result) => {
    pending.current?.resolve(result);
    pending.current = null;
    setRequest(null);
  };

  useEffect(() => {
    const onRequest = (event) => {
      // A new question replaces an open one; the old one counts as declined
      pending.current?.resolve(false);
      pending.current = event.detail;
      setRequest(event.detail);
    };

    window.addEventListener(CONFIRM_EVENT, onRequest);
    return () => window.removeEventListener(CONFIRM_EVENT, onRequest);
  }, []);

  useEffect(() => {
    if (!request) return undefined;

    const onKey = (event) => {
      if (event.key === "Escape") {
        pending.current?.resolve(false);
        pending.current = null;
        setRequest(null);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request]);

  if (!request) return null;

  return (
    <div className="skp-confirm-backdrop" onClick={() => settle(false)}>
      <div
        className="skp-confirm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <span className="skp-confirm-icon" aria-hidden="true">
          <WarningAmberRoundedIcon />
        </span>
        <h2 id={titleId} className="skp-confirm-title">{request.title}</h2>
        {request.description && <p>{request.description}</p>}
        <div className="skp-confirm-actions">
          <button type="button" className="ec-btn ec-btn-ghost" autoFocus onClick={() => settle(false)}>
            {request.cancelLabel}
          </button>
          <button type="button" className="ec-btn ec-btn-danger" onClick={() => settle(true)}>
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmHost;
