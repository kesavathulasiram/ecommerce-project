import { useState } from "react";
import API, { getErrorMessage } from "../../services/api";
import useApi from "../../hooks/useApi";
import AdminTabs from "../../components/AdminTabs";
import { formatDateTime } from "../../utils/format";

import "../../styles/pages.css";
import { notify } from "../../utils/notify";
import { confirmAction } from "../../utils/confirm";

const BLANK = { code: "", description: "", type: "PERCENT", value: "", minOrderAmount: "", maxDiscount: "", expiresAt: "", usageLimit: "", perUserLimit: "1", active: true, publicOffer: true };

const num = (v) => (v === "" || v == null ? null : Number(v));

const AdminCoupons = () => {
  const { data: coupons, reload } = useApi("/admin/coupons", { initial: [] });
  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const body = {
      code: form.code.trim(),
      description: form.description.trim() || null,
      type: form.type,
      value: Number(form.value),
      minOrderAmount: num(form.minOrderAmount),
      maxDiscount: num(form.maxDiscount),
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      usageLimit: num(form.usageLimit),
      perUserLimit: num(form.perUserLimit),
      active: form.active,
      publicOffer: form.publicOffer,
    };

    try {
      if (editingId) {
        await API.put(`/admin/coupons/${editingId}`, body);
      } else {
        await API.post("/admin/coupons", body);
      }
      setForm(BLANK);
      setEditingId(null);
      reload();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the coupon"));
    }
  };

  const edit = (c) => {
    setEditingId(c.id);
    setForm({
      code: c.code, description: c.description || "", type: c.type, value: String(c.value),
      minOrderAmount: c.minOrderAmount ?? "", maxDiscount: c.maxDiscount ?? "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 16) : "", usageLimit: c.usageLimit ?? "", perUserLimit: c.perUserLimit ?? "",
      active: c.active, publicOffer: c.publicOffer,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (c) => {
    if (!(await confirmAction(`Delete coupon ${c.code}?`, { description: "Customers will no longer be able to use this code.", confirmLabel: "Delete" }))) return;
    try {
      await API.delete(`/admin/coupons/${c.id}`);
      reload();
    } catch (err) {
      notify(getErrorMessage(err, "Could not delete the coupon"), "error");
    }
  };

  return (
    <div className="ec-page">
      <div className="ec-container">
        <AdminTabs />

        <div className="ec-page-head"><div><h1>Coupons and offers</h1><p>Discounts are always calculated on the server at checkout.</p></div></div>

        <form className="ec-form-card" onSubmit={submit}>
          <h3>{editingId ? "Edit coupon" : "New coupon"}</h3>
          <div className="ec-form-grid">
            <div className="ec-field"><label className="ec-label">Code</label><input className="ec-input" value={form.code} onChange={set("code")} maxLength={20} required /></div>
            <div className="ec-field"><label className="ec-label">Type</label>
              <select className="ec-select" value={form.type} onChange={set("type")}><option value="PERCENT">Percent off</option><option value="FLAT">Flat amount off</option></select></div>
            <div className="ec-field"><label className="ec-label">{form.type === "PERCENT" ? "Percent (1-100)" : "Amount (₹)"}</label><input className="ec-input" type="number" min="0.01" step="0.01" value={form.value} onChange={set("value")} required /></div>
            <div className="ec-field"><label className="ec-label">Minimum order (₹)</label><input className="ec-input" type="number" min="0" value={form.minOrderAmount} onChange={set("minOrderAmount")} /></div>
            <div className="ec-field"><label className="ec-label">Maximum discount (₹)</label><input className="ec-input" type="number" min="0" value={form.maxDiscount} onChange={set("maxDiscount")} /></div>
            <div className="ec-field"><label className="ec-label">Expires</label><input className="ec-input" type="datetime-local" value={form.expiresAt} onChange={set("expiresAt")} /></div>
            <div className="ec-field"><label className="ec-label">Total uses (blank = unlimited)</label><input className="ec-input" type="number" min="1" value={form.usageLimit} onChange={set("usageLimit")} /></div>
            <div className="ec-field"><label className="ec-label">Uses per customer</label><input className="ec-input" type="number" min="1" value={form.perUserLimit} onChange={set("perUserLimit")} /></div>
            <div className="ec-field full"><label className="ec-label">Description (shown to customers)</label><input className="ec-input" value={form.description} onChange={set("description")} maxLength={200} /></div>
          </div>
          <label className="ec-check"><input type="checkbox" checked={form.active} onChange={set("active")} /> Active</label>
          <label className="ec-check"><input type="checkbox" checked={form.publicOffer} onChange={set("publicOffer")} /> Show on the website as a public offer</label>
          {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="ec-btn ec-btn-primary">{editingId ? "Save changes" : "Create coupon"}</button>
            {editingId && <button type="button" className="ec-btn ec-btn-ghost" onClick={() => { setEditingId(null); setForm(BLANK); }}>Cancel</button>}
          </div>
        </form>

        <div className="ec-table-card" style={{ marginTop: 20 }}>
          <table className="ec-table">
            <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Expires</th><th>Status</th><th /></tr></thead>
            <tbody>
              {coupons.length === 0 && <tr><td colSpan={7} className="ec-table-empty">No coupons yet</td></tr>}
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td data-label="Code"><strong>{c.code}</strong></td>
                  <td data-label="Discount">{c.type === "PERCENT" ? `${c.value}%${c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ""}` : `₹${c.value}`}</td>
                  <td data-label="Min order">{c.minOrderAmount ? `₹${c.minOrderAmount}` : "-"}</td>
                  <td data-label="Used">{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                  <td data-label="Expires">{c.expiresAt ? formatDateTime(c.expiresAt) : "Never"}</td>
                  <td data-label="Status"><span className={`ec-badge ec-badge-${c.active ? "success" : "danger"}`}>{c.active ? "Active" : "Off"}</span></td>
                  <td>
                    <button type="button" className="ec-btn ec-btn-sm ec-btn-ghost" onClick={() => edit(c)}>Edit</button>{" "}
                    <button type="button" className="ec-btn ec-btn-sm ec-btn-soft-danger" onClick={() => remove(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCoupons;
