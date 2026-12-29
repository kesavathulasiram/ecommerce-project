import { useState } from "react";
import API, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import AdminTabs from "../../components/AdminTabs";
import { formatDateTime } from "../../utils/format";

import "../../styles/pages.css";

const AdminSupport = () => {
  const { data: tickets, reload } = useApi("/admin/support", { initial: [] });
  const [reply, setReply] = useState({});
  const [message, setMessage] = useState("");

  const send = async (id) => {
    try {
      await API.post(`/admin/support/${id}/reply`, { message: reply[id] });
      setReply({ ...reply, [id]: "" });
      setMessage("Reply sent by email");
    } catch (error) {
      setMessage(getErrorMessage(error, "Could not send the reply"));
    } finally {
      reload();
    }
  };

  const setStatus = async (id, status) => {
    try {
      await API.put(`/admin/support/${id}/status`, { status });
    } catch (error) {
      setMessage(getErrorMessage(error, "Could not change the status"));
    } finally {
      reload();
    }
  };

  return (
    <div className="ec-page">
      <div className="ec-container">
        <AdminTabs />

        <div className="ec-page-head"><div><h1>Customer support</h1><p>Messages from the Contact Us form and customer tickets.</p></div></div>

        {message && <div className="ec-alert ec-alert-info" role="status">{message}</div>}
        {tickets.length === 0 && <div className="ec-empty"><span className="ec-empty-icon">💬</span><h3>No messages</h3></div>}

        {tickets.map((t) => (
          <div className="ec-card ec-card-pad ec-ticket" key={t.id}>
            <div className="ec-ticket-head">
              <strong>{t.subject}</strong>
              <select className="ec-select" style={{ maxWidth: 170 }} value={t.status} onChange={(e) => setStatus(t.id, e.target.value)}>
                <option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option>
              </select>
            </div>
            <small>{t.name} · {t.email} · {formatDateTime(t.createdAt)}{t.userId ? " · customer account" : " · visitor"}</small>
            <p>{t.message}</p>

            {(t.replies || []).map((r, i) => (
              <div key={i} className={`ec-reply ${r.by === "SUPPORT" ? "support" : ""}`}>
                <b>{r.by === "SUPPORT" ? "Support" : "Customer"}</b><p>{r.message}</p><small>{formatDateTime(r.at)}</small>
              </div>
            ))}

            <div className="ec-otp-row" style={{ marginTop: 10 }}>
              <input className="ec-input" placeholder="Write a reply (sent to the customer by email)" value={reply[t.id] || ""} maxLength={2000}
                onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })} />
              <button type="button" className="ec-btn ec-btn-primary" disabled={!(reply[t.id] || "").trim()} onClick={() => send(t.id)}>Reply</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminSupport;
