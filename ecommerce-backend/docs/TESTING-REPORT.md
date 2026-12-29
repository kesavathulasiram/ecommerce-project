# Testing report - SKP Shopping v12

This report lists **only what was executed** in the build environment for this package. Results from earlier packages
(for example an older 24-test frontend count, and gallery and image-upload checks) were not re-run here, so they are not
claimed. The scripts described below are in `SKP-Shopping-Frontend/e2e/` so you can run them yourself.

## 1. Results

| Check | How it was run | Result |
|---|---|---|
| Frontend dependencies | `npm ci` (from `package-lock.json`) | Installed, 265 packages, no errors |
| Lint | `npm run lint` | Passed, no errors |
| Unit tests | `npm test` | **32 of 32 passed** (api-session 12, gallery 8, notify 4, utils 4, confirm 2, mobile 2) |
| Production build | `npm run build` (no Google client ID) | Succeeded. Vite prints a chunk-size warning, which is informational |
| Browser: sign-in, sign-up, profile, search, categories, layouts | `e2e/flows4.py` | **75 of 75 passed** |
| Browser: unconfigured Google message | `e2e/google_unconfigured.py` (build without the client ID) | **15 of 15 passed** |
| Browser: shopping journeys | `e2e/interact.py` | Completed with no failed step and no page errors |
| Browser: every route, three widths, overflow and console errors | `e2e/harness.py` | **51 of 51 passed** |
| Static contract, frontend to backend | `e2e/contract_check.py` | 53 distinct frontend API calls, 93 backend routes, **0 calls without a route** |
| Backend syntax | tree-sitter Java grammar over every `.java` file | 135 files, **0 syntax errors**. This is a parse check, not a compile |
| **Backend compile** | `mvn compile` | **NOT executed.** Maven is not installed here and the Maven repositories cannot be reached (section 3) |
| **Backend tests** | `mvn test` | **NOT executed.** 65 test methods are written and not run (section 2) |

Browser checks run against a **test backend** (`e2e/shop_mock.py`) and stubbed Google and MSG91 scripts. They do not
contact Google, MSG91, MongoDB or any payment provider.

The profile page no longer shows the "Account Type" row. Full name, email, the action buttons and name saving are checked, and admin profiles are checked separately.

## 2. Google Sign-In and mobile OTP

**Verified in the browser (stubbed Google and MSG91):**

- Continue with Google signs in and creates accounts. An invalid (forged) token is rejected with a message and nothing is signed in.
- Mobile OTP sign-in: correct OTP signs in; an incorrect OTP is rejected; an unregistered number gets a clear message.
- Mobile OTP sign-up: success with name and verified number; an incorrect OTP is rejected; a number that already has an
  account is refused without creating a duplicate; a reused OTP is refused; with no OTP verified, the create button is
  disabled and the server refuses a request without an OTP.
- Only one verification is needed. Neither the login page nor the registration page asks for a password or an email.
- `/forgot-password` and `/reset-password` redirect to login. The profile has no change-password card.
- Profile: the sign-in methods card shows status, and linking Google confirms.
- With no Google client ID, the message points to Mobile Number + OTP, and the OTP fields still work.
- Login and registration pages fit at 320, 390, 820 and 1440 px; no page has horizontal overflow.

**Backend (written, NOT executed):**

- `SocialAuthServiceTest.java`: 10 tests for verified Google accounts, known Google accounts, the unverified-email
  rules (legacy email-only accounts are linked; accounts whose mobile was verified by OTP are protected), forged tokens,
  Google plus OTP, mobile sign-up success, incorrect or expired OTPs (no account created), duplicate mobile numbers
  (OTP not spent), and OTP sign-in for unknown numbers.
- `ApiIntegrationTest.java`: 24 tests. Its users are now created directly and its tokens issued by `JwtService`, because
  password sign-in no longer exists. Password endpoints are asserted to return 410.
- `UserController`, `AccountController`, `ProfileController`: password sign-in, sign-up, reset and change return 410 Gone.

**Not verified by any run:** real Google token verification and JWKS download; real MSG91 OTP delivery and verification;
real MongoDB behaviour; the admin's Google sign-in on live data.

## 3. Why the backend could not be compiled or tested here

Evidence from this session:

- `java -version`: OpenJDK 21.0.13. The project declares `java.version` 26 in its pom.
- `javac`: not installed. `mvn`: not installed.
- Parent POM: `spring-boot-starter-parent` 4.1.0 (Spring Boot 4, which uses Spring Security 7).
- Cached dependencies: `~/.m2` does not exist; no Spring jars are on the machine.
- Reachability (HTTP status from `curl`): `repo.maven.apache.org` 000, `repo1.maven.org` 000, `repo.spring.io` 000,
  `maven.google.com` 000. Code 000 means no connection.

**Risk to check first:** the Google code uses Spring Security OAuth2 JWT classes (`NimbusJwtDecoder`,
`DelegatingOAuth2TokenValidator`, `JwtTimestampValidator`, `OAuth2TokenValidatorResult`). It was written against the
Spring Security 6 API. It has **not been compiled against Spring Security 7**, which Spring Boot 4.1 uses.

**Run these on a machine that can reach Maven Central (Windows PowerShell, from `SKP-Shopping-Backend`):**

```powershell
java -version                                  # must show 26
$env:GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
.\mvnw.cmd clean package -DskipTests           # 1. compile: send the full output if it fails
.\mvnw.cmd test                                # 2. unit tests (integration tests need MongoDB, see below)
$env:TEST_MONGODB_URI="mongodb://localhost:27017"   # a local or separate test MongoDB, never production
.\mvnw.cmd test                                # 3. integration tests (use and drop database ecommerce_test)
```

## 4. Manual checks still needed

| Item | What to do |
|---|---|
| Google sign-in | Create the OAuth client, add your site to authorised JavaScript origins, set `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID`, sign in once (see `AUTHENTICATION-GUIDE.md`) |
| Mobile OTP | Sign up and sign in once with a real number through MSG91 |
| Admin | Sign in with Google using the `ADMIN_EMAIL` address, or with OTP on that account's verified number |
| Existing data | Start the backend against your real MongoDB and check existing users, orders and products still load |

## 5. Known limitations

- Browser checks use Chromium only.
- In `interact.py`, the profile step shows "Could not load Google Sign-In", because that script does not stub Google and the sandbox has no internet access. This is the expected fallback.
- Vite reports a chunk-size warning during the build. It is not an error.
