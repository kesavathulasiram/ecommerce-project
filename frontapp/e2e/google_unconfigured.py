"""Checks the page when the website has no Google client ID: the message must point to Mobile Number + OTP.
Run it against a build made WITHOUT VITE_GOOGLE_CLIENT_ID (plain `npm run build`)."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from harness import BASE
from shop_mock import Shop, install
from playwright.sync_api import sync_playwright

results = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in (1440, 820, 390):
        ctx = b.new_context(viewport={"width": w, "height": 900}); install(ctx, Shop("GUEST"))
        pg = ctx.new_page(); errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)[:120]))
        pg.goto(BASE + "/login", wait_until="networkidle"); pg.wait_for_timeout(400)
        note = pg.locator(".ec-google-note").first.inner_text() if pg.locator(".ec-google-note").count() else ""
        results.append((f"{w}px login: message points to Mobile Number + OTP", "Mobile Number + OTP" in note and "email" not in note.lower(), note))
        results.append((f"{w}px login: OTP sign-in field still present", pg.locator("#otp-phone").count() == 1, ""))
        results.append((f"{w}px login: no password or email fields", pg.locator("input[type=password], input[type=email]").count() == 0, ""))
        pg.goto(BASE + "/register", wait_until="networkidle"); pg.wait_for_timeout(400)
        results.append((f"{w}px register: OTP field present, no password/email fields", pg.locator("#otp-phone").count() == 1 and pg.locator("input[type=password], input[type=email]").count() == 0, ""))
        results.append((f"{w}px: no JavaScript errors", not errors, "; ".join(errors)))
        ctx.close()
    b.close()
for name, ok, detail in results:
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else f"  [{detail}]"))
print("passed", sum(ok for _, ok, _ in results), "of", len(results))
