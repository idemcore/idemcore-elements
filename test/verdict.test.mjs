import { test } from "node:test";
import assert from "node:assert/strict";
import { checkReceipt, readInput, _resetCryptoProbe } from "../dist/index.js";

test("could_not_check: no receipt, bad JSON, non-object", async () => {
  assert.equal((await checkReceipt(undefined)).reason, "no_receipt");
  assert.equal((await checkReceipt("")).reason, "no_receipt");
  assert.equal((await checkReceipt("{not json")).reason, "bad_json");
  assert.equal((await checkReceipt([1, 2])).reason, "bad_json");
  for (const v of [undefined, "{x", [1]]) assert.equal((await checkReceipt(v)).verdict, "could_not_check");
});

test("could_not_check when the runtime has no Ed25519 WebCrypto", async () => {
  const orig = Object.getOwnPropertyDescriptor(globalThis, "crypto");
  Object.defineProperty(globalThis, "crypto", { value: { subtle: { importKey: async () => { throw new Error("NotSupportedError"); } } }, configurable: true });
  _resetCryptoProbe();
  try {
    const r = await checkReceipt({ receipt_version: "r2" });
    assert.equal(r.verdict, "could_not_check");
    assert.equal(r.reason, "no_crypto");
  } finally { Object.defineProperty(globalThis, "crypto", orig); _resetCryptoProbe(); }
});

test("not_verified (never verified) for a malformed receipt object", async () => {
  const r = await checkReceipt({ receipt_version: "r9" });
  assert.equal(r.verdict, "not_verified");
  assert.ok(r.errors.length > 0);
});

test("readInput unwraps share JSON", () => {
  const r = readInput({ receipt: { a: 1 }, log_text: "L" });
  assert.deepEqual(r.receipt, { a: 1 });
  assert.equal(r.logText, "L");
});
