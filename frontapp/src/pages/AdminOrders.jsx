import { useState } from "react";
import { Link } from "react-router-dom";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import { formatDateTime, inr } from "../utils/format";

import { Select, MenuItem } from "@mui/material";

import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import SearchGlyph from "../components/SearchGlyph";

import AdminTabs from "../components/AdminTabs";
import "../styles/pages.css";
import { notify } from "../utils/notify";

// Mirrors the lifecycle enforced by the server, so only moves it will accept are offered.
const NEXT_STATUS = {
  PENDING_PAYMENT: ["CANCELLED"],
  PLACED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: []
};

const AdminOrders = () => {

  const { data: orders, reload } = useApi("/orders", { initial: [] });
  const [search, setSearch] = useState("");

  const updateStatus = async (id, status) => {
    try {

      await API.put(`/orders/${id}/status`, null, { params: { status } });

      notify("Order Status Updated");

      reload();

    } catch (error) {

      notify(getErrorMessage(error, "Update Failed"), "error");

      reload();

    }
  };

  const countBy = (status) => orders.filter((o) => o.status === status).length;

  const needle = search.trim().toLowerCase();

  const filteredOrders = orders.filter((order) =>
    !needle ||
    String(order.id || "").toLowerCase().includes(needle) ||
    String(order.userId || "").toLowerCase().includes(needle) ||
    String(order.customerName || "").toLowerCase().includes(needle)
  );

 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">

        <AdminTabs />

 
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
            <span className="ec-input-icon"><SearchGlyph size={18} /></span>
            <input
              className="ec-input"
              placeholder="Search order ID, user ID or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search orders"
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
                <th>Customer</th>
                <th>Placed</th>
                <th>Amount</th>
                <th>Change Status</th>
                <th>Current Status</th>
              </tr>
 
            </thead>
 
            <tbody>
 
              {filteredOrders.length === 0 ? (
 
                <tr>
                  <td colSpan={7} className="ec-table-empty">
                    No orders found.
                  </td>
                </tr>
 
              ) : (
 
                filteredOrders.map((order) => (
 
                  <tr key={order.id}>
 
                    <td data-label="Order ID">
                      <Link to={`/orders/${order.id}`} className="ec-link"><strong>#{order.id}</strong></Link>
                    </td>

                    <td data-label="Customer">{order.customerName || order.userId}</td>

                    <td data-label="Placed">{formatDateTime(order.createdAt)}</td>
 
                    <td data-label="Amount"><strong>₹{inr(order.totalAmount)}</strong></td>
 
                    <td data-label="Change Status">
 
                      {(NEXT_STATUS[order.status] || []).length === 0 ? (
                        <span className="ec-muted">No further changes</span>
                      ) : (
                        <Select
                          className="ec-status-select"
                          size="small"
                          value={order.status}
                          onChange={(e) =>
                            updateStatus(order.id, e.target.value)
                          }
                        >

                          <MenuItem value={order.status} disabled>
                            {order.status}
                          </MenuItem>

                          {NEXT_STATUS[order.status].map((status) => (
                            <MenuItem key={status} value={status}>
                              {status}
                            </MenuItem>
                          ))}

                        </Select>
                      )}
 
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
 