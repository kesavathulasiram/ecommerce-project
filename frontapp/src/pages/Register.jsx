import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Brand from "../components/Brand";
import OtpVerifier from "../components/OtpVerifier";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { getErrorMessage } from "../services/api";
import { registerWithMobile, signInWithGoogle } from "../services/auth";
import { normalizeMobile } from "../utils/india";
import { notify } from "../utils/notify";
import { CircleCheck, ShieldCheck, User as UserIcon, UserPlus } from "lucide-react";

import "../styles/pages.css";

/** Create an account with Google or with a mobile number verified by OTP. No password is asked for. */
const Register = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const onGoogle = async (credential) => {
    setError("");
    try {
      await signInWithGoogle({ credential });
      notify("Account ready. Welcome to SKP SHOPPING!", "success");
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Google sign-in failed. Please try again."));
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const number = normalizeMobile(mobile);
    if (!number) {
      setError("Enter a valid 10-digit Indian mobile number, for example 98765 43210.");
      return;
    }
    if (!otpToken) {
      setError("Verify your mobile number with the OTP first.");
      return;
    }

    setSubmitting(true);
    try {
      await registerWithMobile({ name, phone: number, otpToken });
      notify("Account created. Welcome to SKP SHOPPING!", "success");
      navigate("/");
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ec-auth">

      <div className="ec-auth-shell">

        {/* Brand panel */}
        <aside className="ec-auth-side">

          <div className="ec-auth-brand">
            <Brand tone="light" size={44} />
          </div>

          <div>
            <h2>Join SKP SHOPPING today.</h2>
            <p>Create your account in one step. Google or your mobile number is all you need.</p>
          </div>

          <ul className="ec-auth-perks">
            <li><CircleCheck size={18} strokeWidth={2} aria-hidden="true" /> Quick and easy sign up</li>
            <li><CircleCheck size={18} strokeWidth={2} aria-hidden="true" /> Add products to your cart and check out</li>
            <li><CircleCheck size={18} strokeWidth={2} aria-hidden="true" /> View and manage all your orders</li>
          </ul>

        </aside>

        {/* Form panel */}
        <section className="ec-auth-panel">

          <div className="ec-auth-icon"><UserPlus size={24} strokeWidth={2} aria-hidden="true" /></div>

          <h1>Create account</h1>
          <p className="ec-auth-sub">Sign up in one click with Google, or verify your mobile number.</p>

          <div className="ec-google-hero">
            <GoogleSignInButton text="signup_with" prominent onCredential={onGoogle} />
          </div>

          <div className="ec-or"><span>or with mobile</span></div>

          <form onSubmit={submit} noValidate>

            <div className="ec-field">
              <label className="ec-label" htmlFor="reg-name">Full name</label>
              <div className="ec-input-wrap">
                <span className="ec-input-icon"><UserIcon size={18} strokeWidth={2} aria-hidden="true" /></span>
                <input
                  id="reg-name"
                  type="text"
                  className="ec-input"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </div>
            </div>

            <OtpVerifier
              phone={mobile}
              onPhoneChange={setMobile}
              onVerified={({ token }) => setOtpToken(token)}
              required
            />

            {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}

            <button
              type="submit"
              className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block ec-auth-submit"
              disabled={submitting || !otpToken}
            >
              {submitting ? "Creating account..." : "Create account"}
            </button>

            {!otpToken && (
              <p className="ec-note ec-auth-trust">Your account is created once the mobile number is verified.</p>
            )}

          </form>

          <p className="ec-auth-switch">
            Already have an account? <Link to="/login" className="ec-link">Login</Link>
          </p>

          <p className="ec-note ec-auth-trust">
            <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
            One verification is enough. You never need a password.
          </p>

        </section>

      </div>

    </div>
  );
};

export default Register;
