import { useState } from "react";
import API, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import AdminTabs from "../../components/AdminTabs";
import { formatDateTime, inr } from "../../utils/format";

import "../../styles/pages.css";

const LEVEL_BADGE = { OUT: "danger", LOW: "warning", OK: "success", UNTRACKED: "info" };

const AdminInventory = () => {
  const [alertsOnly, setAlertsOnly] = useState(false);
  const { data: rows, reload } = useApi("/admin/inventory", { initial: [], params: { alertsOnly } });
  const { data: log, reload: reloadLog } = useApi("/admin/inventory/log", { initial: [] });
  const { data: categories, reload: reloadCategories } = useApi("/admin/categories", { initial: [] });

  const [edit, setEdit] = useState({}); // productId -> new stock text
  const [rename, setRename] = useState({ from: "", to: "" });
  const [message, setMessage] = useState("");

  const save = async (row) => {
    try {
      await API.put(`/admin/inventory/${row.id}`, { stock: Number(edit[row.id]), reason: "Manual adjustment from the admin panel" });
      setEdit({ ...edit, [row.id]: undefined });
      setMessage(`Stock updated for ${row.name}`);
      reload();
      reloadLog();
    } catch (error) {
      setMessage(getErrorMessage(error, "Could not update the stock"));
    }
  };

  const renameCategory = async (event) => {
    event.preventDefault();

    try {
      const { data } = await API.put("/admin/categories/rename", rename);
      setMessage(`Category updated on ${data.updated} product(s)`);
      setRename({ from: "", to: "" });
      reloadCategories();
      reload();
    } catch (error) {
      setMessage(getErrorMessage(error, "Could not rename the category"));
    }
  };

  const alertCount = rows.filter((r) => r.level === "OUT" || r.level === "LOW").length;

  return (
    <div className="ec-page">
      <div className="ec-container">
        <AdminTabs />

        <div className="ec-page-head">
          <div>
            <h1>Inventory</h1>
            <p>{alertCount > 0 ? `${alertCount} product(s) need attention` : "Stock levels look healthy"}</p>
          </div>
          <label className="ec-check" style={{ margin: 0 }}>
            <input type="checkbox" checked={alertsOnly} onChange={(e) => setAlertsOnly(e.target.checked)} />
            Show only low / out of stock
          </label>
        </div>

        {message && <div className="ec-alert ec-alert-info" role="status">{message}</div>}

        <div className="ec-table-card">
          <table className="ec-table">
            <thead>
              <tr><th>Product</th><th>Category</th><th>Price</th><th>Level</th><th>Stock</th><th>Change stock</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={6} className="ec-table-empty">No products</td></tr>}
              {rows.map((row) => (
                <tr key={row.id}>
                  <td data-label="Product"><strong>{row.name}</strong></td>
                  <td data-label="Category">{row.category || "-"}</td>
                  <td data-label="Price">₹{inr(row.price)}</td>
                  <td data-label="Level"><span className={`ec-badge ec-badge-${LEVEL_BADGE[row.level]}`}>{row.level}</span></td>
                  <td data-label="Stock">{row.stock ?? "not tracked"}</td>
                  <td data-label="Change stock">
                    <div className="ec-otp-row">
                      <input className="ec-input" type="number" min="0" style={{ maxWidth: 110 }} value={edit[row.id] ?? ""}
                        placeholder="New stock" onChange={(e) => setEdit({ ...edit, [row.id]: e.target.value })} />
                      <button type="button" className="ec-btn ec-btn-sm ec-btn-primary"
                        disabled={edit[row.id] === undefined || edit[row.id] === ""} onClick={() => save(row)}>Save</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="ec-subhead" style={{ marginTop: 28 }}>Categories</h3>
        <form className="ec-form-card" onSubmit={renameCategory}>
          <p className="ec-note">Categories come from your products. Renaming a category changes it on every product; renaming it to an existing name merges the two.</p>
          <div className="ec-otp-row">
            <select className="ec-select" value={rename.from} onChange={(e) => setRename({ ...rename, from: e.target.value })} required>
              <option value="">Choose category</option>
              {categories.map((c) => <option key={c.name} value={c.name}>{c.name} ({c.products})</option>)}
            </select>
            <input className="ec-input" placeholder="New name" value={rename.to} maxLength={60} required
              onChange={(e) => setRename({ ...rename, to: e.target.value })} />
            <button type="submit" className="ec-btn ec-btn-primary">Rename</button>
          </div>
        </form>

        <h3 className="ec-subhead" style={{ marginTop: 28 }}>Recent stock changes</h3>
        <div className="ec-table-card">
          <table className="ec-table">
            <thead><tr><th>When</th><th>Product</th><th>Old</th><th>New</th><th>Reason</th></tr></thead>
            <tbody>
              {log.length === 0 && <tr><td colSpan={5} className="ec-table-empty">No manual changes yet</td></tr>}
              {log.map((entry) => (
                <tr key={entry.id}>
                  <td data-label="When">{formatDateTime(entry.createdAt)}</td>
                  <td data-label="Product">{entry.productName}</td>
                  <td data-label="Old">{entry.oldStock ?? "-"}</td>
                  <td data-label="New">{entry.newStock}</td>
                  <td data-label="Reason">{entry.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminInventory;
