# Local setup on Windows 11 (beginner friendly)

## 1. Install tools
1. **JDK 26**: https://jdk.java.net/ (or Temurin/Oracle). Unzip, set `JAVA_HOME` to the folder, add `%JAVA_HOME%\bin` to PATH. Check: `java -version` shows 26.
2. **Maven**: not needed separately; the project has `mvnw.cmd` (Maven wrapper). It downloads Maven itself and needs internet access to Maven Central.
3. **Node.js LTS** (22 or newer): https://nodejs.org. Check: `node -v`, `npm -v`.
4. **IntelliJ IDEA Community** (backend) and **VS Code** (frontend).
5. **MongoDB**: either your Atlas cluster (recommended) or MongoDB Community on localhost.

## 2. MongoDB Atlas
Atlas > Database > Connect > Drivers > copy the `mongodb+srv://...` string. Put your password in it (URL-encode special characters). Network Access: add your current IP (or 0.0.0.0/0 for testing only). Keep the database name `ecommerce_db` so existing data is used.

## 3. Backend (first build, do this before anything else)
Open PowerShell in `SKP-Shopping-Backend`:
```powershell
$env:MONGODB_URI="mongodb+srv://USER:PASS@CLUSTER.mongodb.net/ecommerce_db?retryWrites=true&w=majority"
$env:JWT_SECRET="paste-48-random-characters-here-................"
$env:EMAIL_VERIFICATION_REQUIRED="false"   # until Gmail is configured
.\mvnw.cmd clean package -DskipTests       # step A: does it compile?
.\mvnw.cmd test                            # step B: unit tests (integration tests skip themselves without TEST_MONGODB_URI)
.\mvnw.cmd spring-boot:run                 # step C: start on http://localhost:8080
```
Check http://localhost:8080/api/health. **If step A fails, copy the full error text and send it back; the backend code was never compiled in my sandbox.**

Integration tests (optional, uses a throwaway DB, never `ecommerce_db`):
```powershell
$env:TEST_MONGODB_URI="mongodb://localhost:27017"   # or an Atlas URI of a separate test cluster
.\mvnw.cmd test
```
They force database `ecommerce_test` and drop it afterwards.

In IntelliJ: open the folder, let it import Maven, run `EcommerceBackendApplication`, set variables in Run > Edit Configurations.

## 4. Frontend
```powershell
cd SKP-Shopping-Frontend
copy .env.example .env
npm ci
npm run dev      # http://localhost:5173
npm run lint; npm test; npm run build
```

## 5. Make an admin
Set `ADMIN_EMAIL` (an existing account is only promoted; password untouched) then restart the backend. Remove the variable afterwards if you wish.

## 6. Gmail SMTP
1. Google Account > Security > turn on 2-Step Verification.
2. Security > App passwords > create one named "SKP". Copy the 16 characters.
3. Set `MAIL_USERNAME`, `MAIL_PASSWORD` (the app password), `MAIL_FROM`, and `EMAIL_VERIFICATION_REQUIRED=true`. Never paste these into chat or source.
4. Register a new user; the verification email should arrive. Gmail limits about 500 mails/day.

## 7. MSG91 mobile OTP
1. Create an MSG91 account and complete its India SMS requirements (KYC / DLT) with MSG91.
2. OTP > Widget: create a widget, copy **Widget ID** and **tokenAuth**; copy your **AuthKey** from MSG91's API/authkey page.
3. Set `MSG91_AUTHKEY`, `MSG91_WIDGET_ID`, `MSG91_TOKEN_AUTH`.
4. The server verification endpoint is the one in MSG91's documentation (Verify Access Token API): `POST https://control.msg91.com/api/v5/widget/verifyAccessToken`, JSON body `{"access-token": "<token>"}`, `authkey` header. It is already the default; `MSG91_VERIFY_URL` only exists in case MSG91 changes it. The reply's `type` must be `success` (and `code` not `201`), and its `message` is the verified mobile number, which must equal the number being registered.
5. Set `PHONE_VERIFICATION_REQUIRED=true` only after one real OTP test works end to end. Expiry/retry limits are widget settings in MSG91.

## 8. Razorpay TEST mode
1. dashboard.razorpay.com, switch to **Test Mode**, Account & Settings > API Keys > Generate. Use `rzp_test_...` keys only. Live mode needs KYC and is intentionally not enabled.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
3. Webhooks > add `https://<your-backend>/api/payments/razorpay/webhook`, events `payment.captured` (and `payment.failed`), choose a secret, set it as `RAZORPAY_WEBHOOK_SECRET`. For localhost use a tunnel such as ngrok.
4. Test cards are in Razorpay's docs (e.g. their test card for success). Keep payment auto-capture on.

## 9. Product images with Cloudinary (direct upload)
1. Sign up at https://cloudinary.com (a free plan exists). Sign in to https://console.cloudinary.com.
2. **Cloud name**: shown on the Dashboard (Product Environment Credentials).
3. **API key and secret**: Settings (gear icon) > API Keys > Generate New API Key. Copy the **API Key** and **API Secret**.
4. Put the three values in environment variables of the BACKEND only:
   - IntelliJ: Run > Edit Configurations > Environment variables: `CLOUDINARY_CLOUD_NAME=...;CLOUDINARY_API_KEY=...;CLOUDINARY_API_SECRET=...`
   - PowerShell: `$env:CLOUDINARY_CLOUD_NAME="..."` (same for the other two) before `.\mvnw.cmd spring-boot:run`
   - Render: backend service > Environment.
5. Restart the backend. Sign in as admin > Products > Add/Edit Product: the "Product images" box now shows "Drag pictures here / Choose images / Take photo". Without the keys it says direct upload is not set up and only image links work.
6. How it works: the browser sends the picture to YOUR backend (admin login required); the backend checks the real file type (JPG, PNG, WebP) and size (max 5 MB), signs the request with the secret and uploads to Cloudinary into the folder `skp-shopping/products`. The product stores each image's URL and Cloudinary public id in MongoDB. When you remove or replace an image and save, the backend deletes the old file from Cloudinary.
7. Never share the API secret in chat, screenshots or Git. If it leaks, open Settings > API Keys in Cloudinary and generate a new key, delete the old one, and update the environment variable.
8. Pictures you upload and then cancel are deleted again automatically. If the browser is closed in the middle of editing, an unsaved upload can stay in the Cloudinary Media Library (folder `skp-shopping/products`); you can delete it there.

## 10. Current location
Checkout > "Use my current location" asks the browser for permission only when clicked, reads the position once, and the backend (`/api/geocode/reverse`, OpenStreetMap Nominatim) turns it into an address you can edit. Coordinates are not stored or logged. Set `GEOCODE_USER_AGENT` with your contact email (Nominatim policy). Browsers allow geolocation only on https or localhost. If denied, type the address manually.
