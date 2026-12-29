# SKP Shopping - Frontend

React 19 + Vite storefront and admin screens. It talks to the Spring Boot backend in `../SKP-Shopping-Backend`.
Full step-by-step instructions are in `../LOCAL-SETUP-GUIDE.md`.

## Quick start (PowerShell, from this folder)

```powershell
Copy-Item .env.example .env      # then check VITE_API_URL
npm install
npm run dev                      # opens http://localhost:5173
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run lint` | ESLint |
| `npm test` | 16 tests: login/token-refresh layer (built-in mock server) and utilities; no backend needed |
| `npm run preview` | Serves the production build locally |

## Configuration

`VITE_API_URL` (backend address including `/api`). It is baked in at build time; on Render set it in the static
site's Environment tab and redeploy.

## How login works here

The short-lived access token is kept in memory only. The refresh token is an HttpOnly cookie set by the backend. After a
page reload the app silently asks `/api/auth/refresh` for a new token. Only `{id, name, email, role}` is stored in
`localStorage`, for display. The server enforces every permission.

## Folder map

- `src/services/` api client (token + auto-refresh), session state, auth helpers
- `src/hooks/` `useApi` (data loading), `useUser`
- `src/context/WishlistContext.jsx` wishlist state shared by all product cards
- `src/pages/` Home, ProductDetails, Cart, Checkout, Orders, OrderDetails, Wishlist, Profile, Login, Register and the admin pages
- `tests/` automated tests
