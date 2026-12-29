# Requirement status (honest) - v3
IMPL = code written. FE-CHECKED = frontend lint/tests/build/browser layout checks passed. BE = backend code written but NEVER compiled or run (Maven blocked here). LIVE = needs your credentials, untested.

## v3: Direct product image upload (Cloudinary)
| # | Requirement | Status |
|---|---|---|
| 1 | Cloudinary for image storage | IMPL (backend REST calls with signed requests, no extra dependency). Live: NOT tested, needs your keys |
| 2 | Admin uploads from computer or phone | IMPL, tested in browser with a mock backend (file picker, drag and drop, "Take photo" camera button) |
| 3 | Multiple images per product | IMPL (max 8), BE + FE |
| 4 | Previews before upload | IMPL, verified: previews are local blobs, nothing sent until "Upload" |
| 5 | Admin selects main image | IMPL, verified (Make main; first image = main; `image` field kept equal) |
| 6 | Delete and replace | IMPL, verified in the browser flow; server deletes dropped images from Cloudinary after Save (BE logic verified with extracted-source harness; live not tested) |
| 7 | Responsive gallery on product page | IMPL, verified at 360/768/1280/1920 px |
| 8 | Thumbnails + larger main image | IMPL, verified (also keyboard and swipe) |
| 9 | Validate types, sizes, upload errors | IMPL on client and server (real bytes, 5 MB, JPG/PNG/WebP); verified in browser; server logic verified by harness; JUnit not run |
| 10 | Secure upload/deletion via backend | IMPL: admin-only, rate limited, delete only inside the shop folder and only unused images, signed requests |
| 11 | URLs and public IDs in MongoDB | IMPL (`imageAssets` on the product). Not run against MongoDB |
| 12 | Credentials only in env vars | IMPL: 3 backend variables, none in frontend or Git; secret never sent to the browser |
| 13 | Existing products, URLs, APIs preserved | IMPL: old `image`/`images` still work, old products load with no migration, link entry kept, CRUD tests written. Backend not run |
| 14 | Responsive admin and customer UI | IMPL, verified at 360/768/1280 px |

Limits: only JPG, PNG, WebP (no GIF/SVG/HEIC); max 8 images and 5 MB each; an upload abandoned by closing the browser mid-edit can remain in the Cloudinary folder until you delete it there.

## The seven items requested after the first ZIP (v2, unchanged)
| # | Item | Status |
|---|---|---|
| 1 | Product image gallery: multiple images, thumbnails, switching, admin image management | IMPL. FE-CHECKED: thumbnails, next/previous and wrap-around verified in a real browser (mock API); 4 util tests pass. BE: images list (max 8, http(s) only, first = main image, legacy `image` kept); unit + integration tests written, NOT run. Images are added by URL: there is no file upload because the project has no file storage |
| 2 | Home page coupon banner from the backend with working actions | IMPL. FE-CHECKED: 2 offers rendered from mock `/api/coupons/public`; Copy code, Shop now, Apply at checkout (`/checkout?coupon=CODE` pre-fills the box). BE endpoint existed; integration test written, NOT run |
| 3 | Admin accounts cannot place orders (frontend and backend) | IMPL. Frontend: route guards redirect admins away from cart/checkout, cart link hidden, add-to-cart alert, in-page notice. Backend: `/cart` add, `/orders/quote`, `/orders` return 403 `ADMIN_CANNOT_ORDER`. Integration test written, NOT run |
| 4 | Policy pages with proper content | IMPL: About, Privacy, Terms, Shipping, Return/Refund, written for SKP SHOPPING and matching the real backend rules. **Needs your approval**: see below |
| 5 | MSG91 official endpoint, no guessing | IMPL. Endpoint confirmed from MSG91 documentation sources (below). Reply now must have `type=success`, not `code=201`, and `message` (verified number) must equal the registered number, else rejected. 3 unit tests written, NOT run. Live OTP: LIVE |
| 6 | Backend build, unit and integration tests | **BLOCKED.** Not compiled, not run. Exact errors and Windows commands in TESTING-REPORT.md |
| 7 | Real frontend + backend integration testing | **Not possible here** (backend cannot run). Done instead: static contract check (76/76 calls match a route) and browser tests against a mock API. Needs you: run the backend and walk the checklist in TESTING-REPORT.md |

## Policy items that need YOUR approval
Business details (set `VITE_BUSINESS_*` in the frontend env): registered name, address, support email and phone, GSTIN, Grievance Officer name and email, court/city for disputes. Policy decisions: data retention periods, delivery time estimate, delivery charges / free-delivery threshold, refund timeline (5 to 7 working days proposed), items excluded from returns, who pays return shipping, COD refund method, limitation of liability, governing law. Have a lawyer review for the Digital Personal Data Protection Act 2023, the IT Act 2000 and the Consumer Protection (E-Commerce) Rules 2020. Until `VITE_POLICIES_APPROVED=true` every page shows a Draft banner and highlighted markers.

## MSG91 endpoint: sources
MSG91 docs "OTP Widget" (docs.msg91.com/otp-widget) lists "Verify Access Token" as a POST API with the Authkey and the JWT access-token. The exact URL and fields come from the API-reference mirror and MSG91's own Ruby client: `POST https://control.msg91.com/api/v5/widget/verifyAccessToken`, body field `access-token`, success `type: "success"`, `message` = verified identifier, failure when `type` is `error` or `code` is `201` even with HTTP 200. MSG91's own docs page itself only showed the link, so confirm once in your MSG91 panel and with one real OTP.

## Everything else (unchanged from before)
| Requirement | Status |
|---|---|
| SKP branding, theme | IMPL, FE-CHECKED |
| Register/login, JWT + refresh cookie, roles, BCrypt | IMPL, BE |
| Email verification, forgot/reset, Gmail HTML mails | IMPL, BE, LIVE |
| Product list/search/filter/sort/pagination/details/reviews, cart, wishlist | IMPL |
| Addresses, validation, current-location autofill | IMPL, BE, LIVE (geolocation) |
| Coupons, server-side pricing | IMPL, BE |
| COD + Razorpay test payments, signature/webhook, refunds | IMPL, BE, LIVE |
| Orders, cancel, stock restore, returns/replacements, refunds | IMPL, BE |
| Notifications, support tickets, contact form | IMPL, BE |
| Admin dashboard, inventory/alerts, orders, coupons, returns, customers, support, reports | IMPL, FE-CHECKED, BE |
| Rate limiting, CORS, validation | IMPL, BE |

Remaining limits: no file upload for images (URLs only), no Live-mode payments, Razorpay auto-capture must be on.
