import sys, json, re
import os as _os; sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__)))
from harness import BASE, USER, ADMIN
from shop_mock import Shop, install
from playwright.sync_api import sync_playwright

MSG91_STUB = """
window.initSendOTP = function () {};
window.sendOtp = function (id, ok) { ok({ message: 'req-1' }); };
window.retryOtp = function (a, ok) { ok({ message: 'req-2' }); };
window.verifyOtp = function (otp, ok, fail) {
  if (otp === '123456') ok({ message: 'token-ok' });
  else if (otp === '999999') ok({ message: 'token-used' });
  else fail('Wrong or expired OTP');
};
"""
GOOGLE_STUB = """
window.google = { accounts: { id: {
  initialize: function (cfg) { window.__gisCb = cfg.callback; },
  renderButton: function (el) {
    el.innerHTML = '<button type="button" id="fake-google-btn" style="width:100%;height:44px;border-radius:999px">Continue with Google</button>';
    document.getElementById('fake-google-btn').onclick = function () {
      window.__gisCb({ credential: window.__GOOGLE_CRED || 'good-token' });
    };
  }
} } };
"""
RESULTS = []
def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail))

def new_page(b, w=1440, h=900, user=None):
    ctx = b.new_context(viewport={"width": w, "height": h})
    if user:
        ctx.add_init_script(f"localStorage.setItem('user', {json.dumps(json.dumps(user))});")
    install(ctx, Shop("CUSTOMER" if user else "GUEST"))
    ctx.route("https://verify.msg91.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body=MSG91_STUB))
    ctx.route("https://accounts.google.com/gsi/client", lambda r: r.fulfill(status=200, content_type="application/javascript", body=GOOGLE_STUB))
    pg = ctx.new_page(); pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)[:140]))
    return ctx, pg

def verify_otp(pg, phone, code):
    pg.fill("#otp-phone", phone)
    pg.get_by_role("button", name=re.compile("send|get", re.I)).first.click(); pg.wait_for_timeout(350)
    pg.fill('input[placeholder="Enter OTP"]', code)
    pg.locator(".ec-btn-success").click(); pg.wait_for_timeout(350)

def alert_text(pg):
    el = pg.locator(".ec-alert-danger")
    return el.first.inner_text() if el.count() else ""

def at_home(pg):
    return pg.url.rstrip("/") == BASE.rstrip("/")

def run_all(b):
    # ================= LOGIN: Google and mobile OTP only =================
    ctx, pg = new_page(b)
    pg.goto(BASE + "/login", wait_until="networkidle"); pg.wait_for_timeout(500)
    pg.screenshot(path="e2e-output/login-desktop.png", full_page=True)
    check("login: no password field anywhere", pg.locator("input[type=password]").count() == 0)
    check("login: no email address field", pg.locator("#login-email").count() == 0 and pg.locator('input[type=email]').count() == 0)
    check("login: no 'Use password' or 'Forgot password' links", pg.locator("text=Use password").count() == 0 and pg.locator("text=Forgot password").count() == 0)
    check("login: prominent Google button is present", pg.locator(".ec-google.is-prominent #fake-google-btn").count() == 1)
    check("login: mobile OTP field is present", pg.locator("#otp-phone").count() == 1)
    check("login: sign-in is disabled until the OTP is verified", pg.get_by_role("button", name="Sign in with OTP").is_disabled())
    verify_otp(pg, "9876543210", "000000")
    check("login: incorrect OTP is rejected", "Wrong or expired OTP" in pg.locator("body").inner_text())
    check("login: still disabled after a wrong OTP", pg.get_by_role("button", name="Sign in with OTP").is_disabled())
    verify_otp(pg, "9123456789", "123456")
    pg.get_by_role("button", name="Sign in with OTP").click(); pg.wait_for_timeout(800)
    check("login: unregistered number gets a clear message", "No account uses this mobile number" in alert_text(pg), alert_text(pg))
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/login", wait_until="networkidle"); pg.wait_for_timeout(400)
    verify_otp(pg, "9876543210", "123456")
    pg.get_by_role("button", name="Sign in with OTP").click(); pg.wait_for_timeout(900)
    check("login: registered number signs in with OTP", at_home(pg), pg.url)
    check("login: signed in (user chip)", pg.locator(".user-name").count() == 1)
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/login", wait_until="networkidle"); pg.wait_for_timeout(400)
    pg.locator("#fake-google-btn").wait_for(timeout=5000)
    pg.locator("#fake-google-btn").click(); pg.wait_for_timeout(900)
    check("login: Google signs in", at_home(pg), pg.url)
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/login", wait_until="networkidle"); pg.wait_for_timeout(400)
    pg.locator("#fake-google-btn").wait_for(timeout=5000)
    pg.evaluate("window.__GOOGLE_CRED = 'forged-token'")
    pg.locator("#fake-google-btn").click(); pg.wait_for_timeout(800)
    check("login: invalid Google token is rejected", "could not be verified" in alert_text(pg), alert_text(pg))
    check("login: invalid Google token does not sign in", pg.url.endswith("/login") and pg.locator(".user-name").count() == 0)
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/forgot-password", wait_until="networkidle"); pg.wait_for_timeout(400)
    check("routes: /forgot-password goes to login", pg.url.endswith("/login"), pg.url)
    pg.goto(BASE + "/reset-password?token=x", wait_until="networkidle"); pg.wait_for_timeout(400)
    check("routes: /reset-password goes to login", pg.url.endswith("/login"), pg.url)
    ctx.close()

    # ================= REGISTRATION: Google and mobile OTP only =================
    ctx, pg = new_page(b)
    pg.goto(BASE + "/register", wait_until="networkidle"); pg.wait_for_timeout(500)
    pg.screenshot(path="e2e-output/register-desktop.png", full_page=True)
    check("register: no password field", pg.locator("input[type=password]").count() == 0)
    check("register: no email or password fields", pg.locator("#reg-email").count() == 0 and pg.locator("#reg-password").count() == 0)
    check("register: no tabs (Google and mobile are shown together)", pg.locator('[role=tab]').count() == 0)
    check("register: prominent Google sign-up button", pg.locator(".ec-google.is-prominent #fake-google-btn").count() == 1)
    pg.fill("#reg-name", "Ravi Kumar"); pg.fill("#otp-phone", "9123456780")
    check("register: neither verified: create button disabled", pg.locator("button.ec-auth-submit").is_disabled())
    status = pg.evaluate("""async () => { const r = await fetch('http://localhost:8080/api/register/mobile', {method:'POST', headers:{'Content-Type':'application/json'}, credentials:'include', body: JSON.stringify({name:'X', phone:'9123456780'})}); return r.status; }""")
    check("register: neither verified: the server refuses without an OTP", status == 400, str(status))
    verify_otp(pg, "9123456780", "000000")
    check("register: incorrect OTP is rejected", "Wrong or expired OTP" in pg.locator("body").inner_text())
    verify_otp(pg, "9123456780", "123456")
    pg.locator("button.ec-auth-submit").click(); pg.wait_for_timeout(1000)
    check("register: mobile OTP verified: account created and signed in", at_home(pg), pg.url)
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/register", wait_until="networkidle"); pg.wait_for_timeout(400)
    pg.fill("#reg-name", "Asha"); verify_otp(pg, "9876543210", "123456")
    pg.locator("button.ec-auth-submit").click(); pg.wait_for_timeout(800)
    check("register: existing mobile number: no duplicate account", "already uses this mobile number" in alert_text(pg), alert_text(pg))
    check("register: stays on the register page", pg.url.endswith("/register"))
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/register", wait_until="networkidle"); pg.wait_for_timeout(400)
    pg.fill("#reg-name", "Ravi"); verify_otp(pg, "9123456781", "999999")
    pg.locator("button.ec-auth-submit").click(); pg.wait_for_timeout(800)
    check("register: a used OTP is rejected by the server", "already used" in alert_text(pg), alert_text(pg))
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/register", wait_until="networkidle"); pg.wait_for_timeout(400)
    pg.locator("#fake-google-btn").wait_for(timeout=5000)
    pg.locator("#fake-google-btn").click(); pg.wait_for_timeout(1000)
    check("register: Google verified: account created and signed in", at_home(pg), pg.url)
    ctx.close()

    ctx, pg = new_page(b)
    pg.goto(BASE + "/register", wait_until="networkidle"); pg.wait_for_timeout(400)
    pg.locator("#fake-google-btn").wait_for(timeout=5000)
    pg.evaluate("window.__GOOGLE_CRED = 'forged-token'")
    pg.locator("#fake-google-btn").click(); pg.wait_for_timeout(800)
    check("register: invalid Google token is rejected", "could not be verified" in alert_text(pg), alert_text(pg))
    ctx.close()

    # ================= PROFILE =================
    ctx, pg = new_page(b, user=USER)
    pg.goto(BASE + "/profile", wait_until="networkidle"); pg.wait_for_timeout(700)
    pg.screenshot(path="e2e-output/profile-desktop.png", full_page=True)
    check("profile: no change-password card", pg.locator("text=Change password").count() == 0)
    check("profile: no password fields", pg.locator("input[type=password]").count() == 0)
    check("profile: sign-in methods card is shown", pg.locator(".ec-verify-list").count() == 1)
    pg.locator("#fake-google-btn").click(); pg.wait_for_timeout(900)
    check("profile: linking Google confirms", "Google account linked" in pg.locator("body").inner_text())
    check("profile: the 'Account Type' row is gone", "Account Type" not in pg.locator("body").inner_text())
    body_lower = pg.locator("body").inner_text().lower()
    check("profile: full name and email are still shown", "full name" in body_lower and "email address" in body_lower)
    check("profile: My Orders button is still there", pg.locator(".ec-profile-actions a", has_text="My Orders").count() == 1)
    pg.fill("#profile-name", "Asha Rao Updated"); pg.locator("button", has_text="Save name").click(); pg.wait_for_timeout(700)
    check("profile: saving the name still works", "Your name was updated" in pg.locator("body").inner_text())
    ctx.close()

    # Admin profile: same page, no account type row, admin link still there
    actx = b.new_context(viewport={"width": 1440, "height": 900})
    actx.add_init_script(f"localStorage.setItem('user', {json.dumps(json.dumps(ADMIN))});")
    install(actx, Shop("ADMIN")); apg = actx.new_page(); apg.errors = []
    apg.on("pageerror", lambda e: apg.errors.append(str(e)[:140]))
    apg.goto(BASE + "/profile", wait_until="networkidle"); apg.wait_for_timeout(700)
    check("admin profile: loads without account type row", "Account Type" not in apg.locator("body").inner_text() and apg.locator("text=Personal Information").count() == 1)
    check("admin profile: Admin Dashboard button still there", apg.locator("a", has_text="Admin Dashboard").count() == 1)
    check("admin profile: no page errors", not apg.errors, "; ".join(apg.errors))
    actx.close()

    # Phone view of the profile, for review
    mctx, mpg = new_page(b, w=390, h=844, user=USER)
    mpg.goto(BASE + "/profile", wait_until="networkidle"); mpg.wait_for_timeout(700)
    mpg.screenshot(path="e2e-output/profile-phone.png", full_page=True)
    check("profile phone: no horizontal overflow", mpg.evaluate("() => document.documentElement.scrollWidth <= window.innerWidth"))
    mctx.close()
    ctx.close()

    # ================= SEARCH =================
    ctx, pg = new_page(b)
    pg.goto(BASE + "/", wait_until="networkidle"); pg.wait_for_timeout(600)
    pg.screenshot(path="e2e-output/home-search-desktop.png")
    check("search icon: gold SVG glyph is used (no emoji)", pg.locator(".skp-search-glyph").count() >= 2 and "🔎" not in pg.locator("body").inner_text())
    pg.fill("#home-search", "Premium Product 5"); pg.wait_for_timeout(700)
    check("search: homepage field filters the products", pg.locator(".product-card").count() == 1, str(pg.locator(".product-card").count()))
    pg.locator(".ec-clear").click(); pg.wait_for_timeout(700)
    check("search: clearing restores the products", pg.locator(".product-card").count() == 12)
    pg.locator(".ec-search-ico-btn").click(); pg.wait_for_timeout(200)
    check("search: the icon button focuses the search field", pg.evaluate("document.activeElement && document.activeElement.id") == "home-search")
    pg.fill(".nav-search input", "Premium Product 4"); pg.press(".nav-search input", "Enter"); pg.wait_for_timeout(900)
    check("search: navbar search opens the filtered results", "q=Premium" in pg.url and pg.locator(".product-card").count() == 1, pg.url)
    pg.goto(BASE + "/", wait_until="networkidle"); pg.wait_for_timeout(500)
    pg.fill(".nav-search input", "Premium Product 6")
    pg.locator(".nav-search-submit").click(); pg.wait_for_timeout(900)
    check("search: the navbar search button submits", "q=Premium" in pg.url and pg.locator(".product-card").count() == 1, pg.url)
    pg.goto(BASE + "/", wait_until="networkidle"); pg.wait_for_timeout(500)
    pg.fill("#home-search", "zzzz-no-match"); pg.wait_for_timeout(800)
    empty = pg.locator(".ec-empty")
    check("search: no-results state shows the gold icon, not an emoji", empty.count() == 1 and empty.locator(".skp-search-glyph").count() == 1 and "🔎" not in empty.inner_text())
    pg.screenshot(path="e2e-output/search-empty.png")
    pg.fill("#home-search", "")
    pg.wait_for_timeout(500)
    # animations: hover tilts the glyph, focus pulses it, a press shows a ripple
    pg.hover(".nav-search"); pg.wait_for_timeout(600)
    tilt = pg.evaluate("getComputedStyle(document.querySelector('.nav-search .skp-search-glyph')).transform")
    check("animation: hover tilts the search glyph", tilt not in ("none", "matrix(1, 0, 0, 1, 0, 0)"), tilt)
    pg.click(".nav-search input"); pg.wait_for_timeout(150)
    pulse = pg.evaluate("getComputedStyle(document.querySelector('.nav-search .skp-search-glyph')).animationName")
    check("animation: focus pulses the search glyph", "skpSearchPulse" in pulse, pulse)
    pg.hover(".nav-search-submit"); pg.mouse.down(); pg.wait_for_timeout(60)
    ripple = pg.evaluate("getComputedStyle(document.querySelector('.nav-search-submit'), '::after').animationName")
    pg.mouse.up()
    check("animation: pressing the search button shows a ripple", "skpRipple" in ripple, ripple)

    # ================= CATEGORIES =================
    pg.goto(BASE + "/", wait_until="networkidle"); pg.wait_for_timeout(600)
    cats = pg.locator(".ec-cat")
    check("categories: seven tiles", cats.count() == 7, str(cats.count()))
    tile_h = pg.evaluate("document.querySelector('.ec-cat').getBoundingClientRect().height")
    lab_size = pg.evaluate("parseFloat(getComputedStyle(document.querySelector('.ec-cat-label')).fontSize)")
    check("categories: compact desktop tiles", tile_h <= 86 and lab_size <= 13, f"height={tile_h} font={lab_size}")
    pg.screenshot(path="e2e-output/categories-desktop.png")
    pg.locator(".ec-cat", has_text="Electronics").click(); pg.wait_for_timeout(600)
    check("categories: filter sets the URL and the active tile", "category=Electronics" in pg.url and pg.locator(".ec-cat.active .ec-cat-label").inner_text() == "Electronics", pg.url)
    pg.locator(".ec-cat", has_text="All").click(); pg.wait_for_timeout(500)
    check("categories: All clears the filter", "category=" not in pg.url and pg.locator(".ec-cat.active .ec-cat-label").inner_text() == "All")

    # ================= LAYOUT AT EVERY WIDTH =================
    for w in (1440, 820, 390, 320):
        ctx, pg = new_page(b, w=w, h=900)
        for path in ("/", "/login", "/register", "/profile"):
            pg.goto(BASE + path, wait_until="networkidle"); pg.wait_for_timeout(350)
            ov = pg.evaluate("() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
            check(f"layout {w}px {path}: no horizontal overflow", ov == 0, str(ov))
        pg.goto(BASE + "/", wait_until="networkidle"); pg.wait_for_timeout(350)
        clipped = pg.evaluate("() => [...document.querySelectorAll('.ec-cat')].filter(t => t.querySelector('.ec-cat-label').scrollWidth > t.clientWidth + 1).length")
        check(f"layout {w}px: no category label is cut off", clipped == 0, str(clipped))
        if w in (390, 320):
            pg.screenshot(path=f"e2e-output/home-{w}.png", full_page=False)
        ctx.close()

if __name__ == "__main__":
    import os
    os.makedirs("e2e-output", exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        try:
            run_all(b)
        finally:
            print("\n".join(("PASS " if ok else "FAIL ") + n + ("  [" + d + "]" if d and not ok else "") for n, ok, d in RESULTS))
            print("passed", sum(ok for _, ok, _ in RESULTS), "of", len(RESULTS))
            b.close()
