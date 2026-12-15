import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
 
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
 
import "../styles/pages.css";
 
const inr = (n) => Number(n || 0).toLocaleString("en-IN");
 
const Orders = () => {
 
  const [orders, setOrders] = useState([]);
 
  useEffect(() => {
 
    getOrders()
 
  }, []);
 
  const getOrders = async () => {
 
    try {
 
      const user = JSON.parse(localStorage.getItem("user"));
 
      const response = await API.get(`/orders/${user.id}`);
 
      setOrders(response.data);
 
    } catch (error) {
 
      console.log(error);
 
    }
 
  }
  const cancelOrder = async (orderId) => {
 
    try {
 
      await API.put(`/orders/cancel/${orderId}`);
 
      alert("Order Cancelled");
 
      getOrders();
 
    } catch (error) {
 
      console.log(error);
 
    }
 
  }
  const deleteOrder = async (orderId) => {
 
    try {
 
      await API.delete(`/orders/${orderId}`);
 
      alert("Order Deleted");
 
      getOrders();
 
    } catch (error) {
 
      console.log(error);
 
    }
 
  };
 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">
 
        <div className="ec-page-head">
          <div>
            <h1>My Orders</h1>
            <p>Track and manage everything you have ordered</p>
          </div>
 
          {orders.length > 0 && (
            <span className="ec-pill">
              {orders.length} order{orders.length === 1 ? "" : "s"}
            </span>
          )}
        </div>
 
        {
          orders.length === 0 ? (
 
            <div className="ec-empty">
              <span className="ec-empty-icon">📦</span>
              <h3>No Orders Found</h3>
              <p>When you place an order it will show up here.</p>
              <Link to="/" className="ec-btn ec-btn-primary">
                Start Shopping
              </Link>
            </div>
 
          ) : (
 
            orders.map((order) => {
 
              const items = order.items || [];
 
              const orderTotal = items.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
              );
 
              return (
 
                <div className="ec-order" key={order.orderId}>
 
                  <div className="ec-order-head">
 
                    <div className="ec-order-meta">
 
                      <div className="ec-meta">
                        <small>Order ID</small>
                        <strong>#{order.orderId}</strong>
                      </div>
 
                      <div className="ec-meta">
                        <small>Items</small>
                        <strong>{items.length}</strong>
                      </div>
 
                    </div>
 
                    <span className={`ec-badge ec-badge-${(order.status || "").toLowerCase()}`}>
                      {order.status}
                    </span>
 
                  </div>
 
                  {
                    items.length === 0 ? (
 
                      <p className="ec-table-empty">
                        No products found for this order.
                      </p>
 
                    ) : (
 
                      items.map((item, index) => (
 
                        <div
                          className="ec-order-item"
                          key={index}
                        >
 
                          <div className="ec-thumb">
                            <img
                              src={item.image}
                              alt={item.productName}
                              loading="lazy"
                            />
                          </div>
 
                          <div>
 
                            <h4>{item.productName}</h4>
 
                            <p>Price : ₹{inr(item.price)}</p>
 
                            <p>Quantity : {item.quantity}</p>
 
                          </div>
 
                          <span className="price">
                            ₹{inr(item.price * item.quantity)}
                          </span>
 
                        </div>
 
                      ))
 
                    )
                  }
 
                  <div className="ec-order-foot">
 
                    <span className="total">
                      Order Total : ₹{inr(orderTotal)}
                    </span>
 
                    <div className="ec-order-actions">
 
                      {order.status === "PLACED" && (
 
                        <button
                          className="ec-btn ec-btn-soft-danger ec-btn-sm"
                          onClick={() => {
                            if (window.confirm("Cancel this order?")) {
                              cancelOrder(order.orderId);
                            }
                          }}
                        >
                          <CancelOutlinedIcon />
                          Cancel Order
                        </button>
 
                      )}
 
                      {order.status === "CANCELLED" && (
 
                        <button
                          className="ec-btn ec-btn-dark ec-btn-sm"
                          onClick={() => deleteOrder(order.orderId)}
                        >
                          <DeleteOutlineRoundedIcon />
                          Delete Order
                        </button>
 
                      )}
 
                    </div>
 
                  </div>
 
                </div>
 
              );
 
            })
 
          )
        }
 
      </div>
 
    </div>
 
  );
};
 
export default Orders;
 