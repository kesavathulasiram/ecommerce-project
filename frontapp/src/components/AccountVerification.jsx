import { useCallback, useEffect, useState } from "react";
import { fetchVerificationStatus, linkGoogleAccount } from "../services/auth";
import { getErrorMessage } from "../services/api";
import GoogleSignInButton from "./GoogleSignInButton";

const maskPhone = (phone) => `${phone.slice(0, 2)}XXXXXX${phone.slice(-2)}`;

/** Shows which contact methods are verified and lets the visitor add Google to a signed-in account. */
const AccountVerification = () => {
  const [status, setStatus] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    fetchVerificationStatus()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const linkGoogle = async (credential) => {
    setError("");
    setMessage("");
    try {
      await linkGoogleAccount(credential);
      setMessage("Google account linked. Your Gmail address is now verified.");
      load();
    } catch (err) {
      setError(getErrorMessage(err, "Could not link Google. Please try again."));
    }
  };

  if (!status) return null;

  return (
    <section className="ec-profile-card ec-verify-card" aria-labelledby="verify-heading">
      <h3 id="verify-heading">Sign-in methods</h3>
      <p className="ec-note">
        One verified method is enough to sign in. Adding a second one gives you another way in.
      </p>

      <ul className="ec-verify-list">
        <li>
          <span>Mobile</span>
          <strong>{status.phone ? maskPhone(status.phone) : "Not added"}</strong>
          <em className={status.phoneVerified ? "is-ok" : ""}>{status.phone ? (status.phoneVerified ? "Verified" : "Not verified") : ""}</em>
        </li>
        <li>
          <span>Google</span>
          <strong>{status.googleLinked ? "Linked" : "Not linked"}</strong>
          <em className={status.googleLinked ? "is-ok" : ""}>{status.googleLinked ? "Verified" : ""}</em>
        </li>
      </ul>

      {!status.googleLinked && <GoogleSignInButton text="signin_with" onCredential={linkGoogle} />}

      {message && <div className="ec-alert ec-alert-success">{message}</div>}
      {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}
    </section>
  );
};

export default AccountVerification;
