import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import useApi from "../../hooks/useApi";
import AdminTabs from "../../components/AdminTabs";
import { inr } from "../../utils/format";

import "../../styles/pages.css";

const NAVY = "#38a1ff";
const GOLD = "#ffd44d";

const iso = (date) => date.toISOString().slice(0, 10);

const AdminReports = () => {
  const today = new Date();
  const [range, setRange] = useState({ from: iso(new Date(today.getTime() - 29 * 86400000)), to: iso(today) });

  const { data: report, loading, error } = useApi("/admin/reports", { initial: null, params: range });

  const summary = report?.summary;

  return (
    <div className="ec-page">
      <div className="ec-container">
        <AdminTabs />

        <div className="ec-page-head">
          <div><h1>Sales reports</h1><p>Everything here is calculated from your real orders.</p></div>
          <div className="ec-otp-row">
            <input className="ec-input" type="date" value={range.from} max={range.to} onChange={(e) => setRange({ ...range, from: e.target.value })} aria-label="From date" />
            <input className="ec-input" type="date" value={range.to} min={range.from} onChange={(e) => setRange({ ...range, to: e.target.value })} aria-label="To date" />
          </div>
        </div>

        {error && <div className="ec-alert ec-alert-danger">Could not load the report.</div>}
        {loading && !report && <div className="ec-skel" style={{ height: 240 }} />}

        {summary && (
          <>
            <div className="ec-stats">
              <div className="ec-stat"><small>Orders</small><strong>{summary.orders}</strong></div>
              <div className="ec-stat s-info"><small>Gross sales</small><strong>₹{inr(summary.grossSales)}</strong></div>
              <div className="ec-stat s-success"><small>Delivered revenue</small><strong>₹{inr(summary.deliveredRevenue)}</strong></div>
              <div className="ec-stat s-warning"><small>Refunds</small><strong>₹{inr(summary.refunds)}</strong></div>
              <div className="ec-stat s-success"><small>Net revenue</small><strong>₹{inr(summary.netRevenue)}</strong></div>
              <div className="ec-stat"><small>Average order</small><strong>₹{inr(summary.averageOrderValue)}</strong></div>
              <div className="ec-stat s-danger"><small>Cancelled</small><strong>{summary.cancelledOrders}</strong></div>
              <div className="ec-stat"><small>New customers</small><strong>{summary.newCustomers}</strong></div>
            </div>

            <div className="ec-card ec-card-pad" style={{ marginBottom: 20 }}>
              <h3 className="ec-subhead">Monthly sales (last 12 months)</h3>
              <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={report.monthly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => `₹${inr(v)}`} width={80} />
                    <Tooltip formatter={(v) => `₹${inr(v)}`} />
                    <Legend />
                    <Bar dataKey="grossSales" name="Gross sales" fill={NAVY} />
                    <Bar dataKey="deliveredRevenue" name="Delivered revenue" fill={GOLD} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ec-card ec-card-pad" style={{ marginBottom: 20 }}>
              <h3 className="ec-subhead">Orders per month</h3>
              <div style={{ width: "100%", height: 240 }}>
                <ResponsiveContainer>
                  <LineChart data={report.monthly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="orders" name="Orders" stroke={NAVY} strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="ec-report-grid">
              <div className="ec-table-card">
                <h3 className="ec-subhead" style={{ padding: "14px 16px 0" }}>Top products</h3>
                <table className="ec-table">
                  <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {report.topProducts.length === 0 && <tr><td colSpan={3} className="ec-table-empty">No sales in this period</td></tr>}
                    {report.topProducts.map((p) => (
                      <tr key={p.productId}><td data-label="Product">{p.name}</td><td data-label="Units">{p.units}</td><td data-label="Revenue">₹{inr(p.revenue)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="ec-table-card">
                <h3 className="ec-subhead" style={{ padding: "14px 16px 0" }}>Sales by category</h3>
                <table className="ec-table">
                  <thead><tr><th>Category</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {report.categorySales.length === 0 && <tr><td colSpan={2} className="ec-table-empty">No sales in this period</td></tr>}
                    {report.categorySales.map((c) => (
                      <tr key={c.name}><td data-label="Category">{c.name}</td><td data-label="Revenue">₹{inr(c.revenue)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="ec-table-card">
                <h3 className="ec-subhead" style={{ padding: "14px 16px 0" }}>Order statistics</h3>
                <table className="ec-table">
                  <thead><tr><th>Status</th><th>Orders</th></tr></thead>
                  <tbody>
                    {Object.entries(report.ordersByStatus).map(([status, count]) => (
                      <tr key={status}><td data-label="Status">{status.replace("_", " ")}</td><td data-label="Orders">{count}</td></tr>
                    ))}
                    {Object.entries(report.paymentMethods).map(([method, count]) => (
                      <tr key={method}><td data-label="Payment">{method === "ONLINE" ? "Paid online" : "Cash on delivery"}</td><td data-label="Orders">{count}</td></tr>
                    ))}
                    {Object.entries(report.returnsByStatus).map(([status, count]) => (
                      <tr key={status}><td data-label="Returns">Return/replacement: {status}</td><td data-label="Count">{count}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminReports;
