import { useState } from "react";
import useApi from "../../hooks/useApi";
import AdminTabs from "../../components/AdminTabs";
import { formatDateTime, inr } from "../../utils/format";

import "../../styles/pages.css";

const AdminCustomers = () => {
  const { data: customers } = useApi("/admin/customers", { initial: [] });
  const [search, setSearch] = useState("");

  const needle = search.trim().toLowerCase();
  const rows = customers.filter((c) => !needle || `${c.name} ${c.email} ${c.phone || ""}`.toLowerCase().includes(needle));

  return (
    <div className="ec-page">
      <div className="ec-container">
        <AdminTabs />

        <div className="ec-page-head"><div><h1>Customers</h1><p>{customers.length} registered account(s)</p></div></div>

        <div className="ec-toolbar">
          <input className="ec-input" placeholder="Search by name, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="ec-table-card">
          <table className="ec-table">
            <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Orders</th><th>Spent (delivered)</th><th>Joined</th></tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={7} className="ec-table-empty">No customers</td></tr>}
              {rows.map((c) => (
                <tr key={c.id}>
                  <td data-label="Name"><strong>{c.name}</strong></td>
                  <td data-label="Email">{c.email}{!c.emailVerified && <span className="ec-chip warn">unverified</span>}</td>
                  <td data-label="Phone">{c.phone || "-"}{c.phone && c.phoneVerified && <span className="ec-chip">verified</span>}</td>
                  <td data-label="Role">{c.role}</td>
                  <td data-label="Orders">{c.orders}</td>
                  <td data-label="Spent">₹{inr(c.totalSpent)}</td>
                  <td data-label="Joined">{c.createdAt ? formatDateTime(c.createdAt) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCustomers;
