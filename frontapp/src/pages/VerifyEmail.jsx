import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import Brand from "../components/Brand";

import "../styles/pages.css";

const VerifyEmail = () => {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [state, setState] = useState({ status: token ? "working" : "error", message: token ? "" : "This verification link is incomplete." });

  useEffect(() => {
    if (!token) return undefined;

    let cancelled = false;

    API.post("/auth/verify-email", { token })
      .then((response) => {
        if (!cancelled) setState({ status: "ok", message: response.data.message });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: "error", message: getErrorMessage(error, "This link is invalid or has expired.") });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="ec-auth">
      <div className="ec-auth-shell">
        <section className="ec-auth-panel" style={{ gridColumn: "1 / -1", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}><Brand tone="dark" size={44} /></div>
          <h1>Email verification</h1>

          {state.status === "working" && <p className="ec-auth-sub">Verifying your email...</p>}
          {state.status === "ok" && <div className="ec-alert ec-alert-success">{state.message}</div>}
          {state.status === "error" && (
            <div className="ec-alert ec-alert-danger">
              {state.message} You can request a new link from the login page.
            </div>
          )}

          <Link to="/login" className="ec-btn ec-btn-primary ec-btn-lg">Go to login</Link>
        </section>
      </div>
    </div>
  );
};

export default VerifyEmail;
