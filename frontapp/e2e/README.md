# End-to-end and static checks

These scripts were run in the build environment (Chromium through Playwright). They use a **test backend**
(`shop_mock.py`) that stands in for the real API, so no real Google, MSG91, MongoDB or payment service is contacted.

## Setup (once)

```
npm ci
pip install playwright
python -m playwright install chromium
```

## Run

Build the test configuration first (it shows the Google button with a placeholder client ID):

```
VITE_GOOGLE_CLIENT_ID=test-client.apps.googleusercontent.com npm run build
npx vite preview --port 4173 --strictPort      # leave running, in another terminal
```

Then, from this folder's parent (`SKP-Shopping-Frontend`):

```
python e2e/flows4.py              # sign-in, sign-up, search, categories, layouts (expects 75 checks)
python e2e/interact.py            # shopping journeys: cart, wishlist, addresses, checkout, orders, reviews, admin
python e2e/harness.py             # every route at three widths: overflow and console errors (51 checks)
```

For the unconfigured-Google message, build **without** `VITE_GOOGLE_CLIENT_ID` (`npm run build`), start the preview
again, and run:

```
python e2e/google_unconfigured.py # expects 15 checks
```

Static contract check (no browser; needs the backend folder beside this one):

```
python e2e/contract_check.py
```

Screenshots and logs are written to `e2e-output/` (created automatically; not part of the package).
