import { useEffect, useState } from "react";
import API from "../services/api";
 
import { Select, MenuItem } from "@mui/material";
 
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchIcon from "@mui/icons-material/Search";
 
import "../styles/pages.css";
 
const inr = (n) => Number(n || 0).toLocaleString("en-IN");
 
const AdminOrders = () => {
 
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
 
  useEffect(() => {
    getOrders();
  }, []);
 
  const getOrders = async () => {
    try {
      const response = await API.get("/orders");
      setOrders(response.data);
    } catch (error) {
      console.log(error);
    }
  };
 
  const updateStatus = async (id, status) => {
    try {
 
      await API.put(`/orders/${id}/status?status=${status}`);
 
      alert("Order Status Updated");
 
      getOrders();
 
    } catch (error) {
 
      console.log(error);
 
      alert("Update Failed");
 
    }
  };
 
  const countBy = (status) => orders.filter((o) => o.status === status).length;
 
  const filteredOrders = orders.filter((order) =>
    order.id.toString().includes(search)
  );
 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">
 
        {/* Header */}
        <div className="ec-banner">
 
          <div className="ec-banner-main">
            <span className="ec-banner-icon"><ShoppingCartIcon /></span>
            <div>
              <h1>Order Management</h1>
              <p>Manage all customer orders</p>
            </div>
          </div>
 
        </div>
 
        {/* Stats */}
        <div className="ec-stats">
          <div className="ec-stat"><small>Total Orders</small><strong>{orders.length}</strong></div>
          <div className="ec-stat s-info"><small>Placed</small><strong>{countBy("PLACED")}</strong></div>
          <div className="ec-stat s-warning"><small>Shipped</small><strong>{countBy("SHIPPED")}</strong></div>
          <div className="ec-stat s-success"><small>Delivered</small><strong>{countBy("DELIVERED")}</strong></div>
          <div className="ec-stat s-danger"><small>Cancelled</small><strong>{countBy("CANCELLED")}</strong></div>
        </div>
 
        {/* Search */}
        <div className="ec-toolbar">
 
          <div className="ec-input-wrap">
            <span className="ec-input-icon"><SearchIcon fontSize="small" /></span>
            <input
              className="ec-input"
              placeholder="Search Order ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search orders by ID"
            />
          </div>
 
          <span className="ec-toolbar-count">
            Showing {filteredOrders.length} of {orders.length}
          </span>
 
        </div>
 
        {/* Table */}
        <div className="ec-table-card">
 
          <table className="ec-table">
 
            <thead>
 
              <tr>
                <th>Order ID</th>
                <th>User ID</th>
                <th>Amount</th>
                <th>Change Status</th>
                <th>Current Status</th>
              </tr>
 
            </thead>
 
            <tbody>
 
              {filteredOrders.length === 0 ? (
 
                <tr>
                  <td colSpan={5} className="ec-table-empty">
                    No orders found.
                  </td>
                </tr>
 
              ) : (
 
                filteredOrders.map((order) => (
 
                  <tr key={order.id}>
 
                    <td data-label="Order ID"><strong>#{order.id}</strong></td>
 
                    <td data-label="User ID">{order.userId}</td>
 
                    <td data-label="Amount"><strong>₹{inr(order.totalAmount)}</strong></td>
 
                    <td data-label="Change Status">
 
                      <Select
                        className="ec-status-select"
                        size="small"
                        value={order.status}
                        onChange={(e) =>
                          updateStatus(order.id, e.target.value)
                        }
                      >
 
                        <MenuItem value="PLACED">
                          PLACED
                        </MenuItem>
 
                        <MenuItem value="SHIPPED">
                          SHIPPED
                        </MenuItem>
 
                        <MenuItem value="DELIVERED">
                          DELIVERED
                        </MenuItem>
 
                        <MenuItem value="CANCELLED">
                          CANCELLED
                        </MenuItem>
 
                      </Select>
 
                    </td>
 
                    <td data-label="Current Status">
 
                      <span className={`ec-badge ec-badge-${(order.status || "").toLowerCase()}`}>
                        {order.status}
                      </span>
 
                    </td>
 
                  </tr>
 
                ))
 
              )}
 
            </tbody>
 
          </table>
 
        </div>
 
      </div>
 
    </div>
 
  );
 
};
 
export default AdminOrders;
 