import os as _mk; _mk.makedirs('e2e-output', exist_ok=True)
import json, re, sys, traceback
import os as _os; sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
import harness
from harness import BASE, USER, ADMIN
from shop_mock import Shop, install
from playwright.sync_api import sync_playwright

RESULTS = []
PAGE_ERRORS = []

def toasts(pg):
    return pg.eval_on_selector_all(".skp-toast, .ec-alert",
        "els => els.map(e => [e.innerText.trim(), (e.className.includes('is-error') || e.className.includes('ec-alert-danger')) ? 'ERROR' : 'OK'])")

def badge(pg):
    loc = pg.locator('a.nav-link[data-label="Cart"] .nav-count-badge')
    return loc.first.inner_text() if loc.count() else "-"

def step(pg, name, fn, wait=900, shot=None):
    try:
        fn()
        pg.wait_for_timeout(wait)
        RESULTS.append((name, toasts(pg), f"cart-badge={badge(pg)}", pg.url.replace(BASE, "")))
        if shot:
            pg.screenshot(path=f"e2e-output/{shot}.png")
    except Exception as e:
        RESULTS.append((name, "FAILED", str(e).splitlines()[0][:160], pg.url.replace(BASE, "")))

def fill_address(pg, values):
    form = pg.locator("form").filter(has=pg.locator("input[id^='addr-']")).first
    for inp in form.locator("input[id^='addr-']:not([readonly])").all():
        key = inp.get_attribute("id").replace("addr-", "")
        inp.fill(values.get(key, "Test"))
    form.locator("#addr-state").select_option(index=1)

def customer_journey(browser):
    shop = Shop("CUSTOMER")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.add_init_script(f"localStorage.setItem('user', {json.dumps(json.dumps(USER))});")
    install(ctx, shop)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: PAGE_ERRORS.append(f"[customer] {str(e)[:160]}"))
    pg.goto(BASE + "/", wait_until="networkidle")

    def card(name_prefix):
        return pg.locator(".product-card").filter(has_text=name_prefix + " ")

    step(pg, "home: add product 1 to cart", lambda: card("Premium Product 1").first.locator("button", has_text="Add to Cart").click(), shot="01-home-added")
    step(pg, "home: add product 4 to cart (stock 3)", lambda: card("Premium Product 4").first.locator("button", has_text="Add to Cart").click())
    step(pg, "home: heart product 2 (wishlist)", lambda: card("Premium Product 2").locator(".product-wish").click(),
         shot="02-home-wish")
    RESULTS.append(("   wishlist heart saved state", str(card("Premium Product 2").locator(".product-wish.is-saved").count()), "", ""))

    step(pg, "cart: open cart page", lambda: pg.locator('a.nav-link[data-label="Cart"]').click(), wait=1200)
    item = lambda n: pg.locator(".ec-cart-item").filter(has_text=n + " ")
    step(pg, "cart: + on product 1", lambda: item("Premium Product 1").locator(".ec-qty button").nth(1).click())
    for i in range(2):
        step(pg, f"cart: + on product 4 (click {i + 1})", lambda: item("Premium Product 4").locator(".ec-qty button").nth(1).click(), wait=700)
    RESULTS.append(("   plus disabled at stock 3", str(item("Premium Product 4").locator(".ec-qty button").nth(1).is_disabled()), "", ""))
    pg.screenshot(path="e2e-output/03-cart-at-stock.png")
    step(pg, "cart: remove product 4", lambda: item("Premium Product 4").locator("button", has_text="Remove").click())

    step(pg, "addresses: add a valid address", lambda: (
        pg.goto(BASE + "/addresses", wait_until="networkidle"),
        pg.get_by_role("button", name="Add address").click(),
        fill_address(pg, {"fullName": "Ravi Kumar", "phone": "9123456780", "line1": "45 Lake View", "city": "Chennai",
                          "pincode": "600028"}),
        pg.get_by_role("button", name="Save address").click()), wait=1200)
    step(pg, "addresses: invalid pincode 000000", lambda: (
        pg.get_by_role("button", name="Add address").click(),
        fill_address(pg, {"fullName": "Test", "phone": "9000000000", "line1": "x", "city": "y", "pincode": "000000"}),
        pg.get_by_role("button", name="Save address").click()))
    step(pg, "addresses: cancel edit", lambda: pg.get_by_role("button", name="Cancel").click(), wait=300)

    step(pg, "checkout: confirm address and place order", lambda: (
        pg.goto(BASE + "/checkout", wait_until="networkidle"),
        pg.wait_for_timeout(600),
        pg.locator("input[type=checkbox]").first.check(),
        pg.get_by_role("button", name="Place order").click()), wait=1500, shot="04-after-order")

    step(pg, "product 3: write a review", lambda: (
        pg.goto(BASE + "/product/3", wait_until="networkidle"),
        pg.wait_for_timeout(500),
        pg.locator(".ec-review-form .ec-star-btn").nth(4).click(),
        pg.get_by_label("Review comment").fill("Great product, works well."),
        pg.locator(".ec-review-form button[type=submit]").first.click()), wait=1200)

    step(pg, "profile: change full name", lambda: (
        pg.goto(BASE + "/profile", wait_until="networkidle"),
        pg.wait_for_timeout(400),
        pg.locator("#profile-name").fill("Asha R."),
        pg.locator("button", has_text="Save name").click()), wait=1200)
    step(pg, "profile: sign-in methods card (no password change)", lambda: (
        pg.locator(".ec-verify-list").count() == 1 or (_ for _ in ()).throw(AssertionError("sign-in methods card missing")),
        pg.locator("text=Change password").count() == 0 or (_ for _ in ()).throw(AssertionError("password card still present"))), wait=300)

    step(pg, "support: send a message", lambda: (
        pg.goto(BASE + "/support", wait_until="networkidle"),
        pg.wait_for_timeout(400),
        pg.locator("form.ec-form-card input").first.fill("Order question"),
        pg.locator("form.ec-form-card textarea").first.fill("When will my order arrive?"),
        pg.locator("form.ec-form-card button[type=submit]").click()), wait=1200)

    # --- Styled confirmation dialogs ---
    def delete_address_flow():
        pg.goto(BASE + "/addresses", wait_until="networkidle"); pg.wait_for_timeout(500)
        before = pg.get_by_role("button", name="Delete").count()
        pg.get_by_role("button", name="Delete").nth(before - 1).click(); pg.wait_for_timeout(400)
        pg.screenshot(path="e2e-output/07-confirm-dialog.png")
        RESULTS.append(("   dialog open on delete", str(pg.locator(".skp-confirm[role=alertdialog]").count()), f"addresses before={before}", ""))
        pg.locator(".skp-confirm .ec-btn-ghost").click(); pg.wait_for_timeout(300)
        RESULTS.append(("   after Cancel: dialog gone, addresses", str(pg.locator(".skp-confirm").count() == 0), str(pg.get_by_role("button", name="Delete").count()), ""))
        pg.get_by_role("button", name="Delete").nth(before - 1).click(); pg.wait_for_timeout(300)
        pg.locator(".skp-confirm .ec-btn-danger").click()
    step(pg, "addresses: delete one, Cancel then Delete", delete_address_flow, wait=1000)

    def cancel_order_flow():
        pg.goto(BASE + "/orders/1003", wait_until="networkidle"); pg.wait_for_timeout(500)
        pg.get_by_role("button", name=re.compile("cancel order", re.I)).first.click(); pg.wait_for_timeout(400)
        RESULTS.append(("   dialog open on cancel order", str(pg.locator(".skp-confirm").count()), "", ""))
        pg.get_by_role("button", name="Keep order").click(); pg.wait_for_timeout(300)
        RESULTS.append(("   after Keep order: status", pg.locator(".ec-badge").first.inner_text(), "", ""))
        pg.get_by_role("button", name=re.compile("cancel order", re.I)).first.click(); pg.wait_for_timeout(300)
        pg.locator(".skp-confirm .ec-btn-danger").click()
    step(pg, "order 1003: cancel, Keep then Cancel order", cancel_order_flow, wait=1200)

    ctx.close()

def admin_journey(browser):
    shop = Shop("ADMIN")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900})
    ctx.add_init_script(f"localStorage.setItem('user', {json.dumps(json.dumps(ADMIN))});")
    install(ctx, shop)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: PAGE_ERRORS.append(f"[admin] {str(e)[:160]}"))
    pg.goto(BASE + "/products", wait_until="networkidle")
    pg.wait_for_timeout(600)

    step(pg, "admin: add product, save with empty name", lambda: (
        pg.get_by_role("button", name="Add Product").first.click(),
        pg.wait_for_timeout(500),
        pg.get_by_role("dialog").get_by_role("button", name="Save").click()), wait=900, shot="05-admin-validation")
    dlg = lambda: pg.get_by_role("dialog")
    step(pg, "admin: fill product and save", lambda: (
        dlg().get_by_label("Product Name").fill("Desk Lamp"),
        dlg().get_by_label("Price").fill("1299"),
        dlg().get_by_label("Category").fill("Lighting"),
        dlg().get_by_label("Stock").fill("5"),
        dlg().get_by_role("button", name="Save").click()), wait=1200, shot="06-admin-saved")

    step(pg, "admin: delete the new product", lambda: (
        pg.goto(BASE + "/products", wait_until="networkidle"),
        pg.wait_for_timeout(500),
        pg.locator("tr").filter(has_text="Desk Lamp").get_by_role("button", name="Delete").click(),
        pg.wait_for_timeout(300),
        pg.locator(".skp-confirm .ec-btn-danger").click()), wait=1200)

    ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch()
    for fn in (customer_journey, admin_journey):
        try:
            fn(b)
        except Exception:
            RESULTS.append((fn.__name__, "CRASHED", traceback.format_exc().splitlines()[-1][:200], ""))
    b.close()

print("STEP | TOASTS (text, tone) | NAVBAR | URL")
for r in RESULTS:
    print(" | ".join(str(x) for x in r))
print("\nPAGE ERRORS:", PAGE_ERRORS or "none")
