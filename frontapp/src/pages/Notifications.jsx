import { Link } from "react-router-dom";
import API from "../services/api";
import useApi from "../hooks/useApi";
import { formatDateTime } from "../utils/format";

import "../styles/pages.css";

const Notifications = () => {
  const { data: items, loading, reload } = useApi("/notifications", { initial: [] });

  const readAll = async () => {
    await API.put("/notifications/read-all");
    reload();
  };

  const open = async (item) => {
    if (!item.read) {
      try {
        await API.put(`/notifications/${item.id}/read`);
      } catch {
        // not important enough to interrupt the click
      }
      reload();
    }
  };

  return (
    <div className="ec-page">
      <div className="ec-container ec-narrow">
        <div className="ec-page-head">
          <div>
            <h1>Notifications</h1>
            <p>Updates about your orders, payments, returns and support messages.</p>
          </div>
          {items.some((n) => !n.read) && (
            <button type="button" className="ec-btn ec-btn-ghost" onClick={readAll}>Mark all as read</button>
          )}
        </div>

        {!loading && items.length === 0 && (
          <div className="ec-empty"><span className="ec-empty-icon">🔔</span><h3>No notifications yet</h3></div>
        )}

        {items.map((n) => (
          <Link key={n.id} to={n.link || "/orders"} onClick={() => open(n)} className={`ec-card ec-card-pad ec-notice ${n.read ? "" : "unread"}`}>
            <strong>{n.title}</strong>
            <p>{n.message}</p>
            <small>{formatDateTime(n.createdAt)}</small>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Notifications;
