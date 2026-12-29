import { useState } from "react";
import API, { getErrorMessage } from "../services/api";
import useUser from "../hooks/useUser";

import "../styles/pages.css";

const Contact = () => {
  const user = useUser();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const { data } = await API.post("/contact", form);
      setDone(data.message);
    } catch (err) {
      setError(getErrorMessage(err, "Could not send your message. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="ec-page">
      <div className="ec-container ec-narrow">
        <div className="ec-page-head">
          <div>
            <h1>Contact us</h1>
            <p>Questions about an order, a payment or a product? Send us a message and we will reply by email.</p>
          </div>
        </div>

        {done ? (
          <div className="ec-alert ec-alert-success">{done}</div>
        ) : (
          <form className="ec-form-card" onSubmit={submit}>
            <div className="ec-form-grid">
              <div className="ec-field">
                <label className="ec-label" htmlFor="c-name">Your name</label>
                <input id="c-name" className="ec-input" value={form.name} onChange={set("name")} maxLength={80} required />
              </div>
              <div className="ec-field">
                <label className="ec-label" htmlFor="c-email">Email</label>
                <input id="c-email" type="email" className="ec-input" value={form.email} onChange={set("email")} maxLength={120} required />
              </div>
              <div className="ec-field full">
                <label className="ec-label" htmlFor="c-subject">Subject</label>
                <input id="c-subject" className="ec-input" value={form.subject} onChange={set("subject")} maxLength={120} required />
              </div>
              <div className="ec-field full">
                <label className="ec-label" htmlFor="c-message">Message</label>
                <textarea id="c-message" className="ec-textarea" rows={6} value={form.message} onChange={set("message")}
                  minLength={10} maxLength={2000} required />
              </div>
            </div>

            {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}

            <button type="submit" className="ec-btn ec-btn-primary ec-btn-lg ec-btn-block" disabled={submitting}>
              {submitting ? "Sending..." : "Send message"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Contact;
