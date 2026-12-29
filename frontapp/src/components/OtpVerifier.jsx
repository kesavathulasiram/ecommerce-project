import { useEffect, useState } from "react";
import useApi from "../hooks/useApi";
import { loadWidget, retryOtp, sendOtp, verifyOtp } from "../utils/msg91";

const RESEND_SECONDS = 30;

/**
 * Mobile number + MSG91 OTP. Calls onVerified({ phone, token }) once MSG91 confirmed the OTP in the browser.
 * The server checks the token again when the form is submitted, so this component alone proves nothing.
 */
const OtpVerifier = ({ phone, onPhoneChange, onVerified, disabled = false, required = false }) => {
  const { data: config } = useApi("/otp/config", { initial: null });

  const [step, setStep] = useState("idle"); // idle | sent | verified
  const [reqId, setReqId] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const validPhone = /^[6-9][0-9]{9}$/.test(phone);

  const handleSend = async () => {
    setError("");
    setMessage("");
    setBusy(true);

    try {
      await loadWidget(config);
      const data = await sendOtp(`91${phone}`);
      setReqId(data?.message || "");
      setStep("sent");
      setCooldown(RESEND_SECONDS);
      setMessage("OTP sent by SMS. Enter it below.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setBusy(true);

    try {
      await retryOtp(reqId);
      setCooldown(RESEND_SECONDS);
      setMessage("A new OTP was sent.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async () => {
    setError("");
    setBusy(true);

    try {
      const data = await verifyOtp(otp, reqId);
      setStep("verified");
      setMessage("Mobile number verified.");
      onVerified({ phone, token: data?.message || "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const changeNumber = (value) => {
    onPhoneChange(value.replace(/\D/g, "").slice(0, 10));
    setStep("idle");
    setOtp("");
    setMessage("");
    onVerified({ phone: "", token: "" });
  };

  if (!config) return null;

  if (!config.enabled) {
    return (
      <div className="ec-note">
        Mobile Number + OTP is not switched on for this website yet. Please continue with Google.
      </div>
    );
  }

  return (
    <div className="ec-field">
      <label className="ec-label" htmlFor="otp-phone">
        Mobile number {required || config.required ? "" : "(optional)"}
      </label>

      <div className="ec-otp-row">
        <input
          id="otp-phone"
          className="ec-input"
          type="tel"
          inputMode="numeric"
          maxLength={10}
          placeholder="10 digit mobile number"
          value={phone}
          onChange={(event) => changeNumber(event.target.value)}
          disabled={disabled || step === "verified"}
          autoComplete="tel-national"
        />

        {step === "idle" && (
          <button type="button" className="ec-btn ec-btn-ghost" disabled={!validPhone || busy} onClick={handleSend}>
            {busy ? "Sending..." : "Send OTP"}
          </button>
        )}
      </div>

      {step === "sent" && (
        <div className="ec-otp-row" style={{ marginTop: 10 }}>
          <input
            className="ec-input"
            type="text"
            inputMode="numeric"
            maxLength={8}
            placeholder="Enter OTP"
            value={otp}
            onChange={(event) => setOtp(event.target.value.replace(/\D/g, ""))}
            autoComplete="one-time-code"
          />
          <button type="button" className="ec-btn ec-btn-success" disabled={otp.length < 4 || busy} onClick={handleVerify}>
            {busy ? "Checking..." : "Verify"}
          </button>
          <button type="button" className="ec-btn ec-btn-ghost" disabled={cooldown > 0 || busy} onClick={handleResend}>
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
          </button>
        </div>
      )}

      {message && !error && <div className="ec-alert ec-alert-success" style={{ marginTop: 10 }}>{message}</div>}
      {error && <div className="ec-alert ec-alert-danger" style={{ marginTop: 10 }} role="alert">{error}</div>}
    </div>
  );
};

export default OtpVerifier;
