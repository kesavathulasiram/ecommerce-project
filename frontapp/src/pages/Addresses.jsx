import { useState } from "react";
import API, { getErrorMessage } from "../services/api";
import useApi from "../hooks/useApi";
import AddressForm from "../components/AddressForm";
import { EMPTY_ADDRESS, validateAddress } from "../utils/india";

import "../styles/pages.css";
import { notify } from "../utils/notify";
import { confirmAction } from "../utils/confirm";

const Addresses = () => {
  const { data: addresses, loading, reload } = useApi("/addresses", { initial: [] });
  const [editing, setEditing] = useState(null); // null = closed, otherwise { id?, ...fields }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setError("");

    const problem = validateAddress(editing);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);

    try {
      const { id, ...fields } = editing;
      if (id) {
        await API.put(`/addresses/${id}`, fields);
      } else {
        await API.post("/addresses", fields);
      }
      notify("Address saved", "success");
      setEditing(null);
      reload();
    } catch (err) {
      setError(getErrorMessage(err, "Could not save the address"));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!(await confirmAction("Delete this address?", { description: "You can add it again later.", confirmLabel: "Delete" }))) return;

    try {
      await API.delete(`/addresses/${id}`);
      reload();
    } catch (err) {
      notify(getErrorMessage(err, "Could not delete the address"), "error");
    }
  };

  const makeDefault = async (address) => {
    try {
      await API.put(`/addresses/${address.id}`, { ...address, makeDefault: true });
      reload();
    } catch (err) {
      notify(getErrorMessage(err, "Could not update the address"), "error");
    }
  };

  return (
    <div className="ec-page">
      <div className="ec-container ec-narrow">
        <div className="ec-page-head">
          <div>
            <h1>My addresses</h1>
            <p>Saved delivery addresses for faster checkout.</p>
          </div>
          {!editing && (
            <button type="button" className="ec-btn ec-btn-primary" onClick={() => setEditing({ ...EMPTY_ADDRESS })}>Add address</button>
          )}
        </div>

        {editing && (
          <form className="ec-form-card" onSubmit={save}>
            <h3>{editing.id ? "Edit address" : "New address"}</h3>
            <AddressForm value={editing} onChange={setEditing} />
            {error && <div className="ec-alert ec-alert-danger" role="alert">{error}</div>}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button type="submit" className="ec-btn ec-btn-primary" disabled={busy}>{busy ? "Saving..." : "Save address"}</button>
              <button type="button" className="ec-btn ec-btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        )}

        {!loading && addresses.length === 0 && !editing && (
          <div className="ec-empty"><span className="ec-empty-icon">📍</span><h3>No saved addresses yet</h3></div>
        )}

        {addresses.map((a) => (
          <div className="ec-card ec-card-pad ec-address" key={a.id}>
            <div>
              <strong>{a.fullName}{a.label ? ` · ${a.label}` : ""}</strong>
              {a.defaultAddress && <span className="ec-chip">Default</span>}
              <p>{[a.house, a.building, a.street, a.area, a.city, a.district, a.state].filter(Boolean).join(", ")} - {a.pincode}</p>
              <small>Phone: {a.phone}</small>
            </div>
            <div className="ec-address-actions">
              <button type="button" className="ec-btn ec-btn-sm ec-btn-ghost" onClick={() => setEditing({ ...EMPTY_ADDRESS, ...a })}>Edit</button>
              {!a.defaultAddress && <button type="button" className="ec-btn ec-btn-sm ec-btn-ghost" onClick={() => makeDefault(a)}>Make default</button>}
              <button type="button" className="ec-btn ec-btn-sm ec-btn-soft-danger" onClick={() => remove(a.id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Addresses;
