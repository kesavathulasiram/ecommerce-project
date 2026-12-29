
/**
 * Google Sign-In using Google Identity Services.
 * Initializes Google only once and keeps the latest credential callback.
 */

export const GOOGLE_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID || ""
).trim();

const SCRIPT_URL = "https://accounts.google.com/gsi/client";

let loading = null;
let initialized = false;
let credentialHandler = null;

export const googleConfigured = () => GOOGLE_CLIENT_ID.length > 0;

export const loadGoogleScript = () => {
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }

  if (!loading) {
    loading = new Promise((resolve, reject) => {
      let script = document.querySelector(`script[src="${SCRIPT_URL}"]`);

      if (script) {
        script.addEventListener("load", resolve, { once: true });
        script.addEventListener("error", () => {
          loading = null;
          reject(new Error("Could not load Google Sign-In."));
        }, { once: true });
        return;
      }

      script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        loading = null;
        reject(new Error("Could not load Google Sign-In. Check your internet connection."));
      };

      document.head.appendChild(script);
    });
  }

  return loading;
};

export const renderGoogleButton = async (
  container,
  onCredential,
  { text = "continue_with" } = {}
) => {
  await loadGoogleScript();

  const gsi = window.google?.accounts?.id;

  if (!gsi) {
    throw new Error("Google Sign-In did not start. Please reload the page.");
  }

  credentialHandler = onCredential;

  if (!initialized) {
    gsi.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: (response) => {
        if (response?.credential) {
          credentialHandler?.(response.credential);
        }
      },
      ux_mode: "popup",
      auto_select: false,
      cancel_on_tap_outside: true
    });

    initialized = true;
  }

  if (!container || !container.isConnected) return;

  container.innerHTML = "";

  const measured = Math.round(
    container.getBoundingClientRect().width
  );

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
