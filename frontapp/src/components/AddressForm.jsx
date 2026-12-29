import { useState } from "react";
import API, { getErrorMessage } from "../services/api";
import { INDIAN_STATES, matchState } from "../utils/india";

import MyLocationRoundedIcon from "@mui/icons-material/MyLocationRounded";

const FIELDS = [
  ["fullName", "Full name", "full", "name"],
  ["phone", "Mobile number", "", "tel-national"],
  ["house", "House / door number", "", "address-line1"],
  ["building", "Building / apartment (optional)", "", "address-line2"],
  ["street", "Street", "", "street-address"],
  ["area", "Area / locality", "", "address-level3"],
  ["city", "City", "", "address-level2"],
  ["district", "District", "", ""],
];

const GEO_MESSAGES = {
  1: "Location permission was denied. You can allow it in your browser settings, or type the address below.",
  2: "Your location is not available right now. Please type the address below.",
  3: "Finding your location took too long. Please try again or type the address below.",
};

/**
 * One delivery address. "Use my current location" only runs when the customer presses it: the browser asks for
 * permission, the position is read once (no tracking), the server looks up the street address, and the result
 * only fills the fields. The customer can change anything before confirming. Typing is always possible.
 */
const AddressForm = ({ value, onChange, showLocation = true }) => {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState({ type: "", text: "" });

  const set = (key) => (event) => {
    const next = key === "phone" || key === "pincode" ? event.target.value.replace(/\D/g, "") : event.target.value;
    onChange({ ...value, [key]: next });
  };

  const useMyLocation = () => {
    setGeoMessage({ type: "", text: "" });

    if (!("geolocation" in navigator)) {
      setGeoMessage({ type: "danger", text: "Your browser cannot share its location. Please type the address below." });
      return;
    }

    if (!window.isSecureContext) {
      setGeoMessage({ type: "danger", text: "Location needs a secure (https) connection. Please type the address below." });
      return;
    }

    setLocating(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { data } = await API.get("/geocode/reverse", {
            params: { lat: position.coords.latitude, lon: position.coords.longitude },
          });

          const next = {
            ...value,
            house: data.house || value.house,
            building: data.building || value.building,
            street: data.street || value.street,
            area: data.area || value.area,
            city: data.city || value.city,
            district: data.district || value.district,
            state: matchState(data.state) || value.state,
            pincode: /^[1-9][0-9]{5}$/.test(data.pincode || "") ? data.pincode : value.pincode,
          };

          onChange(next);
          setGeoMessage({
            type: "info",
            text: "We filled in the address from your location (map data: OpenStreetMap). It may be approximate. Please check every field and complete anything that is missing.",
          });
        } catch (error) {
          setGeoMessage({ type: "danger", text: getErrorMessage(error, "Could not find your address. Please type it below.") });
        } finally {
          setLocating(false);
        }
      },
      (error) => {
        setLocating(false);
        setGeoMessage({ type: "danger", text: GEO_MESSAGES[error.code] || GEO_MESSAGES[2] });
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 0 }
    );
  };

  return (
    <div>
      {showLocation && (
        <div className="ec-geo">
          <button type="button" className="ec-btn ec-btn-ghost" onClick={useMyLocation} disabled={locating}>
            <MyLocationRoundedIcon fontSize="small" />
            {locating ? "Finding your location..." : "Use My Current Location"}
          </button>
          <small>Optional. Your location is only used to fill this form and is not stored.</small>
        </div>
      )}

      {geoMessage.text && (
        <div className={`ec-alert ec-alert-${geoMessage.type === "danger" ? "danger" : "info"}`} role="status">
          {geoMessage.text}
        </div>
      )}

      <div className="ec-form-grid">
        {FIELDS.map(([key, label, span, autoComplete]) => (
          <div className={`ec-field ${span}`} key={key}>
            <label className="ec-label" htmlFor={`addr-${key}`}>{label}</label>
            <input
              id={`addr-${key}`}
              className="ec-input"
              value={value[key]}
              onChange={set(key)}
              inputMode={key === "phone" ? "numeric" : undefined}
              maxLength={key === "phone" ? 10 : 120}
              autoComplete={autoComplete || "off"}
            />
          </div>
        ))}

        <div className="ec-field">
          <label className="ec-label" htmlFor="addr-state">State</label>
          <select id="addr-state" className="ec-select" value={value.state} onChange={set("state")}>
            <option value="">Select state</option>
            {INDIAN_STATES.map((state) => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>

        <div className="ec-field">
          <label className="ec-label" htmlFor="addr-pincode">Pincode</label>
          <input
            id="addr-pincode"
            className="ec-input"
            value={value.pincode}
            onChange={set("pincode")}
            inputMode="numeric"
            maxLength={6}
            autoComplete="postal-code"
          />
        </div>

        <div className="ec-field">
          <label className="ec-label" htmlFor="addr-country">Country</label>
          <input id="addr-country" className="ec-input" value="India" readOnly />
        </div>
      </div>
    </div>
  );
};

export default AddressForm;
