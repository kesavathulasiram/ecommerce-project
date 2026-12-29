/**
 * Google Sign-In (Google Identity Services, the official library). The button and the sign-in happen inside
 * Google's own script. We receive an ID token (a signed JWT) and send it to the server, which verifies it
 * against Google's published keys. The browser never decides that an account is verified.
 */

export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const SCRIPT_URL = "https://accounts.google.com/gsi/client";
let loading = null;

export const googleConfigured = () => GOOGLE_CLIENT_ID.length > 0;

export const loadGoogleScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();

  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        loading = null;
        reject(new Error("Could not load Google Sign-In. Check your internet connection."));
      };
      document.head.appendChild(script);
    });
  }

  return loading;
};

/** Draws Google's official button in `container` and calls onCredential(idToken) when the visitor signs in. */
export const renderGoogleButton = async (container, onCredential, { text = "continue_with" } = {}) => {
  await loadGoogleScript();

  const gsi = window.google?.accounts?.id;
  if (!gsi) throw new Error("Google Sign-In did not start. Please reload the page.");

  gsi.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: (response) => {
      if (response?.credential) onCredential(response.credential);
    },
    ux_mode: "popup",
    auto_select: false,
    cancel_on_tap_outside: true
  });

  container.innerHTML = "";
  const measured = Math.round(container.getBoundingClientRect().width);
  const width = Math.max(200, Math.min(400, measured || 360));

  gsi.renderButton(container, {
    type: "standard",
    theme: "filled_black",
    size: "large",
    text,
    shape: "pill",
    logo_alignment: "left",
    width
  });
};
