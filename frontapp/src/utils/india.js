export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur",
  "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

const squash = (value) => String(value || "").toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ").trim();

/** Maps a state name from a map service ("NCT of Delhi", "Orissa") onto the exact name we accept. */
export const matchState = (value) => {
  const wanted = squash(value);
  if (!wanted) return "";

  const aliases = { "nct of delhi": "delhi", orissa: "odisha", pondicherry: "puducherry" };
  const target = aliases[wanted] || wanted;

  return INDIAN_STATES.find((state) => squash(state) === target) || "";
};

export const EMPTY_ADDRESS = {
  label: "",
  fullName: "",
  phone: "",
  house: "",
  building: "",
  street: "",
  area: "",
  city: "",
  district: "",
  state: "",
  pincode: "",
  country: "India",
};

/** Same rules as the server (it checks them again). Returns an error message or "". */
export const validateAddress = (a) => {
  if (!a.fullName.trim()) return "Enter the full name";
  if (!/^[6-9][0-9]{9}$/.test(a.phone)) return "Enter a valid 10 digit Indian mobile number";
  if (!a.house.trim()) return "Enter the house / door number";
  if (!a.street.trim()) return "Enter the street";
  if (!a.area.trim()) return "Enter the area / locality";
  if (!a.city.trim()) return "Enter the city";
  if (!a.district.trim()) return "Enter the district";
  if (!a.state) return "Select the state";
  if (!/^[1-9][0-9]{5}$/.test(a.pincode)) return "Enter a valid 6 digit pincode";
  return "";
};

/**
 * Accepts 9876543210, +91 98765 43210, 919876543210 or 09876543210 and returns the 10 digits, or null.
 * Mirrors the server rule (Msg91Service.normalizeIndianMobile) so the form and the API agree.
 */
export const normalizeMobile = (raw) => {
  if (raw === null || raw === undefined) return null;
  let digits = String(raw).replace(/[\s\-()]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return /^[6-9][0-9]{9}$/.test(digits) ? digits : null;
};
