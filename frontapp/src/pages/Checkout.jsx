 
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
 
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import EmailRoundedIcon from "@mui/icons-material/EmailRounded";
import PhoneRoundedIcon from "@mui/icons-material/PhoneRounded";
 
import "../styles/pages.css";
 
const inr = (n) => Number(n || 0).toLocaleString("en-IN");
 
const Checkout = () => {
 
  const navigate = useNavigate();
 
  const [items, setItems] = useState([]);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
 
  const user = JSON.parse(localStorage.getItem("user") || "null");
 
  useEffect(() => {
 
    if (!user) {
      navigate("/login");
      return;
    }
 
    getCart();
 
  }, []);
 
  const getCart = async () => {
 
    try {
 
      const response = await API.get(`/cart/${user.id}`);
 
      setItems(response.data);
 
    } catch (error) {
 
      console.log(error);
      alert("Unable to load cart items");
 
    }
  };
 
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
 
  const placeOrder = async (e) => {
 
    e.preventDefault();
 
    if (!user) {
      alert("Please login first");
      navigate("/login");
      return;
    }
 
    if (!items.length) {
      alert("Your cart is empty");
      return;
    }
 
    if (!/^[0-9]{10}$/.test(phone)) {
      alert("Enter a valid 10 digit phone number");
      return;
    }
 
    if (!address.trim()) {
      alert("Please enter delivery address");
      return;
    }
 
    try {
 
      setLoading(true);
 
      const orderData = {
        userId: user.id,
        customerName: user.name,
        email: user.email,
        phone: phone,
        address: address,
        totalAmount: total
      };
 
      await API.post("/orders", orderData);
 
      alert("Order Placed Successfully!");
 
      navigate("/orders");
 
    } catch (error) {
 
      console.log(error);
 
      alert("Order Failed. Please try again.");
 
    } finally {
 
      setLoading(false);
 
    }
  };
 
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
 
        <div className="ec-checkout-layout">
 
          <form
            className="ec-form-card"
            onSubmit={placeOrder}
          >
 
            <h3>Delivery Details</h3>
 
            <div className="ec-form-grid">
 
              <div className="ec-field">
                <label className="ec-label">Customer Name</label>
                <div className="ec-input-wrap">
                  <span className="ec-input-icon"><PersonRoundedIcon fontSize="small" /></span>
                  <input
                    className="ec-input"
                    value={user?.name || ""}
                    readOnly
                  />
                </div>
              </div>
 
              <div className="ec-field">
                <label className="ec-label">Email</label>
                <div className="ec-input-wrap">
                  <span className="ec-input-icon"><EmailRoundedIcon fontSize="small" /></span>
                  <input
                    className="ec-input"
                    value={user?.email || ""}
                    readOnly
                  />
                </div>
              </div>
 
              <div className="ec-field full">
                <label className="ec-label">Phone Number</label>
                <div className="ec-input-wrap">
                  <span className="ec-input-icon"><PhoneRoundedIcon fontSize="small" /></span>
                  <input
                    className="ec-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength="10"
                    placeholder="Enter 10 digit mobile number"
                    value={phone}
                    onChange={(e) =>
                      setPhone(e.target.value.replace(/\D/g, ""))
                    }
                    required
                  />
                </div>
              </div>
 
              <div className="ec-field full">
                <label className="ec-label">Delivery Address</label>
                <textarea
                  className="ec-textarea"
                  rows="4"
                  placeholder="Enter your full delivery address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  required
                />
              </div>
 
            </div>
 
            <button
              type="submit"
              className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block"
              disabled={loading}
            >
 
              {loading ? "Placing Order..." : "Place Order"}
 
            </button>
 
            <p className="ec-note">
 
              Payment method: Cash on Delivery (not yet integrated).
 
            </p>
 
          </form>
 
          <aside className="ec-summary ec-summary-col">
 
            <h3>Order Summary</h3>
 
            <div className="ec-sum-list">
 
              {items.map((item) => (
 
                <div
                  className="ec-sum-item"
                  key={item.cartId}
                >
 
                  <div className="ec-sum-thumb">
                    <img
                      src={item.image}
                      alt={item.productName}
                      loading="lazy"
                    />
                  </div>
 
                  <div>
                    <strong>{item.productName}</strong>
                    <small>Qty: {item.quantity}</small>
                  </div>
 
                  <span className="price">₹{inr(item.price * item.quantity)}</span>
 
                </div>
 
              ))}
 
            </div>
 
            <div className="ec-sum-row">
              <span>Delivery</span>
              <span className="free">FREE</span>
            </div>
 
            <div className="ec-sum-total">
              <span>Total</span>
              <span className="amount">₹{inr(total)}</span>
            </div>
 
            <div className="ec-secure">
              <LockRoundedIcon fontSize="inherit" />
              Your information is safe with us
            </div>
 
          </aside>
 
        </div>
 
      </div>
 
    </div>
  );
};
 
export default Checkout;
 