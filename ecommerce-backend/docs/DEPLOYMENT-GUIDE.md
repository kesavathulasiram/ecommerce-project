# Deploying to Render (nothing is deployed automatically)

Keep your two existing services. Do not push to GitHub until the local build works.

## Backend (Web Service, Docker, root dir `ecommerce-backend` in your repo)
Replace that folder with `SKP-Shopping-Backend` contents in a branch, then set Environment:
| Variable | Value |
|---|---|
| MONGODB_URI, MONGODB_DATABASE | Atlas string, `ecommerce_db` |
| JWT_SECRET | 32+ random chars |
| CORS_ALLOWED_ORIGINS | `https://ecommerce-frontend-mmki.onrender.com` |
| FRONTEND_URL | same address |
| COOKIE_SECURE / COOKIE_SAMESITE | `true` / `None` (required: the two onrender.com sites are cross-site) |
| MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM | Gmail + App Password |
| EMAIL_VERIFICATION_REQUIRED | `true` once mail works |
| MSG91_AUTHKEY, MSG91_WIDGET_ID, MSG91_TOKEN_AUTH | from MSG91 |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET | test keys |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | from the Cloudinary console (secret stays here, never in the static site) |
| GEOCODE_USER_AGENT | with contact email |
Atlas Network Access must allow Render (0.0.0.0/0 on the free tier). Free Render services sleep; the first request can take about a minute.
Razorpay webhook URL: `https://ecommerce-project-ft9y.onrender.com/api/payments/razorpay/webhook`.

## Frontend (Static Site, root dir `frontapp`)
Build `npm ci && npm run build`, publish `dist`, env `VITE_API_URL=https://ecommerce-project-ft9y.onrender.com/api`.
Add a rewrite rule: `/*` -> `/index.html` (Rewrite) so page refreshes on routes like `/orders/1` work.

## Going live with payments (later)
Needs Razorpay KYC approval and live keys. Not done here; do not swap keys until you have tested end to end in test mode.
