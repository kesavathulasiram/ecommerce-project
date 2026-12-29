import API from "./api.js";
import { clearSession, getUser, setSession } from "./session.js";

/** POST /api/auth/google -> signs in, or creates the account, from a Google ID token. Optional phone + OTP token too. */
export const signInWithGoogle = async ({ credential, phone = "", otpToken = "" }) => {
  const body = { credential };
  if (phone && otpToken) {
    body.phone = phone;
    body.otpToken = otpToken;
  }
  const response = await API.post("/auth/google", body);
  setSession(response.data);
  return response.data.user;
};

/** POST /api/register/mobile -> creates a verified account from a mobile OTP, then signs in. */
export const registerWithMobile = async ({ name, phone, otpToken, password = "", email = "" }) => {
  const body = { name: name.trim(), phone, otpToken };
  if (password) body.password = password;
  if (email.trim()) body.email = email.trim();
  const response = await API.post("/register/mobile", body);
  setSession(response.data);
  return response.data.user;
};

/** POST /api/login/phone/otp -> signs in with a mobile number verified by OTP. */
export const loginWithPhoneOtp = async (phone, otpToken) => {
  const response = await API.post("/login/phone/otp", { phone, otpToken });
  setSession(response.data);
  return response.data.user;
};

/** POST /api/profile/google -> adds Google to the signed-in account. */
export const linkGoogleAccount = async (credential) => {
  const response = await API.post("/profile/google", { credential });
  return response.data;
};

/** GET /api/profile/verification -> email, mobile and Google status as the server records them. */
export const fetchVerificationStatus = async () => {
  const response = await API.get("/profile/verification");
  return response.data;
};

/** Revokes the refresh token on the server, then clears the local session even if the call fails. */
export const logout = async () => {
  try {
    await API.post("/auth/logout");
  } catch {
    // Offline or already expired: still sign the user out locally.
  } finally {
    clearSession();
  }
};

export { getUser };
