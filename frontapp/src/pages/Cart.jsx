 
import { useEffect, useState } from "react";
import API from "../services/api";
import { Link, useNavigate } from "react-router-dom";
 
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import ShoppingCartCheckoutRoundedIcon from "@mui/icons-material/ShoppingCartCheckoutRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
 
import "../styles/pages.css";
 
const inr = (n) => Number(n || 0).toLocaleString("en-IN");
 
const Cart = () => {
 
  const [cartItems, setCartItems] = useState([]);
  const navigate = useNavigate();
 
  useEffect(() => {
    getCart();
  }, []);
 
  // Get Cart Items
  const getCart = async () => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
 
      if (!user || !user.id) {
        alert("Please login first");
        navigate("/login");
        return;
      }
 
      const response = await API.get(`/cart/${user.id}`);
      setCartItems(response.data);
 
    } catch (error) {
      console.log(error);
    }
  };
 
  // Update Quantity
  const updateQuantity = async (cartId, quantity) => {
    try {
      if (quantity < 1) {
        return;
      }
 
      await API.put(`/cart/${cartId}?quantity=${quantity}`);
 
      getCart();
 
    } catch (error) {
      console.log(error);
    }
  };
 
  // Remove Cart Item
  const removeCartItem = async (cartId) => {
    try {
      await API.delete(`/cart/${cartId}`);
 
      getCart();
 
    } catch (error) {
      console.log(error);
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
      alert("Your cart is empty");
      return;
    }
 
    navigate("/checkout");
  };
 
  const totalUnits = cartItems.reduce((n, item) => n + item.quantity, 0);
 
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
 