import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmAction, CONFIRM_EVENT } from "../src/utils/confirm.js";

test("confirmAction sends the question to the host and resolves with its answer", async () => {
  const dispatched = [];
  globalThis.window = {
    dispatchEvent: (event) => {
      dispatched.push(event);
      event.detail.resolve(true); // what <ConfirmHost /> does when the visitor confirms
      return true;
    }
  };
  try {
    const answer = await confirmAction("Delete this address?", { confirmLabel: "Delete" });
    assert.equal(answer, true);
    assert.equal(dispatched[0].type, CONFIRM_EVENT);
    assert.equal(dispatched[0].detail.title, "Delete this address?");
    assert.equal(dispatched[0].detail.confirmLabel, "Delete");
    assert.equal(dispatched[0].detail.cancelLabel, "Cancel");
  } finally {
    delete globalThis.window;
  }
});

test("confirmAction resolves false when no browser window exists", async () => {
  assert.equal(await confirmAction("Anything?"), false);
});
