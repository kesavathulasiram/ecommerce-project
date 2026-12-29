/**
 * Browser side of the MSG91 OTP widget (https://docs.msg91.com/otp-widget). The widget script talks to MSG91
 * directly: MSG91 sends the SMS and checks the code, then hands us an access token. Our backend re-checks that
 * token with the secret AuthKey (the AuthKey never reaches the browser).
 */

let loading = null;

export const loadWidget = (config) => {
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = config.scriptUrl;
      script.async = true;

      script.onload = () => {
        try {
          window.initSendOTP({
            widgetId: config.widgetId,
            tokenAuth: config.tokenAuth,
            exposeMethods: true,
            success: () => {},
            failure: () => {},
          });
          resolve();
        } catch {
          loading = null;
          reject(new Error("The OTP service could not start. Please reload the page."));
        }
      };

      script.onerror = () => {
        loading = null;
        reject(new Error("Could not load the OTP service. Check your internet connection."));
      };

      document.body.appendChild(script);
    });
  }

  return loading;
};

const asError = (failure, fallback) =>
  new Error((typeof failure === "string" ? failure : failure?.message) || fallback);

export const sendOtp = (identifier) =>
  new Promise((resolve, reject) => {
    if (typeof window.sendOtp !== "function") {
      reject(new Error("The OTP service is not ready yet. Please try again."));
      return;
    }
    window.sendOtp(identifier, (data) => resolve(data), (error) => reject(asError(error, "Could not send the OTP")));
  });

export const verifyOtp = (otp, reqId) =>
  new Promise((resolve, reject) => {
    if (typeof window.verifyOtp !== "function") {
      reject(new Error("The OTP service is not ready yet. Please try again."));
      return;
    }
    window.verifyOtp(otp, (data) => resolve(data), (error) => reject(asError(error, "Wrong or expired OTP")), reqId);
  });

export const retryOtp = (reqId) =>
  new Promise((resolve, reject) => {
    if (typeof window.retryOtp !== "function") {
      reject(new Error("The OTP service is not ready yet. Please try again."));
      return;
    }
    window.retryOtp(undefined, (data) => resolve(data), (error) => reject(asError(error, "Could not resend the OTP")), reqId);
  });
