import { Link } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import { formatDateTime, inr } from "../utils/format";

import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";

import "../styles/pages.css";
import { notify } from "../utils/notify";
import { confirmAction } from "../utils/confirm";

const Orders = () => {

  const { data: orders, loading, reload } = useApi("/orders/my", { initial: [] });
  const loaded = !loading;

  const cancelOrder = async (orderId) => {

    try {

      await API.put(`/orders/cancel/${orderId}`);

      notify("Order Cancelled");

      reload();

    } catch (error) {

      notify(getErrorMessage(error, "Could not cancel the order"), "error");

    }

  };

  const deleteOrder = async (orderId) => {

    try {

      await API.delete(`/orders/${orderId}`);

      notify("Order Deleted");

      reload();

    } catch (error) {

      notify(getErrorMessage(error, "Could not delete the order"), "error");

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
          loaded && orders.length === 0 ? (
 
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

                      <div className="ec-meta">
                        <small>Placed on</small>
                        <strong>{formatDateTime(order.createdAt)}</strong>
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

                      <Link
                        to={`/orders/${order.orderId}`}
                        className="ec-btn ec-btn-ghost ec-btn-sm"
                      >
                        <LocalShippingOutlinedIcon />
                        Track Order
                      </Link>
 
                      {(order.status === "PLACED" || order.status === "PENDING_PAYMENT") && (
 
                        <button
                          className="ec-btn ec-btn-soft-danger ec-btn-sm"
                          onClick={async () => {
                            if (await confirmAction("Cancel this order?", { description: "You can place a new order at any time.", confirmLabel: "Cancel order", cancelLabel: "Keep order" })) {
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
 