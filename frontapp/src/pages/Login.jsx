import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Brand from "../components/Brand";
import OtpVerifier from "../components/OtpVerifier";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { getErrorMessage } from "../services/api";
import { loginWithPhoneOtp, signInWithGoogle } from "../services/auth";
import { normalizeMobile } from "../utils/india";
import { CircleCheck, LogIn, ShieldCheck } from "lucide-react";

import "../styles/pages.css";

/** Sign in with Google or with a mobile number and a one-time code. No password is used anywhere. */
const Login = () => {
  const navigate = useNavigate();

  const [mobile, setMobile] = useState("");
  const [otpToken, setOtpToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const finish = (user) => navigate(user.role === "ADMIN" ? "/dashboard" : "/");

  const run = async (action, fallback) => {
    setError("");
    setSubmitting(true);
    try {
      finish(await action());
    } catch (err) {
      setError(getErrorMessage(err, fallback));
    } finally {
      setSubmitting(false);
    }
  };

  const onGoogle = (credential) => {
    run(() => signInWithGoogle({ credential }), "Google sign-in failed. Please try again.");
  };

  const signInWithOtp = () => {
    const number = normalizeMobile(mobile);
    if (!number) {
      setError("Enter a valid 10-digit Indian mobile number, for example 98765 43210.");
      return;
    }
    if (!otpToken) {
      setError("Verify the OTP first.");
      return;
    }
    run(() => loginWithPhoneOtp(number, otpToken), "Sign-in failed. Please try again.");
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
            <h2>Welcome back to SKP SHOPPING.</h2>
            <p>Sign in to continue shopping, manage your cart and follow your orders.</p>
          </div>

          <ul className="ec-auth-perks">
            <li><CircleCheck size={18} strokeWidth={2} aria-hidden="true" /> Track your orders in one place</li>
            <li><CircleCheck size={18} strokeWidth={2} aria-hidden="true" /> Fast and secure checkout</li>
            <li><CircleCheck size={18} strokeWidth={2} aria-hidden="true" /> Your cart is always saved</li>
          </ul>

        </aside>

        {/* Form panel */}
        <section className="ec-auth-panel">

          <div className="ec-auth-icon"><LogIn size={24} strokeWidth={2} aria-hidden="true" /></div>

          <h1>Login</h1>
          <p className="ec-auth-sub">Continue with Google, or sign in with your mobile number.</p>

          <div className="ec-google-hero">
            <GoogleSignInButton text="continue_with" prominent onCredential={onGoogle} />
          </div>

          <div className="ec-or"><span>or sign in with mobile</span></div>

          <OtpVerifier
            phone={mobile}
            onPhoneChange={setMobile}
            onVerified={({ token }) => setOtpToken(token)}
            required
          />

          <button
            type="button"
            className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block ec-auth-submit"
            disabled={submitting || !otpToken}
            onClick={signInWithOtp}
          >
            {submitting ? "Signing in..." : "Sign in with OTP"}
          </button>

          {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}

          <p className="ec-auth-switch">
            New here? <Link to="/register" className="ec-link">Create an account</Link>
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

export default Login;
