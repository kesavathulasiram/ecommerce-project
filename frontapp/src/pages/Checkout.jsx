import { notifyCartChanged } from "../utils/notify";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import useUser from "../hooks/useUser";
import { inr } from "../utils/format";
import { EMPTY_ADDRESS, validateAddress } from "../utils/india";
import { payForOrder } from "../utils/razorpay";
import AddressForm from "../components/AddressForm";

import LockRoundedIcon from "@mui/icons-material/LockRounded";

import "../styles/pages.css";

const addressLine = (a) =>
  [a.house, a.building, a.street, a.area, a.city, a.district, a.state].filter(Boolean).join(", ") + ` - ${a.pincode}`;

const Checkout = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useUser();

  const { data: items, reload } = useApi("/cart/my", { initial: [] });
  const { data: saved } = useApi("/addresses", { initial: [] });
  const { data: payConfig } = useApi("/payments/config", { initial: null });

  const [picked, setPicked] = useState(null); // an address id, "new", or null = use the default
  const [draft, setDraft] = useState({ ...EMPTY_ADDRESS, fullName: user?.name || "" });
  const [saveDraft, setSaveDraft] = useState(true);
  const [confirmed, setConfirmed] = useState(false);

  const [couponInput, setCouponInput] = useState((searchParams.get("coupon") || "").toUpperCase().slice(0, 20));
  const [coupon, setCoupon] = useState("");
  const [couponError, setCouponError] = useState("");
  const [quote, setQuote] = useState(null);

  const [method, setMethod] = useState("COD");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const selected = picked ?? (saved.find((a) => a.defaultAddress)?.id || saved[0]?.id || "new");
  const onlineAvailable = Boolean(payConfig?.enabled);

  // The price always comes from the server (it also applies the coupon).
  const cartSize = items.length;
  useEffect(() => {
    if (cartSize === 0) return undefined;

    let cancelled = false;

    API.post("/orders/quote", { couponCode: coupon || null })
      .then((response) => {
        if (!cancelled) setQuote(response.data);
      })
      .catch(() => {
        if (!cancelled) setQuote(null);
      });

    return () => {
      cancelled = true;
    };
  }, [coupon, cartSize]);

  const applyCoupon = async () => {
    setCouponError("");

    try {
      const { data } = await API.post("/coupons/apply", { code: couponInput.trim() });
      setQuote(data);
      setCoupon(data.couponCode);
    } catch (err) {
      setCouponError(getErrorMessage(err, "This coupon cannot be used"));
    }
  };

  const removeCoupon = () => {
    setCoupon("");
    setCouponInput("");
    setCouponError("");
  };

  const placeOrder = async (event) => {
    event.preventDefault();
    setError("");

    if (!items.length) {
      setError("Your cart is empty");
      return;
    }

    const body = { couponCode: coupon || null, paymentMethod: method };

    if (selected === "new") {
      const problem = validateAddress(draft);
      if (problem) {
        setError(problem);
        return;
      }
      body.shippingAddress = draft;
      body.saveAddress = saveDraft;
    } else {
      body.addressId = selected;
    }

    if (!confirmed) {
      setError("Please confirm that the delivery address is correct");
      return;
    }

    setLoading(true);

    try {
      const { data: order } = await API.post("/orders", body);
      notifyCartChanged();

      if (method === "ONLINE") {
        const result = await payForOrder(order.orderId);
        navigate(`/orders/${order.orderId}`, { state: { paid: result.paid, message: result.message } });
      } else {
        navigate(`/orders/${order.orderId}`, { state: { placed: true } });
      }
    } catch (err) {
      setError(getErrorMessage(err, "Order failed. Please try again."));
      reload(); // stock or prices may have changed
    } finally {
      setLoading(false);
    }
  };

  const subtotal = quote ? quote.subtotal : items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  if (user?.role === "ADMIN") {
    return (
      <div className="ec-page">
        <div className="ec-container">
          <div className="ec-empty">
            <span className="ec-empty-icon">🛡️</span>
            <h3>Admin accounts cannot place orders</h3>
            <p>Admins manage the shop. To buy something, please sign in with a customer account.</p>
            <Link to="/dashboard" className="ec-btn ec-btn-primary">Go to dashboard</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ec-page">
      <div className="ec-container">
        <div className="ec-page-head">
          <div>
            <h1>Checkout</h1>
            <p>Complete your order securely</p>
          </div>

          <div className="ec-steps" aria-label="Checkout progress">
            <span className="ec-step done"><b>1</b> Cart</span>
            <span className="ec-step-line" />
            <span className="ec-step current"><b>2</b> Details</span>
            <span className="ec-step-line" />
            <span className="ec-step"><b>3</b> Done</span>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="ec-empty">
            <span className="ec-empty-icon">🛒</span>
            <h3>Your cart is empty</h3>
            <Link to="/" className="ec-btn ec-btn-primary">Continue shopping</Link>
          </div>
        ) : (
          <div className="ec-checkout-layout">
            <form className="ec-form-card" onSubmit={placeOrder}>
              <h3>Delivery address</h3>

              {saved.map((a) => (
                <label key={a.id} className={`ec-radio-card ${selected === a.id ? "on" : ""}`}>
                  <input type="radio" name="addr" checked={selected === a.id} onChange={() => setPicked(a.id)} />
                  <span>
                    <strong>{a.fullName}{a.label ? ` · ${a.label}` : ""}</strong>
                    <small>{addressLine(a)}</small>
                    <small>Phone: {a.phone}</small>
                  </span>
                </label>
              ))}

              <label className={`ec-radio-card ${selected === "new" ? "on" : ""}`}>
                <input type="radio" name="addr" checked={selected === "new"} onChange={() => setPicked("new")} />
                <span><strong>Use a new address</strong></span>
              </label>

              {selected === "new" && (
                <div style={{ marginTop: 14 }}>
                  <AddressForm value={draft} onChange={setDraft} />
                  <label className="ec-check">
                    <input type="checkbox" checked={saveDraft} onChange={(e) => setSaveDraft(e.target.checked)} />
                    Save this address to my account
                  </label>
                </div>
              )}

              <label className="ec-check">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                I confirm that the delivery address above is correct
              </label>

              <h3 style={{ marginTop: 22 }}>Payment method</h3>

              <label className={`ec-radio-card ${method === "COD" ? "on" : ""}`}>
                <input type="radio" name="pay" checked={method === "COD"} onChange={() => setMethod("COD")} />
                <span><strong>Cash on Delivery</strong><small>Pay when your order arrives</small></span>
              </label>

              <label className={`ec-radio-card ${method === "ONLINE" ? "on" : ""} ${onlineAvailable ? "" : "off"}`}>
                <input type="radio" name="pay" disabled={!onlineAvailable} checked={method === "ONLINE"} onChange={() => setMethod("ONLINE")} />
                <span>
                  <strong>Pay online (UPI, cards, net banking)</strong>
                  <small>
                    {onlineAvailable
                      ? `Secure payment by Razorpay${payConfig?.mode === "test" ? " - TEST MODE: no real money is charged" : ""}`
                      : "Not available right now"}
                  </small>
                </span>
              </label>

              {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}

              <button type="submit" className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block" disabled={loading}>
                {loading ? "Please wait..." : method === "ONLINE" ? "Place order and pay" : "Place order"}
              </button>
            </form>

            <aside className="ec-summary ec-summary-col">
              <h3>Order Summary</h3>

              <div className="ec-sum-list">
                {items.map((item) => (
                  <div className="ec-sum-item" key={item.cartId}>
                    <div className="ec-sum-thumb">
                      <img src={item.image} alt={item.productName} loading="lazy" />
                    </div>
                    <div>
                      <strong>{item.productName}</strong>
                      <small>Qty: {item.quantity}</small>
                    </div>
                    <span className="price">₹{inr(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="ec-coupon">
                {coupon ? (
                  <div className="ec-alert ec-alert-success">
                    Coupon <b>{coupon}</b> applied{" "}
                    <button type="button" className="ec-linkbtn" onClick={removeCoupon}>Remove</button>
                  </div>
                ) : (
                  <div className="ec-otp-row">
                    <input className="ec-input" placeholder="Coupon code" value={couponInput} maxLength={20}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())} />
                    <button type="button" className="ec-btn ec-btn-ghost" disabled={!couponInput.trim()} onClick={applyCoupon}>Apply</button>
                  </div>
                )}
                {couponError && <small className="ec-error-text">{couponError}</small>}
              </div>

              <div className="ec-sum-row"><span>Subtotal</span><span>₹{inr(subtotal)}</span></div>
              {quote?.discount > 0 && (
                <div className="ec-sum-row"><span>Discount</span><span className="free">- ₹{inr(quote.discount)}</span></div>
              )}
              <div className="ec-sum-row">
                <span>Delivery</span>
                {quote?.shipping > 0 ? <span>₹{inr(quote.shipping)}</span> : <span className="free">FREE</span>}
              </div>

              <div className="ec-sum-total">
                <span>Total</span>
                <span className="amount">₹{inr(quote ? quote.total : subtotal)}</span>
              </div>

              <div className="ec-secure">
                <LockRoundedIcon fontSize="inherit" />
                Prices are calculated securely on our server
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

export default Checkout;
