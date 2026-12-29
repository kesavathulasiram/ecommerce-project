# API (base `/api`)
Auth: `Authorization: Bearer <accessToken>`; refresh via HttpOnly cookie. Errors: `{message, errors}`; `errors.code` e.g. `EMAIL_NOT_VERIFIED`.

## Public
GET `/health`, `/products/browse|categories|search|category|{id}`, `/coupons/public`, `/payments/config`, `/otp/config`, `/products/{id}/reviews`
POST `/register`, `/login`, `/auth/refresh`, `/auth/logout`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/forgot-password`, `/auth/reset-password`, `/contact`, `/payments/razorpay/webhook` (HMAC signed)

## Customer
`/auth/me`, PUT `/users/me/password`, PUT `/users/me/phone`
`/cart/my` GET; `/cart/{id}` PUT DELETE; `/wishlist/ids|{productId}`
`/addresses` GET POST; `/addresses/{id}` PUT DELETE; POST `/addresses/validate`; GET `/geocode/reverse?lat=&lon=`
POST `/orders/quote`, `/orders` (COD|ONLINE), GET `/orders/my`, `/orders/detail/{id}`, PUT `/orders/cancel/{id}`
POST `/payments/razorpay/order`, `/payments/razorpay/verify`
POST `/coupons/apply`; POST `/returns`, GET `/returns/my`
GET `/notifications`, `/notifications/unread-count`; PUT `/notifications/read-all`, `/{id}/read`
GET/POST `/support/tickets`, POST `/support/tickets/{id}/reply`

## Admin (role ADMIN)
`/dashboard`, `/admin/inventory` GET, PUT `/{productId}`, `/admin/inventory/log`, `/admin/categories` GET, PUT `/rename`, `/admin/customers`, `/admin/reports?from=&to=`
`/admin/coupons` GET POST PUT DELETE; `/admin/returns` GET, PUT `/{id}`; PUT `/admin/orders/{id}/refund`; PUT `/orders/{id}/status`
`/admin/support` GET, POST `/{id}/reply`, PUT `/{id}/status`; products POST/PUT/DELETE under `/products`.

## Product images
`POST/PUT /products` accept `images` (array of up to 8 http(s) URLs, first = main image). `image` is kept equal to the first image. Old clients that send only `image` get a one-image gallery. Responses contain both `image` and `images`.

## Admin accounts cannot order
`POST /cart`, `POST /orders/quote` and `POST /orders` return **403** with `errors.code = "ADMIN_CANNOT_ORDER"` for ADMIN accounts.

## Product image upload (admin only, Cloudinary through the backend)
| Method + path | Purpose |
|---|---|
| GET `/admin/products/images/config` | `{enabled, maxFileBytes, allowedTypes}`; `enabled=false` until the Cloudinary env vars are set |
| POST `/admin/products/images` (multipart, field `file`) | Validates the real bytes (JPG/PNG/WebP, max 5 MB), uploads to Cloudinary, returns `{url, publicId}`. 400 wrong type/size, 503 not configured or storage unreachable, 429 too many uploads |
| DELETE `/admin/products/images?publicId=` | Deletes an image that was uploaded but is not used by any product. Refuses ids outside the shop folder (400) and ids in use (409) |

`POST/PUT /products` additionally accept `uploadedImages: [{url, publicId}]` (max 8). The server only records an entry when it is in this shop's Cloudinary account and folder and its URL is in `images`. Responses include `imageAssets: [{url, publicId}]`. Images dropped from a product (or the whole product) are deleted from Cloudinary after the save succeeds.

## Sign in with a mobile number

`POST /api/login/phone` — public. Signs in with a verified Indian mobile number and password. The rules match `POST /api/login` (attempt limits, password check, verified email), and it returns the same body and sets the same refresh cookie.

Request:

```json
{ "phone": "9876543210", "password": "your-password" }
```

The number may also be written as `+91 98765 43210`, `919876543210` or `09876543210`.

Responses:

| Status | Meaning |
| --- | --- |
| 200 | Signed in. Body contains the access token and user, as for `/api/login`. |
| 400 | The mobile number is not a valid 10-digit Indian mobile number. |
| 401 | Wrong mobile number or password. Only numbers verified with an OTP can sign in. |
| 403 | Email not verified (`errors.code = EMAIL_NOT_VERIFIED`). |
| 429 | Too many failed attempts. Try again in 15 minutes. |

## Google Sign-In and mobile OTP (sign-up, sign-in, account methods)

Every endpoint below is public except the two `/profile` ones, which need the normal access token. The response
body of the sign-in endpoints is the same as `POST /api/login`, and each one sets the same refresh cookie.

| Method and path | What it does | Body |
| --- | --- | --- |
| `POST /api/auth/google` | Google sign-in and sign-up. Signs in a known Google account, links Google to an account whose email is already verified, or creates a new verified account. | `{ "credential": "<Google ID token>", "phone": "9876543210" (optional), "otpToken": "<MSG91 token>" (optional, needed with phone) }` |
| `POST /api/register/mobile` | Sign-up with a mobile number verified by OTP. Returns 201 and signs in. | `{ "name", "phone", "otpToken", "password" (optional), "email" (optional, verified later) }` |
| `POST /api/login/phone/otp` | Sign-in with a mobile number verified by OTP. | `{ "phone", "otpToken" }` |
| `POST /api/profile/google` (auth) | Adds Google to the signed-in account. Google's verified email can confirm the account email. | `{ "credential": "<Google ID token>" }` |
| `GET /api/profile/verification` (auth) | Email, mobile and Google status, as the server records them. | none |

Rules that apply to all of them:

- **One verified method is enough.** An account is verified when its email is verified (by link or by Google) or its mobile number is verified by OTP. Both are not required.
- **Google tokens are verified on the server** against Google's published keys. The issuer, the audience (`GOOGLE_CLIENT_ID`), the expiry and `email_verified` are checked. A forged, expired or unverified-email token returns 401.
- **OTPs are verified on the server with MSG91.** A wrong, expired, or belongs-to-another-number OTP returns 400. A used OTP is rejected, because each verification can be spent once.
- **No duplicates.** A mobile number or email that already belongs to an account returns 409, and nothing is created. A Google account that is already linked signs in to its existing account.
- **Unverified accounts are protected.** Google sign-in never takes over an account whose email was not verified. That case returns 409 with instructions.
- **Email and password login** (`POST /api/login`) and mobile-number password login (`POST /api/login/phone`) work for any verified account. Accounts created with Google or OTP have no password until one is set, so those can only use Google or OTP.

Error codes: `EMAIL_NOT_VERIFIED` (403) is still returned when an account has no verified method yet.

## Removed: password sign-in, sign-up and reset

These endpoints now answer **410 Gone** with `code: "PASSWORD_AUTH_REMOVED"` and do nothing else:

- `POST /api/register` (email and password sign-up)
- `POST /api/login` (email and password sign-in)
- `POST /api/login/phone` (mobile number and password sign-in)
- `POST /api/auth/forgot-password` and `POST /api/auth/reset-password`
- `PUT /api/profile/password` (change password)

Use `POST /api/auth/google`, `POST /api/register/mobile` and `POST /api/login/phone/otp` instead.
