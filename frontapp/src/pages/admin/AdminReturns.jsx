import { useState } from "react";
import { Link } from "react-router-dom";
import API, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import AdminTabs from "../../components/AdminTabs";
import { formatDateTime } from "../../utils/format";

import "../../styles/pages.css";
import { confirmAction } from "../../utils/confirm";

// Mirrors the moves the server accepts.
const NEXT = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["RECEIVED"],
  RECEIVED: { RETURN: ["REFUNDED"], REPLACEMENT: ["REPLACED"] },
  REJECTED: [],
  REFUNDED: [],
  REPLACED: [],
};

const options = (r) => (r.status === "RECEIVED" ? NEXT.RECEIVED[r.type] : NEXT[r.status] || []);

const AdminReturns = () => {
  const { data: requests, reload } = useApi("/admin/returns", { initial: [] });
  const { data: orders, reload: reloadOrders } = useApi("/orders", { initial: [] });
  const [notes, setNotes] = useState({});
  const [message, setMessage] = useState("");

  const move = async (r, status) => {
    if (status === "REFUNDED" && !(await confirmAction("Refund the full order amount?", { description: "This marks the return as refunded for the full order amount.", confirmLabel: "Refund" }))) return;

    try {
      await API.put(`/admin/returns/${r.id}`, { status, adminNote: notes[r.id] || null });
      setMessage(`Request ${status.toLowerCase()}`);
    } catch (error) {
      setMessage(getErrorMessage(error, "That change was not accepted"));
    } finally {
      reload();
      reloadOrders();
    }
  };

  const markRefundPaid = async (orderId) => {
    try {
      await API.put(`/admin/orders/${orderId}/refund`, { status: "PROCESSED" });
      setMessage("Refund marked as paid");
    } catch (error) {
      setMessage(getErrorMessage(error, "Could not update the refund"));
    } finally {
      reloadOrders();
    }
  };

  const refunds = orders.filter((o) => o.refundStatus);

  return (
    <div className="ec-page">
      <div className="ec-container">
        <AdminTabs />

        <div className="ec-page-head"><div><h1>Returns and refunds</h1><p>Review customer requests and track refunds.</p></div></div>

        {message && <div className="ec-alert ec-alert-info" role="status">{message}</div>}

        <div className="ec-table-card">
          <table className="ec-table">
            <thead><tr><th>Request</th><th>Order</th><th>Customer</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {requests.length === 0 && <tr><td colSpan={6} className="ec-table-empty">No return requests</td></tr>}
              {requests.map((r) => (
                <tr key={r.id}>
                  <td data-label="Request"><strong>{r.type}</strong><br /><small>{formatDateTime(r.createdAt)}</small></td>
                  <td data-label="Order"><Link className="ec-link" to={`/orders/${r.orderId}`}>#{r.orderId}</Link></td>
                  <td data-label="Customer">{r.customerName}</td>
                  <td data-label="Reason">{r.reason}{r.details ? <><br /><small>{r.details}</small></> : null}</td>
                  <td data-label="Status"><span className="ec-badge ec-badge-info">{r.status}</span></td>
                  <td data-label="Action">
                    {options(r).length === 0 ? <span className="ec-muted">Closed</span> : (
                      <div>
                        <input className="ec-input" placeholder="Note to customer (optional)" value={notes[r.id] || ""} maxLength={500}
                          onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} style={{ marginBottom: 6 }} />
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {options(r).map((status) => (
                            <button key={status} type="button" className={`ec-btn ec-btn-sm ${status === "REJECTED" ? "ec-btn-soft-danger" : "ec-btn-primary"}`} onClick={() => move(r, status)}>
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="ec-subhead" style={{ marginTop: 28 }}>Refunds</h3>
        <div className="ec-table-card">
          <table className="ec-table">
            <thead><tr><th>Order</th><th>Payment</th><th>Amount</th><th>Refund status</th><th /></tr></thead>
            <tbody>
              {refunds.length === 0 && <tr><td colSpan={5} className="ec-table-empty">No refunds yet</td></tr>}
              {refunds.map((o) => (
                <tr key={o.id}>
                  <td data-label="Order"><Link className="ec-link" to={`/orders/${o.id}`}>#{o.id}</Link></td>
                  <td data-label="Payment">{o.paymentMethod || "COD"}</td>
                  <td data-label="Amount">₹{o.refundAmount}</td>
                  <td data-label="Refund status"><span className="ec-badge ec-badge-warning">{String(o.refundStatus).replace("_", " ")}</span></td>
                  <td>
                    {o.refundStatus === "MANUAL_REQUIRED" && (
                      <button type="button" className="ec-btn ec-btn-sm ec-btn-success" onClick={() => markRefundPaid(o.id)}>Mark as paid</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminReturns;
