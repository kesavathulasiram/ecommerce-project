/*
 * Business details shown on the policy and contact pages. They are YOURS to provide, so they are read from
 * build-time environment variables (see .env.example). Anything left empty is shown on the policy pages as a
 * highlighted "needs your approval" marker instead of an invented value.
 */
const env = import.meta.env;

export const BUSINESS = {
  legalName: env.VITE_BUSINESS_NAME || "",
  address: env.VITE_BUSINESS_ADDRESS || "",
  email: env.VITE_BUSINESS_EMAIL || "",
  phone: env.VITE_BUSINESS_PHONE || "",
  gstin: env.VITE_BUSINESS_GSTIN || "",
  grievanceName: env.VITE_GRIEVANCE_OFFICER_NAME || "",
  grievanceEmail: env.VITE_GRIEVANCE_OFFICER_EMAIL || "",
  jurisdiction: env.VITE_LEGAL_JURISDICTION || "",
};

/** Set VITE_POLICIES_APPROVED=true only after the owner (and ideally a lawyer) has approved the policy text. */
export const POLICIES_APPROVED = env.VITE_POLICIES_APPROVED === "true";

export const BUSINESS_LABELS = {
  legalName: "Registered business name",
  address: "Registered business address",
  email: "Support email address",
  phone: "Support phone number",
  gstin: "GSTIN (if registered)",
  grievanceName: "Grievance Officer name",
  grievanceEmail: "Grievance Officer email",
  jurisdiction: "Courts / city for legal disputes",
};
