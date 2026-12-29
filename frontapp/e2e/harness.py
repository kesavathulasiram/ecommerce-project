import os as _mk; _mk.makedirs('e2e-output', exist_ok=True)
"""Visual + behaviour QA for the SKP frontend. The backend is mocked here (test-only); nothing in the
deliverable depends on this file."""
import json, sys, urllib.parse
from playwright.sync_api import sync_playwright

BASE = "http://localhost:4173"
API_ORIGIN = "http://localhost:8080"

def svg_img(label, c1, c2):
    svg = (f"<svg xmlns='http://www.w3.org/2000/svg' width='600' height='450' viewBox='0 0 600 450'>"
           f"<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='{c1}'/>"
           f"<stop offset='1' stop-color='{c2}'/></linearGradient></defs>"
           f"<rect width='600' height='450' fill='url(#g)'/>"
           f"<text x='300' y='240' font-family='Arial' font-size='44' fill='white' text-anchor='middle'>{label}</text></svg>")
    return "data:image/svg+xml;utf8," + urllib.parse.quote(svg)

CATS = ["Electronics", "Fashion", "Shoes", "Accessories", "Home"]
PALETTE = [("#2563eb", "#0b1d44"), ("#f59e0b", "#7c2d12"), ("#7c3aed", "#1e1b4b"), ("#0d9488", "#042f2e")]
PRODUCTS = []
for i in range(1, 13):
    c1, c2 = PALETTE[i % len(PALETTE)]
    PRODUCTS.append({
        "id": str(i), "name": f"Premium Product {i} with a longer name", "price": 1299 + i * 250,
        "stock": 0 if i == 7 else (3 if i == 4 else 20), "category": CATS[i % len(CATS)],
        "image": svg_img(f"SKP {i}", c1, c2), "images": [svg_img(f"SKP {i}", c1, c2), svg_img("view 2", c2, c1)],
        "ratingAverage": 4.2 + (i % 3) * 0.2, "ratingCount": 10 + i,
        "description": "A carefully curated product with a premium finish, tested for everyday use.",
    })

ORDERS = [
    {"id": "1001", "orderId": "1001", "status": "DELIVERED", "total": 4599, "totalAmount": 4599, "createdAt": "2026-12-01T10:00:00", "items": [
        {"productName": "Premium Product 2", "quantity": 1, "price": 1799, "image": PRODUCTS[1]["image"]}]},
    {"id": "1002", "orderId": "1002", "status": "SHIPPED", "total": 2399, "totalAmount": 2399, "createdAt": "2026-12-15T09:30:00", "items": [
        {"productName": "Premium Product 5", "quantity": 1, "price": 2549, "image": PRODUCTS[4]["image"]}]},
]

USER = {"id": "u1", "name": "Asha Rao", "email": "asha@example.com", "role": "CUSTOMER"}
ADMIN = {"id": "a1", "name": "Store Admin", "email": "admin@example.com", "role": "ADMIN"}

def route_api(route, request, role):
    url = urllib.parse.urlparse(request.url)
    path = url.path
    headers = {
        "Access-Control-Allow-Origin": request.headers.get("origin", BASE),
        "Access-Control-Allow-Credentials": "true",
        "Access-Control-Allow-Headers": "*",
        "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
        "Content-Type": "application/json",
    }
    if request.method == "OPTIONS":
        return route.fulfill(status=204, headers=headers, body="")

    def ok(body, status=200):
        return route.fulfill(status=status, headers=headers, body=json.dumps(body))

    if path.endswith("/auth/refresh"):
        user = ADMIN if role == "ADMIN" else USER
        return ok({"accessToken": "test-token", "tokenType": "Bearer", "expiresIn": 900, "user": user})
    if path.endswith("/products/categories"):
        return ok(CATS)
    if path.endswith("/products/browse"):
        q = urllib.parse.parse_qs(url.query)
        items = PRODUCTS
        if "keyword" in q:
            items = [p for p in PRODUCTS if q["keyword"][0].lower() in p["name"].lower()]
        return ok({"items": items, "totalItems": len(items), "totalPages": 1, "page": 0, "size": 12})
    if "/products/" in path and path.rsplit("/", 1)[-1].isdigit():
        pid = path.rsplit("/", 1)[-1]
        prod = next((p for p in PRODUCTS if p["id"] == pid), PRODUCTS[0])
        return ok(prod)
    if path.endswith("/coupons/public"):
        return ok([{"code": "SKP10", "type": "PERCENT", "value": 10, "description": "10% off your first order",
                    "minOrderAmount": 999}])
    if path.endswith("/notifications/unread-count"):
        return ok({"count": 3})
    if path.endswith("/cart/my"):
        return ok([{"cartId": "c1", "productId": "2", "productName": "Premium Product 2 with a longer name",
                    "price": 1799, "image": PRODUCTS[1]["image"], "quantity": 2, "stock": 9},
                   {"cartId": "c2", "productId": "5", "productName": "Premium Product 5 with a longer name",
                    "price": 2549, "image": PRODUCTS[4]["image"], "quantity": 1, "stock": 3}])
    if request.method == "POST" and path.endswith("/cart"):
        return ok({"ok": True})
    if path.endswith("/orders/my"):
        return ok(ORDERS)
    if "dashboard" in path:
        return ok({"totalProducts": 12, "totalUsers": 48, "totalOrders": 96, "totalRevenue": 184500,
                   "pendingRevenue": 23400, "lowStockProducts": 3, "outOfStockProducts": 1,
                   "ordersByStatus": {"PLACED": 8, "SHIPPED": 12, "DELIVERED": 70, "CANCELLED": 6},
                   "categoryBreakdown": [{"name": c, "value": 3 + i} for i, c in enumerate(CATS)],
                   "monthlyRevenue": [{"month": m, "revenue": 10000 + i * 3500} for i, m in
                                      enumerate(["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])],
                   "recentOrders": [{"id": "1002", "customerName": "Asha Rao", "amount": 2399,
                                     "status": "SHIPPED", "createdAt": "2026-12-15"}]})
    if path.endswith("/orders/quote") and request.method == "POST":
        return ok({"subtotal": 6147, "discount": 0, "shipping": 0, "total": 6147})
    if path.endswith("/products") and request.method == "GET":
        return ok(PRODUCTS)
    if path.endswith("/orders") and request.method == "GET":
        return ok([{"id": "1002", "orderId": "1002", "customerName": "Asha Rao", "customerEmail": "asha@example.com",
                    "status": "SHIPPED", "total": 2399, "totalAmount": 2399, "totalAmount": 2399, "createdAt": "2026-12-15T09:30:00",
                    "paymentMethod": "COD", "paymentStatus": "PENDING", "items": [{"productName": "Premium Product 5", "quantity": 1}]},
                   {"id": "1001", "orderId": "1001", "customerName": "Ravi Kumar", "customerEmail": "ravi@example.com",
                    "status": "PLACED", "total": 4599, "totalAmount": 4599, "createdAt": "2026-12-14T18:10:00",
                    "paymentMethod": "ONLINE", "paymentStatus": "PAID", "items": [{"productName": "Premium Product 2", "quantity": 2}]}])
    if path.endswith("/admin/inventory") :
        return ok([{"productId": str(p["id"]), "id": str(p["id"]), "name": p["name"], "category": p["category"], "price": p["price"],
                    "stock": p["stock"], "level": "OUT" if p["stock"] == 0 else ("LOW" if p["stock"] < 5 else "OK"), "image": p["image"]} for p in PRODUCTS[:6]])
    if path.endswith("/admin/inventory/log"):
        return ok([])
    if path.endswith("/admin/categories"):
        return ok(CATS)
    if path.endswith("/admin/customers"):
        return ok([{"id": "u1", "name": "Asha Rao", "email": "asha@example.com", "phone": "9876543210", "role": "CUSTOMER",
                    "orders": 3, "spent": 6998, "joinedAt": "2026-10-02", "emailVerified": True},
                   {"id": "u2", "name": "Ravi Kumar", "email": "ravi@example.com", "phone": "9123456780", "role": "CUSTOMER",
                    "orders": 1, "spent": 4599, "joinedAt": "2026-11-20", "emailVerified": False}])
    return ok([])

def run(pages_plan, viewports, out_dir, shots):
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for role, routes in pages_plan:
            for vp_name, (w, h) in viewports:
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                if role:
                    user = ADMIN if role == "ADMIN" else USER
                    ctx.add_init_script(f"localStorage.setItem('user', {json.dumps(json.dumps(user))});")
                ctx.route(f"{API_ORIGIN}/api/**", lambda r, req, role=role: route_api(r, req, role))
                for route_path in routes:
                    page = ctx.new_page()
                    errors = []
                    page.on("pageerror", lambda e, errs=errors: errs.append(f"pageerror: {e}"))
                    page.on("console", lambda m, errs=errors: errs.append(f"console: {m.text[:160]}")
                            if m.type == "error" else None)
                    page.goto(BASE + route_path, wait_until="networkidle")
                    page.wait_for_timeout(900)
                    overflow = page.evaluate("() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
                    tag = route_path.strip("/").replace("/", "_") or "home"
                    name = f"{role or 'guest'}-{tag}-{vp_name}"
                    if shots:
                        page.screenshot(path=f"{out_dir}/{name}.png", full_page=(vp_name == "desktop" and route_path in shots))
                    results.append({"page": f"{role or 'guest'} {route_path}", "vp": vp_name,
                                    "overflowPx": overflow, "errors": [e for e in errors if "Failed to load resource" not in e][:4]})
                    page.close()
                ctx.close()
        browser.close()
    return results

if __name__ == "__main__":
    VIEWPORTS = [("desktop", (1440, 900)), ("tablet", (820, 1100)), ("mobile", (390, 844))]
    PLAN = [
        (None, ["/", "/login", "/register", "/product/3", "/about", "/contact"]),
        ("CUSTOMER", ["/", "/cart", "/orders", "/orders/1002", "/profile", "/notifications"]),
        ("ADMIN", ["/dashboard", "/products", "/admin/orders", "/admin/inventory", "/admin/reports"]),
    ]
    SHOTS = {"/", "/cart", "/login"}
    res = run(PLAN, VIEWPORTS, "e2e-output/shots", SHOTS if "--shots" in sys.argv else set())
    bad = [r for r in res if r["overflowPx"] > 0 or r["errors"]]
    for r in res:
        flag = "OK " if (r["overflowPx"] == 0 and not r["errors"]) else "!! "
        print(f"{flag}{r['vp']:8} {r['page']:28} overflow={r['overflowPx']:4}px errors={len(r['errors'])}")
        for e in r["errors"]:
            print("       ", e)
    print(f"\n{len(res)} page checks, {len(bad)} with overflow or console errors")
