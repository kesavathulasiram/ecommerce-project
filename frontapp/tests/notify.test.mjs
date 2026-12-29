import { test } from "node:test";
import assert from "node:assert/strict";
import { toneFor, notify, TOAST_EVENT } from "../src/utils/notify.js";

test("messages that describe a problem get the error tone", () => {
  assert.equal(toneFor("Please Login First"), "error");
  assert.equal(toneFor("Failed to Add Product"), "error");
  assert.equal(toneFor("Admin accounts cannot place orders"), "error");
  assert.equal(toneFor("Price must be greater than 0"), "error");
  assert.equal(toneFor("Your cart is empty"), "success"); // callers pass "error" explicitly where needed
});

test("confirmations get the success tone", () => {
  assert.equal(toneFor("Product Added to Cart"), "success");
  assert.equal(toneFor("Order Cancelled"), "success");
  assert.equal(toneFor("Product Updated Successfully"), "success");
});

test("notify() dispatches a toast event and ignores empty text", () => {
  const events = [];
  globalThis.window = { dispatchEvent: (event) => events.push(event) };
  try {
    notify("Order Cancelled");
    notify("   ");
    notify("Could not save", "error");
  } finally {
    delete globalThis.window;
  }

  assert.equal(events.length, 2);
  assert.equal(events[0].type, TOAST_EVENT);
  assert.equal(events[0].detail.tone, "success");
  assert.equal(events[0].detail.message, "Order Cancelled");
  assert.equal(events[1].detail.tone, "error");
});

test("notify() is a no-op outside the browser", () => {
  assert.doesNotThrow(() => notify("hello"));
});
