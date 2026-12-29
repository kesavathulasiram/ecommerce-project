import { useEffect, useRef, useState } from "react";
import { googleConfigured, renderGoogleButton } from "../utils/google";

/**
 * Google's official sign-in button. onCredential receives the Google ID token; the page sends it to the server.
 * If the website has no Google client ID configured, the button is replaced by a clear note.
 */
const GoogleSignInButton = ({ onCredential, text = "continue_with", prominent = false }) => {
  const slot = useRef(null);
  const handler = useRef(onCredential);
  const configured = googleConfigured();
  const [status, setStatus] = useState(configured ? "loading" : "unconfigured");
  const [error, setError] = useState("");

  // Always call the latest callback, even though Google draws the button only once
  useEffect(() => {
    handler.current = onCredential;
  });

  useEffect(() => {
    if (!configured || !slot.current) return undefined;

    let cancelled = false;

    renderGoogleButton(slot.current, (credential) => handler.current?.(credential), { text })
      .then(() => {
        if (!cancelled) setStatus("ready");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          setStatus("error");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [configured, text]);

  return (
    <div className={`ec-google ${prominent ? "is-prominent" : ""}`.trim()}>
      <div ref={slot} className="ec-google-slot" aria-busy={status === "loading"} data-status={status} />

      {status === "loading" && <p className="ec-note ec-google-note">Loading Google Sign-In...</p>}

      {status === "unconfigured" && (
        <p className="ec-note ec-google-note">
          Google Sign-In is not set up on this website yet. Please use Mobile Number + OTP instead.
        </p>
      )}

      {status === "error" && (
        <div className="ec-alert ec-alert-danger" role="alert">{error}</div>
      )}
    </div>
  );
};

export default GoogleSignInButton;
