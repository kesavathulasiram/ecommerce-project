"""Stateful test backend for interaction tests. QA only, never shipped."""
import json, sys, copy
from urllib.parse import urlparse, parse_qs
import os as _os; sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
import harness
from harness import PRODUCTS, USER, ADMIN, BASE, route_api
GOOGLE_USER = {**USER, 'id': 'g1', 'name': 'Google Shopper', 'email': 'shopper@gmail.com'}

def reply(route, req, status=200, body=None):
    headers = {"Access-Control-Allow-Origin": req.headers.get("origin", BASE),
               "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "*",
               "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS", "Content-Type": "application/json"}
    if req.method == "OPTIONS":
        return route.fulfill(status=204, headers=headers, body="")
    return route.fulfill(status=status, headers=headers, body=json.dumps({} if body is None else body))

class Shop:
    def __init__(self, role):
        self.role = role
        self.user = ADMIN if role == "ADMIN" else USER
        self.products = copy.deepcopy(PRODUCTS)
        self.cart = []
        self.next_cart = 1
        self.wish = set()
        self.addresses = [{"id": "a1", "fullName": "Asha Rao", "line1": "12 MG Road", "city": "Bengaluru",
                           "state": "Karnataka", "pincode": "560001", "phone": "9876543210", "country": "India", "isDefault": True}]
        self.orders = []

    def prod(self, pid):
        return next(p for p in self.products if p["id"] == str(pid))

    def cart_view(self):
        return [{"cartId": l["cartId"], "productId": l["productId"], "productName": self.prod(l["productId"])["name"],
                 "price": self.prod(l["productId"])["price"], "image": self.prod(l["productId"])["image"],
                 "quantity": l["quantity"], "stock": self.prod(l["productId"])["stock"]} for l in self.cart]

    def handle(self, route, req):
        url = urlparse(req.url)
        path = url.path[4:] if url.path.startswith("/api") else url.path
        q = parse_qs(url.query); m = req.method
        body = json.loads(req.post_data) if (req.post_data and req.post_data.startswith("{")) else {}
        if m == "OPTIONS":
            return reply(route, req, 204)
        if path == "/auth/refresh":
            return reply(route, req, 200, {"accessToken": "t", "tokenType": "Bearer", "expiresIn": 900, "user": self.user})
        if path == "/login" and m == "POST":
            if body.get("email") == "unverified@example.com":
                return reply(route, req, 403, {"message": "Please verify your email address first. Check your inbox for the verification link.",
                                               "errors": {"code": "EMAIL_NOT_VERIFIED"}})
            if body.get("email") == "asha@example.com" and body.get("password") == "Good1234":
                return reply(route, req, 200, {"accessToken": "t", "tokenType": "Bearer", "expiresIn": 900, "user": USER})
            return reply(route, req, 401, {"message": "Invalid email or password"})
        if path == "/login/phone" and m == "POST":
            if body.get("phone") == "9876543210" and body.get("password") == "Good1234":
                return reply(route, req, 200, {"accessToken": "t", "tokenType": "Bearer", "expiresIn": 900, "user": USER})
            return reply(route, req, 401, {"message": "Invalid mobile number or password"})
        if path == "/auth/google" and m == "POST":
            cred = body.get("credential")
            if cred == "good-token" or cred == "good-google-2":
                if body.get("phone") and body.get("otpToken") not in ("token-ok",):
                    return reply(route, req, 400, {"message": "The OTP could not be verified, has expired, or belongs to a different number"})
                return reply(route, req, 200, {"accessToken": "t", "tokenType": "Bearer", "expiresIn": 900, "user": GOOGLE_USER})
            return reply(route, req, 401, {"message": "Google sign-in could not be verified. Please try again."})
        if path == "/register/mobile" and m == "POST":
            if body.get("phone") == "9876543210":
                return reply(route, req, 409, {"message": "An account already uses this mobile number. Sign in instead."})
            if body.get("otpToken") == "token-used":
                return reply(route, req, 400, {"message": "This OTP verification was already used. Please verify again."})
            if body.get("otpToken") != "token-ok":
                return reply(route, req, 400, {"message": "The OTP could not be verified, has expired, or belongs to a different number"})
            return reply(route, req, 201, {"accessToken": "t", "tokenType": "Bearer", "expiresIn": 900, "user": {**USER, "id": "new-mobile-user", "name": body.get("name", "New")}})
        if path == "/login/phone/otp" and m == "POST":
            if body.get("phone") != "9876543210":
                return reply(route, req, 404, {"message": "No account uses this mobile number yet. Create an account to continue."})
            if body.get("otpToken") != "token-ok":
                return reply(route, req, 400, {"message": "The OTP could not be verified, has expired, or belongs to a different number"})
            return reply(route, req, 200, {"accessToken": "t", "tokenType": "Bearer", "expiresIn": 900, "user": USER})
        if path == "/profile/google" and m == "POST":
            return reply(route, req, 200, {"id": "u1", "name": USER["name"], "email": USER["email"], "role": "CUSTOMER", "googleLinked": True})
        if path == "/profile/verification" and m == "GET":
            return reply(route, req, 200, {"email": USER["email"], "emailVerified": True, "phone": "9876543210", "phoneVerified": True, "googleLinked": False})
        if path == "/otp/config":
            return reply(route, req, 200, {"enabled": True, "required": False, "scriptUrl": "https://verify.msg91.com/otp-provider.js", "widgetId": "widget", "tokenAuth": "token"})
        if path == "/products/3/reviews" and m == "GET":
            return reply(route, req, 200, [
                {"id": "r1", "productId": "3", "userName": "Ravi K", "rating": 5, "comment": "Excellent build quality", "createdAt": "2026-12-10", "mine": False},
                {"id": "r2", "productId": "3", "userName": "Meera S", "rating": 4, "comment": "Good value", "createdAt": "2026-12-11", "mine": False},
                {"id": "r3", "productId": "3", "userName": "Dev P", "rating": 5, "comment": "Works as described", "createdAt": "2026-12-12", "mine": False},
                {"id": "r4", "productId": "3", "userName": "Anu T", "rating": 3, "comment": "Average", "createdAt": "2026-12-13", "mine": False}])
        if path == "/cart/my":
            return reply(route, req, 200, self.cart_view())
        if path == "/cart" and m == "POST":
            p = self.prod(body["productId"])
            if p["stock"] <= 0:
                return reply(route, req, 409, {"message": "This product is out of stock"})
            line = next((l for l in self.cart if l["productId"] == p["id"]), None)
            if line:
                line["quantity"] += body.get("quantity", 1)
            else:
                self.cart.append({"cartId": f"c{self.next_cart}", "productId": p["id"], "quantity": body.get("quantity", 1)})
                self.next_cart += 1
            return reply(route, req, 200, {"ok": True})
        if path.startswith("/cart/") and m == "PUT":
            line = next(l for l in self.cart if l["cartId"] == path.split("/")[2])
            p = self.prod(line["productId"]); qty = int(q["quantity"][0])
            if qty > p["stock"]:
                return reply(route, req, 400, {"message": f"Only {p['stock']} of {p['name']} available"})
            line["quantity"] = qty
            return reply(route, req, 200, {"ok": True})
        if path.startswith("/cart/") and m == "DELETE":
            cid = path.split("/")[2]; self.cart = [l for l in self.cart if l["cartId"] != cid]
            return reply(route, req, 200, {"ok": True})
        if path == "/wishlist/ids":
            return reply(route, req, 200, sorted(self.wish))
        if path == "/wishlist":
            return reply(route, req, 200, [self.prod(i) for i in sorted(self.wish)])
        if path.startswith("/wishlist/") and m == "POST":
            self.wish.add(path.split("/")[2]); return reply(route, req, 200, {"ok": True})
        if path.startswith("/wishlist/") and m == "DELETE":
            self.wish.discard(path.split("/")[2]); return reply(route, req, 200, {"ok": True})
        if path == "/addresses" and m == "GET":
            return reply(route, req, 200, self.addresses)
        if path == "/addresses" and m == "POST":
            if body.get("pincode") == "000000":
                return reply(route, req, 400, {"message": "Pincode is invalid"})
            new = dict(body); new["id"] = f"a{len(self.addresses) + 1}"; self.addresses.append(new)
            return reply(route, req, 200, new)
        if path == "/orders/quote":
            sub = sum(self.prod(l["productId"])["price"] * l["quantity"] for l in self.cart)
            return reply(route, req, 200, {"subtotal": sub, "discount": 0, "shipping": 0, "total": sub})
        if path == "/orders" and m == "POST":
            if not self.cart:
                return reply(route, req, 400, {"message": "Your cart is empty"})
            oid = str(1002 + len(self.orders) + 1)
            total = sum(self.prod(l["productId"])["price"] * l["quantity"] for l in self.cart)
            self.orders.append({"id": oid, "orderId": oid, "status": "PLACED", "total": total, "totalAmount": total, "createdAt": "2026-12-22T10:00:00",
                                "items": [{"productName": self.prod(l["productId"])["name"], "quantity": l["quantity"],
                                           "price": self.prod(l["productId"])["price"], "image": self.prod(l["productId"])["image"]} for l in self.cart]})
            self.cart = []
            return reply(route, req, 200, {"orderId": oid, "total": total, "totalAmount": total})
        if path.startswith("/orders/detail/"):
            oid = path.rsplit("/", 1)[-1]
            o = next((x for x in self.orders if x["id"] == oid), None)
            if o:
                return reply(route, req, 200, {"orderId": oid, "status": o["status"], "total": o["total"], "totalAmount": o["total"], "createdAt": o["createdAt"],
                                               "paymentMethod": "COD", "paymentStatus": "PENDING", "items": o["items"],
                                               "shippingAddress": self.addresses[0], "statusHistory": []})
            return reply(route, req, 404, {"message": "Order not found"})
        if path.startswith("/orders/cancel/") and m == "PUT":
            oid = path.rsplit("/", 1)[-1]
            o = next((x for x in self.orders if x["id"] == oid), None)
            if o: o["status"] = "CANCELLED"
            return reply(route, req, 200, {"ok": True})
        if path.startswith("/addresses/") and m == "DELETE":
            aid = path.rsplit("/", 1)[-1]; self.addresses = [a for a in self.addresses if a["id"] != aid]
            return reply(route, req, 200, {"ok": True})
        if path.startswith("/products/") and m == "DELETE" and "/reviews/" not in path:
            pid = path.rsplit("/", 1)[-1]; self.products = [p for p in self.products if p["id"] != pid]
            return reply(route, req, 200, {"ok": True})
        if path == "/orders/my":
            return reply(route, req, 200, self.orders + harness.ORDERS)
        if path.endswith("/reviews") and m == "POST":
            return reply(route, req, 200, {"ok": True})
        if path.endswith("/reviews"):
            return reply(route, req, 200, [])
        if path == "/users/me" and m == "PUT":
            self.user = dict(self.user, name=body.get("name", self.user["name"]))
            return reply(route, req, 200, self.user)
        if path == "/users/me/password" and m == "PUT":
            return reply(route, req, 200, {"ok": True})
        if path == "/support/tickets" and m == "POST":
            return reply(route, req, 200, {"ok": True})
        if path == "/support/tickets":
            return reply(route, req, 200, [])
        if path == "/products" and m == "POST":
            new = dict(PRODUCTS[0]); new["id"] = str(len(self.products) + 1); new["name"] = body.get("name", "New")
            new["price"] = body.get("price", 0); new["stock"] = body.get("stock", 0); self.products.append(new)
            return reply(route, req, 200, new)
        if path == "/products" and m == "GET":
            return reply(route, req, 200, self.products)
        if path.startswith("/products/") and path.rsplit("/", 1)[-1].isdigit() and m == "GET":
            return reply(route, req, 200, self.prod(path.rsplit("/", 1)[-1]))
        if path == "/payments/config":
            return reply(route, req, 200, {"enabled": False, "mode": "test"})
        return route_api(route, req, self.role)

def install(ctx, shop):
    ctx.route(f"{harness.API_ORIGIN}/api/**", lambda r, req: shop.handle(r, req))
