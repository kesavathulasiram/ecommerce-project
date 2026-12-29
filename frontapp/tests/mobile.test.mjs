import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeMobile } from "../src/utils/india.js";

test("accepts the usual ways people write an Indian mobile number", () => {
  assert.equal(normalizeMobile("9876543210"), "9876543210");
  assert.equal(normalizeMobile("98765 43210"), "9876543210");
  assert.equal(normalizeMobile("+91 98765-43210"), "9876543210");
  assert.equal(normalizeMobile("919876543210"), "9876543210");
  assert.equal(normalizeMobile("09876543210"), "9876543210");
});

test("rejects numbers that cannot be Indian mobile numbers", () => {
  assert.equal(normalizeMobile("12345"), null);
  assert.equal(normalizeMobile("5876543210"), null); // must start with 6-9
  assert.equal(normalizeMobile("98765432101"), null);
  assert.equal(normalizeMobile(""), null);
  assert.equal(normalizeMobile(null), null);
});
