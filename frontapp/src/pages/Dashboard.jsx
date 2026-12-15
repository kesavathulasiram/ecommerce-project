import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
 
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
 
import "../styles/pages.css";
 
const inr = (n) => Number(n || 0).toLocaleString("en-IN");
 
const Dashboard = () => {
 
  const [data, setData] = useState({
    totalProducts: 0,
    totalUsers: 0,
    totalOrders: 0,
    totalRevenue: 0,
    lowStockProducts: 0
  });
 
  const [categoryData, setCategoryData] = useState([]);
 
  const COLORS = [
    "#4f46e5",
    "#16a34a",
    "#f59e0b",
    "#a855f7",
    "#e11d48",
    "#0d9488",
    "#78716c"
  ];
 
  const revenueData = [
    { month: "Jan", revenue: 12000 },
    { month: "Feb", revenue: 18000 },
    { month: "Mar", revenue: 15000 },
    { month: "Apr", revenue: 25000 },
    { month: "May", revenue: 21000 },
    { month: "Jun", revenue: 28000 }
  ];
 
 
  const getDashboard = async () => {
 
    try {
 
      const response = await API.get("/dashboard");
 
      setData(response.data);
 
    } catch (error) {
 
      console.log(error);
 
    }
 
  };
 
  const getCategoryData = async () => {
 
    try {
 
      const response = await API.get("/products/category-count");
 
      const chartData = response.data.map(item => ({
        name: item[0],
        value: item[1]
      }));
 
      setCategoryData(chartData);
 
    } catch (error) {
 
      console.log(error);
 
    }
 
  };
 
  useEffect(() => {
    getDashboard();
    getCategoryData();
  }, []);
 
  const kpis = [
    { label: "Total Products", value: data.totalProducts, icon: <Inventory2Icon />, tone: "blue" },
    { label: "Total Users", value: data.totalUsers, icon: <PeopleIcon />, tone: "green" },
    { label: "Total Orders", value: data.totalOrders, icon: <ShoppingCartIcon />, tone: "orange" },
    { label: "Total Revenue", value: `₹${inr(data.totalRevenue)}`, icon: <CurrencyRupeeIcon />, tone: "purple" },
    { label: "Low Stock Products", value: data.lowStockProducts, icon: <WarningAmberIcon />, tone: "red" }
  ];
 
  const tooltipStyle = {
    borderRadius: 12,
    border: "1px solid #e6e8f2",
    boxShadow: "0 12px 30px rgba(30,27,75,0.12)"
  };
 
  return (
 
    <div className="ec-page">
 
      <div className="ec-container">
 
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
            <p>Revenue trend over the last six months</p>
 
            <ResponsiveContainer
              width="100%"
              height={340}
            >
 
              <BarChart data={revenueData}>
 
                <defs>
                  <linearGradient id="ecRevGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                </defs>
 
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e6e8f2" />
 
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                />
 
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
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
 
      </div>
 
    </div>
 
  );
 
};
 
export default Dashboard;
 