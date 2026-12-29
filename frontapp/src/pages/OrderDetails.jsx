import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import useUser from "../hooks/useUser";
import { formatDateTime, inr } from "../utils/format";
import { payForOrder } from "../utils/razorpay";

import "../styles/pages.css";
import { confirmAction } from "../utils/confirm";

// The order lifecycle enforced by the server: PLACED -> SHIPPED -> DELIVERED (or CANCELLED before shipping)
const STEPS = ["PLACED", "SHIPPED", "DELIVERED"];

const label = (value) => String(value || "").replace(/_/g, " ");

const REFUND_TEXT = {
  PENDING: "Refund started. It can take 5-7 working days to reach your account.",
  PROCESSED: "Refund completed.",
  FAILED: "The automatic refund failed. Our team will contact you.",
  MANUAL_REQUIRED: "Our team will pay your refund manually and update this page.",
};

const OrderDetails = () => {
  const { orderId } = useParams();
  const user = useUser();
  const location = useLocation();
  const isAdmin = user?.role === "ADMIN";

  const { data: order, error: loadError, reload } = useApi(`/orders/detail/${orderId}`);
  const { data: returns, reload: reloadReturns } = useApi("/returns/my", { initial: [], enabled: !isAdmin });

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(() => {
    const state = location.state;
    if (state?.paid === true) return { type: "success", text: "Payment received. Your order is confirmed. A confirmation email is on its way." };
    if (state?.paid === false) return { type: "danger", text: state.message || "The payment was not completed." };
    if (state?.placed) return { type: "success", text: "Order placed successfully! A confirmation email is on its way." };
    return null;
  });
  const [form, setForm] = useState({ open: false, type: "RETURN", reason: "", details: "" });

  const error = loadError ? getErrorMessage(loadError, "Order not found") : "";
  const backTo = isAdmin ? "/admin/orders" : "/orders";

  if (error) {
    return (
      <div className="ec-page">
        <div className="ec-container">
          <div className="ec-empty">
            <span className="ec-empty-icon">📦</span>
            <h3>{error}</h3>
            <Link to={backTo} className="ec-btn ec-btn-primary">Back to orders</Link>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="ec-page">
        <div className="ec-container">
          <div className="ec-skel" style={{ height: 320 }} />
        </div>
      </div>
    );
  }

  const items = order.items || [];
  const history = order.history || [];
  const cancelled = order.status === "CANCELLED";
  const pendingPayment = order.status === "PENDING_PAYMENT";

  const reachedAt = (status) => history.find((event) => event.status === status)?.at;
  const currentIndex = STEPS.indexOf(order.status);

  const myReturn = returns.find((r) => r.orderId === order.orderId && r.status !== "REJECTED")
    || returns.find((r) => r.orderId === order.orderId);
  const canRequestReturn = !isAdmin && order.status === "DELIVERED" && order.returnEligibleUntil
    && new Date(order.returnEligibleUntil) > new Date() && (!myReturn || myReturn.status === "REJECTED");

  const act = async (work, success) => {
    setBusy(true);
    setMessage(null);

    try {
      await work();
      if (success) setMessage({ type: "success", text: success });
    } catch (err) {
      setMessage({ type: "danger", text: getErrorMessage(err, "That did not work. Please try again.") });
    } finally {
      setBusy(false);
      reload();
      reloadReturns();
    }
  };

  const cancel = async () => {
    if (!(await confirmAction("Cancel this order?", { description: "You can place a new order at any time.", confirmLabel: "Cancel order", cancelLabel: "Keep order" }))) return;
    act(() => API.put(`/orders/cancel/${order.orderId}`), "Order cancelled.");
  };

  const payNow = async () => {
    setBusy(true);
    setMessage(null);
    const result = await payForOrder(order.orderId);
    setMessage(result.paid
      ? { type: "success", text: "Payment received. Your order is confirmed." }
      : { type: "danger", text: result.message || "The payment was not completed." });
    setBusy(false);
    reload();
  };

  const submitReturn = (event) => {
    event.preventDefault();
    act(async () => {
      await API.post("/returns", { orderId: order.orderId, type: form.type, reason: form.reason, details: form.details });
      setForm({ open: false, type: "RETURN", reason: "", details: "" });
    }, "Your request was sent. We will email you when it is reviewed.");
  };

  return (
    <div className="ec-page">
      <div className="ec-container">

        <div className="ec-page-head">
          <div>
            <h1>Order #{order.orderId}</h1>
            <p>Placed on {formatDateTime(order.createdAt)}</p>
          </div>

          <span className={`ec-badge ec-badge-${(order.status || "").toLowerCase()}`}>
            {label(order.status)}
          </span>
        </div>

        {message && <div className={`ec-alert ec-alert-${message.type}`} role="status">{message.text}</div>}

        {pendingPayment && !isAdmin && (
          <div className="ec-alert ec-alert-info">
            This order is waiting for your online payment. Items are held for 30 minutes.
            <div style={{ marginTop: 10, display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="button" className="ec-btn ec-btn-accent" disabled={busy} onClick={payNow}>Pay ₹{inr(order.totalAmount)} now</button>
              <button type="button" className="ec-btn ec-btn-soft-danger" disabled={busy} onClick={cancel}>Cancel order</button>
            </div>
          </div>
        )}

        <section className="ec-card ec-panel" aria-label="Order tracking">
          <h3 className="ec-subhead">Tracking</h3>

          {cancelled ? (
            <ol className="ec-timeline">
              <li className="done"><b /> <div><strong>PLACED</strong><small>{formatDateTime(reachedAt("PLACED") || reachedAt("PENDING_PAYMENT") || order.createdAt)}</small></div></li>
              <li className="cancelled"><b /> <div><strong>CANCELLED</strong><small>{formatDateTime(reachedAt("CANCELLED"))}</small></div></li>
            </ol>
          ) : (
            <ol className="ec-timeline">
              {STEPS.map((step, index) => {
                const done = !pendingPayment && index <= currentIndex;
                const when = reachedAt(step) || (step === "PLACED" && !pendingPayment ? order.createdAt : null);

                return (
                  <li key={step} className={done ? "done" : ""}>
                    <b />
                    <div>
                      <strong>{step}</strong>
                      <small>{done ? formatDateTime(when) : "Pending"}</small>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <section className="ec-card ec-panel" aria-label="Items">
          <h3 className="ec-subhead">Items</h3>

          {items.map((item, index) => (
            <div className="ec-order-item" key={index}>
              <div className="ec-thumb">
                <img src={item.image} alt={item.productName} loading="lazy" />
              </div>

              <div>
                <h4>{item.productName}</h4>
                <p>Price : ₹{inr(item.price)}</p>
                <p>Quantity : {item.quantity}</p>
              </div>

              <span className="price">₹{inr(item.price * item.quantity)}</span>
            </div>
          ))}

          <div className="ec-order-foot" style={{ flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
            {order.subtotal != null && <span>Subtotal : ₹{inr(order.subtotal)}</span>}
            {order.discountAmount > 0 && <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""} : - ₹{inr(order.discountAmount)}</span>}
            {order.shippingAmount > 0 && <span>Delivery : ₹{inr(order.shippingAmount)}</span>}
            <span className="total">Order Total : ₹{inr(order.totalAmount)}</span>
          </div>
        </section>

        <section className="ec-card ec-panel" aria-label="Payment">
          <h3 className="ec-subhead">Payment</h3>
          <div className="ec-detail-grid">
            <div><small>Method</small><strong>{order.paymentMethod === "ONLINE" ? "Online (Razorpay)" : "Cash on Delivery"}</strong></div>
            <div><small>Status</small><strong>{label(order.paymentStatus) || "-"}</strong></div>
            {order.refundStatus && (
              <div className="wide">
                <small>Refund{order.refundAmount ? ` of ₹${inr(order.refundAmount)}` : ""}</small>
                <strong>{label(order.refundStatus)}</strong>
                <small>{REFUND_TEXT[order.refundStatus]}</small>
              </div>
            )}
          </div>
        </section>

        <section className="ec-card ec-panel" aria-label="Delivery details">
          <h3 className="ec-subhead">Delivery details</h3>

          <div className="ec-detail-grid">
            <div><small>Name</small><strong>{order.customerName || "-"}</strong></div>
            <div><small>Phone</small><strong>{order.phone || "-"}</strong></div>
            <div className="wide"><small>Address</small><strong>{order.address || "-"}</strong></div>
          </div>
        </section>

        {myReturn && (
          <section className="ec-card ec-panel" aria-label="Return request">
            <h3 className="ec-subhead">{myReturn.type === "REPLACEMENT" ? "Replacement" : "Return"} request</h3>
            <div className="ec-detail-grid">
              <div><small>Status</small><strong>{label(myReturn.status)}</strong></div>
              <div><small>Reason</small><strong>{myReturn.reason}</strong></div>
              {myReturn.adminNote && <div className="wide"><small>Note from our team</small><strong>{myReturn.adminNote}</strong></div>}
            </div>
          </section>
        )}

        {canRequestReturn && (
          <section className="ec-card ec-panel" aria-label="Request a return">
            {!form.open ? (
              <button type="button" className="ec-btn ec-btn-ghost" onClick={() => setForm({ ...form, open: true })}>
                Return or replace this order
              </button>
            ) : (
              <form onSubmit={submitReturn}>
                <h3 className="ec-subhead">Return or replacement</h3>
                <p className="ec-note">You can request this until {formatDateTime(order.returnEligibleUntil)}.</p>

                <div className="ec-field">
                  <label className="ec-label" htmlFor="ret-type">What would you like?</label>
                  <select id="ret-type" className="ec-select" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="RETURN">Return and get a refund</option>
                    <option value="REPLACEMENT">Replace the item</option>
                  </select>
                </div>
                <div className="ec-field">
                  <label className="ec-label" htmlFor="ret-reason">Reason</label>
                  <input id="ret-reason" className="ec-input" value={form.reason} maxLength={120} required
                    onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="For example: damaged, wrong item, not as described" />
                </div>
                <div className="ec-field">
                  <label className="ec-label" htmlFor="ret-details">More details (optional)</label>
                  <textarea id="ret-details" className="ec-textarea" rows={3} maxLength={1000} value={form.details}
                    onChange={(e) => setForm({ ...form, details: e.target.value })} />
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <button type="submit" className="ec-btn ec-btn-primary" disabled={busy}>Send request</button>
                  <button type="button" className="ec-btn ec-btn-ghost" onClick={() => setForm({ ...form, open: false })}>Close</button>
                </div>
              </form>
            )}
          </section>
        )}

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {order.status === "PLACED" && !isAdmin && (
            <button type="button" className="ec-btn ec-btn-soft-danger" disabled={busy} onClick={cancel}>Cancel order</button>
          )}
          <Link to={backTo} className="ec-btn ec-btn-ghost">Back to orders</Link>
        </div>

      </div>
    </div>
  );
};

export default OrderDetails;
