// Verdict parity with the published open verifier (idemcore-verify 0.5.1) on the published sample receipts,
// including tampered copies that must FAIL in both.
import { test } from "node:test";
import assert from "node:assert/strict";
import { samples, pyVerifier, pyVerdict, J, flipHex } from "./helpers.mjs";
import { checkReceipt } from "../dist/index.js";
import { verifyReceipt } from "@idemcore/sdk";

const py = pyVerifier();
const S = samples();

test("sample set: 4 published receipts, each with tampered copies", () => {
  assert.equal(S.filter((s) => s.expect).length, 4);
  assert.ok(S.filter((s) => !s.expect).length >= 13);
});

for (const s of S) {
  test("parity: " + s.name + " -> " + (s.expect ? "PASS" : "FAIL"), async () => {
    const pyv = pyVerdict(py, s);
    const el = await checkReceipt(s.receipt, { keys: s.key, logText: s.log });
    assert.equal(pyv.ok, s.expect, "idemcore-verify verdict");
    assert.equal(el.ok, s.expect, "elements verdict " + el.errors.join("; "));
    assert.equal(el.ok, pyv.ok, "same verdict");
    assert.equal(el.verdict, s.expect ? "verified" : "not_verified");
  });
}

test("r1/r2 SDK vectors: same verdict as SDK 0.5 verifyReceipt (the Python 0.5.1 verifier does not check r1/r2)", async () => {
  for (const n of ["vectors_r1.json", "vectors_r2.json"]) {
    const v = J(n);
    for (const r of [v.receipt, { ...v.receipt, prompt_hash: flipHex(v.receipt.prompt_hash) }]) {
      const sdk = await verifyReceipt(r, { keys: v.public_jwk });
      const el = await checkReceipt(r, { keys: v.public_jwk });
      assert.equal(el.ok, sdk.ok, n);
    }
    assert.equal((await checkReceipt(v.receipt, { keys: v.public_jwk })).verdict, "verified", n);
  }
});

test("a sample signed with a test key is not verified against the bundled production key", async () => {
  const s = S[0];
  const r = await checkReceipt(s.receipt, { logText: s.log });
  assert.equal(r.verdict, "not_verified");
});

test("share JSON input (receipt + log_text) is accepted", async () => {
  const share = J("r6_draft_share.json");
  const r = await checkReceipt(JSON.stringify(share), { keys: J("r6_draft_test_key.jwk.json") });
  assert.equal(r.verdict, "verified");
});
