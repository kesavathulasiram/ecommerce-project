import { useState } from "react";
import { Link } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import OtpVerifier from "./OtpVerifier";

/** Profile card: shows the mobile number / email verification state and lets the customer verify a number by OTP. */
const PhoneSection = () => {
  const { data: me, reload } = useApi("/auth/me", { initial: null });
  const [phone, setPhone] = useState("");
  const [token, setToken] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      await API.put("/users/me/phone", { phone, otpToken: token });
      setMessage({ type: "success", text: "Mobile number saved and verified." });
      setPhone("");
      setToken("");
      reload();
    } catch (error) {
      setMessage({ type: "danger", text: getErrorMessage(error, "Could not save the number") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ec-form-card" style={{ marginTop: 20 }}>
      <h3>Verification and shortcuts</h3>

      {me && (
        <div className="ec-detail-grid" style={{ marginBottom: 14 }}>
          <div><small>Mobile</small><strong>{me.phone ? `${me.phone} (${me.phoneVerified ? "verified" : "not verified"})` : "Not added"}</strong></div>
        </div>
      )}

      {!(me?.phone && me?.phoneVerified) && (
        <OtpVerifier
          phone={phone}
          onPhoneChange={setPhone}
          onVerified={({ token: t }) => setToken(t)}
        />
      )}
      {me?.phone && me?.phoneVerified && (
        <p className="ec-note" role="status">Your mobile number is already verified.</p>
      )}

      {token && (
        <button type="button" className="ec-btn ec-btn-primary" disabled={saving} onClick={save}>
          {saving ? "Saving..." : "Save verified number"}
        </button>
      )}

      {message.text && <div className={`ec-alert ec-alert-${message.type}`} role="status">{message.text}</div>}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
        <Link to="/addresses" className="ec-btn ec-btn-ghost">My addresses</Link>
        <Link to="/notifications" className="ec-btn ec-btn-ghost">Notifications</Link>
        <Link to="/support" className="ec-btn ec-btn-ghost">Support</Link>
      </div>
    </div>
  );
};

export default PhoneSection;
