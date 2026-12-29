# SKP SHOPPING

Full-stack e-commerce site: React 19 + Vite frontend (`SKP-Shopping-Frontend/`) and Spring Boot 4.1 / Java 26 / MongoDB Atlas backend (`SKP-Shopping-Backend/`).
Based on https://github.com/kesavathulasiram/ecommerce-project (backend there is `ecommerce-backend/`, frontend `frontapp/`). Your existing database, users and BCrypt hashes are kept: no collection is dropped or migrated destructively; new fields are optional and old users count as email-verified.

## READ THIS FIRST: what has and has not been verified
| Area | State |
|---|---|
| Frontend lint, 24 unit tests, production build | Executed and passed (see TESTING-REPORT.md) |
| Image upload/preview/replace/delete and gallery in a real browser, against a MOCK backend (124 checks) | Executed, passed |
| **Live upload to a real Cloudinary account** | **NOT tested**: no Cloudinary credentials here. See LOCAL-SETUP-GUIDE.md section 9 |
| Frontend layout at 360 / 768 / 1280 px, gallery switching, offers banner (mocked API, real browser) | Executed, passed |
| Static contract check: all 79 distinct frontend API calls match a backend route + method | Executed, passed |
| **Backend compile, unit tests, integration tests** | **NOT executed.** Maven Central is blocked in the build sandbox (HTTP 403 on every Maven mirror). Run `.\mvnw.cmd clean package` on your PC and send back any error |
| Gmail, MSG91, Razorpay, Nominatim, MongoDB Atlas | Fully implemented, **not tested live**: no credentials were available |
| Policy pages | Written, but they are a DRAFT that needs your approval and a lawyer's review (banner on each page lists what) |

## Features
Customer: register with email verification (and optional mobile OTP), login/logout, forgot/reset password, products with search/filter/sort/pagination, multi-image gallery (thumbnails, swipe, keyboard, optimized Cloudinary images), details, reviews, cart, wishlist, saved addresses, "Use my current location" at checkout (only on button click, manual entry always works), home-page coupon offers (copy code, shop now, apply at checkout), coupons, COD or Razorpay (test mode), order history/tracking/cancel, return/replacement requests (7 days after delivery), refund status, notifications, support tickets, profile, Contact/About/Privacy/Terms/Shipping/Return pages.
Admin (admin accounts cannot place orders: blocked in the UI and by the API): dashboard, products with direct image upload (Cloudinary: previews, main image, replace, delete) or image links, categories, inventory + low-stock alerts, orders and status, coupons, returns/refunds, customers, support tickets, sales reports (real order data only).
Security: JWT (15 min) + rotating HttpOnly refresh cookie, roles, BCrypt, validation, CORS, rate limits, server-side prices, Razorpay signature + webhook verification, single-use email/OTP tokens.

## Documents
- `LOCAL-SETUP-GUIDE.md` Windows 11 step by step, plus Gmail, MSG91, Razorpay, location setup
- `DEPLOYMENT-GUIDE.md` Render backend + frontend, environment variables
- `API-DOCUMENTATION.md` endpoints
- `TESTING-REPORT.md` what ran, what did not
- `REQUIREMENTS-STATUS.md` requirement by requirement
- `TROUBLESHOOTING.md`

## Product images (Cloudinary)
Admins can upload product pictures straight from a computer or phone. Setup (3 environment variables on the backend only) is in `LOCAL-SETUP-GUIDE.md` section 9 and `SKP-Shopping-Backend/.env.example`. Without the keys everything else works and the form falls back to image links.
