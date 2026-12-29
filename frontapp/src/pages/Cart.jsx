 
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import useUser from "../hooks/useUser";
import { Link, useNavigate } from "react-router-dom";
import { inr } from "../utils/format";
 
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ShoppingCartCheckoutRoundedIcon from "@mui/icons-material/ShoppingCartCheckoutRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
 
import "../styles/pages.css";
import { notify, notifyCartChanged } from "../utils/notify";
 
const Cart = () => {
 
  const navigate = useNavigate();
  const user = useUser();
 
  // The server knows who is asking from the login token, so no user id is sent.
  const { data: cartItems, reload } = useApi("/cart/my", { initial: [] });
 
  // Update Quantity
  const updateQuantity = async (cartId, quantity) => {
    if (quantity < 1) {
      return;
    }
 
    try {
      await API.put(`/cart/${cartId}`, null, { params: { quantity } });
      notifyCartChanged();
      reload();
    } catch (error) {
      // For example "Only 3 of <product> available"
      notify(getErrorMessage(error, "Could not update the quantity"), "error");
      notifyCartChanged();
      reload();
    }
  };
 
  // Remove Cart Item
  const removeCartItem = async (cartId) => {
    try {
      await API.delete(`/cart/${cartId}`);
      notifyCartChanged();
      reload();
    } catch (error) {
      notify(getErrorMessage(error, "Could not remove the item"), "error");
    }
  };
 
  // Calculate Total
  const getTotal = () => {
    return cartItems.reduce(
      (total, item) =>
        total + (item.price * item.quantity),
      0
    );
  };
 
  // Checkout
  const checkout = () => {
 
    if (cartItems.length === 0) {
      notify("Your cart is empty", "error");
      return;
    }
 
    navigate("/checkout");
  };
 
  const totalUnits = cartItems.reduce((n, item) => n + item.quantity, 0);
 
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
            <h1>My Cart</h1>
            <p>Review your items before checkout</p>
          </div>
 
          {cartItems.length > 0 && (
            <span className="ec-pill">
              {totalUnits} item{totalUnits === 1 ? "" : "s"}
            </span>
          )}
        </div>
 
        {cartItems.length === 0 ? (
 
          <div className="ec-empty">
            <span className="ec-empty-icon">🛒</span>
            <h3>Your cart is empty</h3>
            <p>Looks like you have not added anything yet. Start exploring our products.</p>
            <Link to="/" className="ec-btn ec-btn-primary">
              Continue Shopping
            </Link>
          </div>
 
        ) : (
 
          <div className="ec-cart-layout">
 
            {/* Items */}
            <div>
 
              {cartItems.map((item) => (
 
                <div className="ec-cart-item" key={item.cartId}>
 
                  <div className="ec-thumb">
                    <img
                      src={item.image}
                      alt={item.productName}
                      loading="lazy"
                    />
                  </div>
 
                  <div>
 
                    <h4 className="ec-cart-name">{item.productName}</h4>
 
                    <p className="ec-cart-unit">
                      Price : ₹{inr(item.price)}
                    </p>
 
                    <div className="ec-qty">
 
                      <button
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() =>
                          updateQuantity(
                            item.cartId,
                            item.quantity - 1
                          )
                        }
                      >
                        −
                      </button>
 
                      <span>{item.quantity}</span>
 
                      <button
                        aria-label="Increase quantity"
                        disabled={item.stock != null && item.quantity >= item.stock}
                        onClick={() =>
                          updateQuantity(
                            item.cartId,
                            item.quantity + 1
                          )
                        }
                      >
                        +
                      </button>
 
                    </div>
 
                  </div>
 
                  <div className="ec-cart-end">
 
                    <div className="ec-line-total">
                      <small>Total</small>
                      ₹{inr(item.price * item.quantity)}
                    </div>
 
                    <button
                      className="ec-btn ec-btn-soft-danger ec-btn-sm"
                      onClick={() => removeCartItem(item.cartId)}
                    >
                      <DeleteOutlineRoundedIcon />
                      Remove
                    </button>
 
                  </div>
 
                </div>
 
              ))}
 
            </div>
 
            <div className="ec-cart-sticky" role="region" aria-label="Checkout">
              <div>
                <small>Total ({totalUnits} item{totalUnits === 1 ? "" : "s"})</small>
                <strong>₹{inr(getTotal())}</strong>
              </div>
              <button type="button" className="ec-btn ec-btn-accent" onClick={checkout}>
                Checkout
              </button>
            </div>

            {/* Summary */}
            <aside className="ec-summary">
 
              <h3>Order Summary</h3>
 
              <div className="ec-sum-row">
                <span>Items ({totalUnits})</span>
                <strong>₹{inr(getTotal())}</strong>
              </div>
 
              <div className="ec-sum-row">
                <span>Delivery</span>
                <span className="free">FREE</span>
              </div>
 
              <div className="ec-sum-total">
                <span>Total Amount</span>
                <span className="amount">₹{inr(getTotal())}</span>
              </div>
 
              <button
                className="ec-btn ec-btn-accent ec-btn-lg ec-btn-block"
                onClick={checkout}
              >
                <ShoppingCartCheckoutRoundedIcon />
                Checkout
              </button>
 
              <Link to="/" className="ec-btn ec-btn-ghost ec-btn-block" style={{ marginTop: 10 }}>
                Continue Shopping
              </Link>
 
              <div className="ec-secure">
                <LockRoundedIcon fontSize="inherit" />
                Safe and secure checkout
              </div>
 
            </aside>
 
          </div>
 
        )}
 
      </div>
 
    </div>
 
  );
};
 
export default Cart;
 