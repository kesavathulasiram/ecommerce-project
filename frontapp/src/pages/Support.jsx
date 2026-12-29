import { useState } from "react";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import { formatDateTime } from "../utils/format";

import "../styles/pages.css";
import { notify } from "../utils/notify";

const Support = () => {
  const { data: tickets, loading, reload } = useApi("/support/tickets", { initial: [] });
  const [form, setForm] = useState({ subject: "", message: "" });
  const [reply, setReply] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      await API.post("/support/tickets", form);
      notify("Your message was sent to our support team.", "success");
      setForm({ subject: "", message: "" });
      reload();
    } catch (err) {
      setError(getErrorMessage(err, "Could not send your message"));
    } finally {
      setBusy(false);
    }
  };

  const sendReply = async (id) => {
    try {
      await API.post(`/support/tickets/${id}/reply`, { message: reply[id] });
      setReply({ ...reply, [id]: "" });
      reload();
    } catch (err) {
      notify(getErrorMessage(err, "Could not send your reply"), "error");
    }
  };

  return (
    <div className="ec-page">
      <div className="ec-container ec-narrow">
        <div className="ec-page-head">
          <div>
            <h1>Customer support</h1>
            <p>Ask us anything about your orders. Replies also arrive by email.</p>
          </div>
        </div>

        <form className="ec-form-card" onSubmit={create}>
          <h3>New message</h3>
          <div className="ec-field">
            <label className="ec-label" htmlFor="s-subject">Subject</label>
            <input id="s-subject" className="ec-input" value={form.subject} maxLength={120} required
              onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="ec-field">
            <label className="ec-label" htmlFor="s-message">Message</label>
            <textarea id="s-message" className="ec-textarea" rows={4} value={form.message} minLength={10} maxLength={2000} required
              onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </div>
          {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}
          <button type="submit" className="ec-btn ec-btn-primary" disabled={busy}>{busy ? "Sending..." : "Send"}</button>
        </form>

        {!loading && tickets.length === 0 && (
          <div className="ec-empty"><span className="ec-empty-icon">💬</span><h3>No messages yet</h3></div>
        )}

        {tickets.map((t) => (
          <div className="ec-card ec-card-pad ec-ticket" key={t.id}>
            <div className="ec-ticket-head">
              <strong>{t.subject}</strong>
              <span className={`ec-badge ec-badge-${t.status === "RESOLVED" ? "success" : t.status === "OPEN" ? "info" : "warning"}`}>{t.status.replace("_", " ")}</span>
            </div>
            <p>{t.message}</p>
            <small>{formatDateTime(t.createdAt)}</small>

            {(t.replies || []).map((r, i) => (
              <div key={i} className={`ec-reply ${r.by === "SUPPORT" ? "support" : ""}`}>
                <b>{r.by === "SUPPORT" ? "SKP Support" : "You"}</b>
                <p>{r.message}</p>
                <small>{formatDateTime(r.at)}</small>
              </div>
            ))}

            {t.status !== "RESOLVED" && (
              <div className="ec-otp-row" style={{ marginTop: 10 }}>
                <input className="ec-input" placeholder="Write a reply" value={reply[t.id] || ""} maxLength={2000}
                  onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })} />
                <button type="button" className="ec-btn ec-btn-ghost" disabled={!(reply[t.id] || "").trim()} onClick={() => sendReply(t.id)}>Reply</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Support;
