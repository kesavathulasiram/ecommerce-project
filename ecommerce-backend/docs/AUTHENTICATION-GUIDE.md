# Authentication guide: Google Sign-In and mobile OTP

SKP Shopping has **no passwords**. Customers create an account and sign in in one of two ways:

1. **Continue with Google.** One click. Google confirms the Gmail address.
2. **Mobile number + OTP.** The number is verified by a one-time code sent by SMS (MSG91).

One successful verification is enough. You never need to create or remember a password.

## 1. Set up Google Sign-In (once)

1. Open the Google Cloud console: https://console.cloud.google.com/apis/credentials
2. Create an **OAuth client ID**, application type **Web application**.
3. Under **Authorized JavaScript origins**, add the address of the website (for example `https://www.yourshop.in`, and `http://localhost:5173` for testing).
4. Copy the client ID (it ends in `.apps.googleusercontent.com`).
5. Put the same value in two places:
   - Backend environment: `GOOGLE_CLIENT_ID=<client id>`
   - Frontend environment (`SKP-Shopping-Frontend/.env`): `VITE_GOOGLE_CLIENT_ID=<client id>`
6. Restart the backend, and rebuild the frontend (`npm run build`). Vite reads `VITE_` values at build time.

If `GOOGLE_CLIENT_ID` is empty, Google sign-in is refused with a clear message, and the website shows a note in place of the button.

## 2. Mobile OTP (MSG91)

Mobile OTP uses the MSG91 widget settings (`MSG91_AUTHKEY`, `MSG91_WIDGET_ID`, `MSG91_TOKEN_AUTH`). The server checks every OTP with MSG91 before it creates or signs in an account.

## 3. Existing accounts

- **Accounts with a verified email** (including accounts created with a password before this change): sign in with Google using that same email. The Google account is linked and the account keeps its orders, cart, wishlist and addresses.
- **Accounts with a verified mobile number:** sign in with OTP on that number.
- **Accounts with an unverified email and no verified mobile:** sign in with Google using that email. Google proves the address, so the account is linked and verified.
- **Accounts whose mobile number was verified by OTP and whose email is not verified:** Google sign-in is refused, so the mobile owner is protected. Sign in with OTP first, then link Google from **Account settings > Sign-in methods**.

Stored password hashes are kept but are no longer used.

## 4. Admin accounts

The admin account is created or promoted by `ADMIN_EMAIL` (and `ADMIN_PASSWORD`, used only to create it). Admins sign in the same way as everyone else:

- Sign in with **Continue with Google** using the Gmail (or Google Workspace) address set in `ADMIN_EMAIL`, or
- Sign in with OTP on the mobile number verified on that admin account.

Make sure one of these works before you remove the bootstrap password from the server.

## 5. How the checks work

| Check | Where | What is rejected |
| --- | --- | --- |
| Google ID token | Backend, against Google's signing keys | Forged, expired, wrong-audience, wrong-issuer or unverified-email tokens (401) |
| Mobile OTP | Backend, against MSG91 | Incorrect, expired, wrong-number or already-used OTPs (400) |
| Duplicate account | Backend, before anything is saved | A mobile number or email that already has an account (409) |
| Unverified takeover | Backend | Google sign-in to an account whose mobile was verified by OTP and whose email is unverified (409) |
| Password sign-in or sign-up | Backend | Removed: `/api/login`, `/api/login/phone`, `/api/register`, forgot and reset password, change password all return 410 |

The browser only passes tokens along. It never decides that an account is verified.

## 6. Testing

- **Website scenarios** (browser tests): Google and mobile OTP sign-in and sign-up, invalid and forged tokens, incorrect and reused OTPs, existing accounts, the removed password screens, profile linking, and layouts at 320, 390, 820 and 1440 px.
- **Backend scenarios** (`src/test/java/ecommerce_backend/service/SocialAuthServiceTest.java` and `ApiIntegrationTest.java`): the same decisions, with repositories and external services mocked. Run them with `./mvnw test`.

Before going live, try each path once with real credentials: Google sign-in, an OTP sign-up on a real number, and an OTP sign-in.
