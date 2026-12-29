import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import { formatDateTime, inr } from "../utils/format";
 
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";
 
import Inventory2Icon from "@mui/icons-material/Inventory2";
import PeopleIcon from "@mui/icons-material/People";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import DashboardIcon from "@mui/icons-material/Dashboard";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
 
import AdminTabs from "../components/AdminTabs";
import "../styles/pages.css";
 
 
const COLORS = [
  "#38a1ff",
  "#3ee39a",
  "#ffb84a",
  "#ffd44d",
  "#ff5f7e",
  "#22d3ee",
  "#9b8cff"
];

const EMPTY = {
  totalProducts: 0,
  totalUsers: 0,
  totalOrders: 0,
  totalRevenue: 0,
  pendingRevenue: 0,
  lowStockProducts: 0,
  outOfStockProducts: 0,
  ordersByStatus: {},
  categoryBreakdown: [],
  monthlyRevenue: [],
  recentOrders: []
};

const Dashboard = () => {

  const [data, setData] = useState(EMPTY);
  const [failed, setFailed] = useState(false);

  useEffect(() => {

    let cancelled = false;

    // Everything on this page comes from one admin-only endpoint: real counts, revenue and orders.
    API.get("/dashboard")
      .then((response) => {
        if (!cancelled) setData({ ...EMPTY, ...response.data });
      })
      .catch((error) => {
        console.log(error);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };

  }, []);

  const categoryData = data.categoryBreakdown || [];
  const revenueData = data.monthlyRevenue || [];
  const statusEntries = Object.entries(data.ordersByStatus || {});

  const kpis = [
    { label: "Total Products", value: data.totalProducts, icon: <Inventory2Icon />, tone: "blue" },
    { label: "Total Users", value: data.totalUsers, icon: <PeopleIcon />, tone: "green" },
    { label: "Total Orders", value: data.totalOrders, icon: <ShoppingCartIcon />, tone: "orange" },
    { label: "Revenue (Delivered)", value: `₹${inr(data.totalRevenue)}`, icon: <CurrencyRupeeIcon />, tone: "purple" },
    { label: "Pending Revenue", value: `₹${inr(data.pendingRevenue)}`, icon: <CurrencyRupeeIcon />, tone: "blue" },
    { label: "Low Stock Products", value: data.lowStockProducts, icon: <WarningAmberIcon />, tone: "red" },
    { label: "Out of Stock", value: data.outOfStockProducts, icon: <WarningAmberIcon />, tone: "red" }
  ];

  const tooltipStyle = {
    borderRadius: 12,
    background: "#0b1f4f",
    color: "#f2f6ff",
    border: "1px solid rgba(84,150,255,0.35)",
    boxShadow: "0 16px 36px rgba(0,0,0,0.5)"
  };
 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">

        <AdminTabs />

 
        {/* Header */}
        <div className="ec-banner">
 
          <div className="ec-banner-main">
            <span className="ec-banner-icon"><DashboardIcon /></span>
            <div>
              <h1>Admin Dashboard</h1>
              <p>Welcome back! Manage your store efficiently.</p>
            </div>
          </div>
 
          <div className="ec-banner-actions">
            <Link to="/products" className="ec-btn ec-btn-accent">Manage Products</Link>
            <Link to="/admin/orders" className="ec-btn ec-btn-glass">Manage Orders</Link>
          </div>
 
        </div>
 
        {/* KPI cards */}
        <div className="ec-kpis">
 
          {kpis.map((kpi) => (
 
            <div className={`ec-kpi ${kpi.tone}`} key={kpi.label}>
 
              <span className="ec-kpi-icon">{kpi.icon}</span>
 
              <div>
                <small>{kpi.label}</small>
                <strong>{kpi.value}</strong>
              </div>
 
            </div>
 
          ))}
 
        </div>
 
        {/* Charts */}
        <div className="ec-charts">
 
          {/* Pie Chart */}
          <div className="ec-chart-card">
 
            <h3>Products by Category</h3>
            <p>How your catalogue is distributed</p>

            {categoryData.length === 0 && (
              <p className="ec-muted">{failed ? "Could not load dashboard data." : "No products yet."}</p>
            )}
 
            <ResponsiveContainer
              width="100%"
              height={340}
            >
 
              <PieChart>
 
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={62}
                  outerRadius={105}
                  paddingAngle={3}
                  stroke="none"
                >
 
                  {categoryData.map((entry, index) => (
 
                    <Cell
                      key={index}
                      fill={COLORS[index % COLORS.length]}
                    />
 
                  ))}
 
                </Pie>
 
                <Tooltip contentStyle={tooltipStyle} />
 
                <Legend iconType="circle" />
 
              </PieChart>
 
            </ResponsiveContainer>
 
          </div>
 
          {/* Revenue Chart */}
          <div className="ec-chart-card">
 
            <h3>Monthly Revenue</h3>
            <p>Revenue from delivered orders over the last six months</p>
 
            <ResponsiveContainer
              width="100%"
              height={340}
            >
 
              <BarChart data={revenueData}>
 
                <defs>
                  <linearGradient id="ecRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffd44d" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
 
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(84,150,255,0.14)" />
 
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#8fa3c9", fontSize: 12 }}
                />
 
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#8fa3c9", fontSize: 12 }}
                  tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : v)}
                  width={42}
                />
 
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: "rgba(79,70,229,0.06)" }}
                />
 
                <Bar
                  dataKey="revenue"
                  fill="url(#ecRevGrad)"
                  radius={[10, 10, 0, 0]}
                />
 
              </BarChart>
 
            </ResponsiveContainer>
 
          </div>
 
        </div>

        {/* Orders by status */}
        {statusEntries.length > 0 && (
          <div className="ec-stats" aria-label="Orders by status">
            {statusEntries.map(([status, count]) => (
              <div className={`ec-stat s-${status === "CANCELLED" ? "danger" : status === "DELIVERED" ? "success" : status === "SHIPPED" ? "warning" : "info"}`} key={status}>
                <small>{status}</small>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        )}

        {/* Recent orders */}
        <div className="ec-table-card">
          <table className="ec-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Placed</th>
              </tr>
            </thead>
            <tbody>
              {(data.recentOrders || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="ec-table-empty">No orders yet.</td>
                </tr>
              ) : (
                data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td data-label="Order"><Link to={`/orders/${order.id}`} className="ec-link"><strong>#{order.id}</strong></Link></td>
                    <td data-label="Customer">{order.customerName || "-"}</td>
                    <td data-label="Amount"><strong>₹{inr(order.amount)}</strong></td>
                    <td data-label="Status">
                      <span className={`ec-badge ec-badge-${(order.status || "").toLowerCase()}`}>{order.status}</span>
                    </td>
                    <td data-label="Placed">{formatDateTime(order.createdAt)}</td>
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

export default Dashboard;
