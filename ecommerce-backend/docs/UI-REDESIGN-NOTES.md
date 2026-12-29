# SKP Shopping - release notes (v11)

The package contains the complete frontend and backend. Existing accounts, orders, carts, wishlists and addresses are
kept.

## Login and registration: Google and mobile OTP only

- **Login** shows **Continue with Google** first, then mobile number + OTP. There are no email or password fields,
  no "Use password" option and no "Forgot password" link.
- **Registration** shows **Continue with Google** and mobile number + OTP (with the full name). It asks for no
  password and no email.
- Only one verification is needed. A verified Google account or a verified mobile number is enough.
- The forgot-password, reset-password and change-password screens are removed. Their old links go to the login page.
- The backend stops accepting email and password sign-in, sign-up and reset. Those endpoints answer 410 Gone.
- Existing accounts that had a password can sign in with Google (same email) or with their verified mobile number.
  See `AUTHENTICATION-GUIDE.md`.

## Homepage

- **Discover Our Collection** categories are smaller and more compact: about 76px tiles on desktop, four per row on
  tablets and phones, and no label is cut off, down to 320px.
- **Search icon:** the 🔎 emoji is replaced everywhere by a gold, glowing SVG magnifier. It tilts on hover, pulses
  once on focus and gives a gold ripple when pressed. The navbar search has a proper search button.
- Search and category filtering work as before.

## How it was checked

- Frontend: lint, 32 unit tests and the production build pass.
- Browser scenarios: 67 of 67 pass. They cover Google and OTP sign-in and sign-up, invalid and forged Google tokens,
  incorrect and reused OTPs, duplicate accounts, the removed password screens, the profile, search with its icon
  animations, compact categories, and layouts at 320, 390, 820 and 1440 px.
- The full shopping journeys and the 51-route overflow and error harness still pass.
- Backend: every Java file parses with a Java grammar. The updated integration suite and the new unit tests are
  written but were not run.

## Not verified

- **The backend was not compiled or run.** Maven cannot reach its package repository from the build environment. Run
  `./mvnw test` and try Google sign-in and an OTP sign-in once with real credentials.
- **Real Google and real MSG91 were not called.** The browser tests use stubs for both.
- **Browsers:** Chromium only.

## Running locally

See `AUTHENTICATION-GUIDE.md` for Google setup, and `LOCAL-SETUP-GUIDE.md` for everything else.
