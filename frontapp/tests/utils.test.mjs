import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_ADDRESS, matchState, validateAddress } from "../src/utils/india.js";

const good = {
  ...EMPTY_ADDRESS, fullName: "Asha Rao", phone: "9876543210", house: "12-3", street: "MG Road",
  area: "Indiranagar", city: "Bengaluru", district: "Bengaluru Urban", state: "Karnataka", pincode: "560038",
};

test("a complete address passes the same rules as the server", () => {
  assert.equal(validateAddress(good), "");
});

test("bad phone numbers and pincodes are caught", () => {
  assert.match(validateAddress({ ...good, phone: "1234567890" }), /mobile/i);
  assert.match(validateAddress({ ...good, phone: "98765" }), /mobile/i);
  assert.match(validateAddress({ ...good, pincode: "012345" }), /pincode/i);
  assert.match(validateAddress({ ...good, pincode: "56003" }), /pincode/i);
});

test("required fields are reported one at a time", () => {
  assert.match(validateAddress({ ...good, fullName: " " }), /name/i);
  assert.match(validateAddress({ ...good, state: "" }), /state/i);
  assert.match(validateAddress({ ...good, district: "" }), /district/i);
});

test("map-service state names are matched to the names the server accepts", () => {
  assert.equal(matchState("karnataka"), "Karnataka");
  assert.equal(matchState("NCT of Delhi"), "Delhi");
  assert.equal(matchState("Orissa"), "Odisha");
  assert.equal(matchState("Dadra & Nagar Haveli & Daman & Diu"), "Dadra and Nagar Haveli and Daman and Diu");
  assert.equal(matchState("Atlantis"), "");
  assert.equal(matchState(""), "");
});
