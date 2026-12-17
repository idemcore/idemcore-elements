// Component behaviour in a DOM (jsdom): three states, PASS/FAIL, loader, locale, keyboard, ARIA, error states, no markup injection.
import { test } from "node:test";
import assert from "node:assert/strict";
import { dom, J, T, flipHex, tick, verdictOf } from "./helpers.mjs";

const w = await dom();
const E = await import("../dist/index.js");
E.defineElements();
const R = J("r6_draft_receipt.json"), LOG = T("r6_draft.log"), KEY = J("r6_draft_test_key.jwk.json");
const BAD = { ...R, output_token_hash: flipHex(R.output_token_hash) };
const main = document.querySelector("main");

function make(tag, attrs = {}, props = {}) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  Object.assign(el, props);
  return el;
}
const text = (el) => el.shadowRoot.textContent.replace(/\s+/g, " ").trim();

test("elements are registered", () => {
  for (const t of ["idemcore-badge", "idemcore-receipt", "idemcore-verify-button"]) assert.ok(customElements.get(t), t);
});

test("badge: running-bits loader while checking, then Verified", async () => {
  const el = make("idemcore-badge", {}, { keys: KEY, logText: LOG, receipt: R });
  const p = verdictOf(el);
  main.append(el);
  const loader = el.shadowRoot.querySelector("[data-loader=running-bits]");
  assert.ok(loader, "loader shown while checking");
  assert.equal(loader.querySelectorAll("i").length, 8);
  assert.doesNotMatch(text(el), /loading|đang tải/i);
  const v = await p;
  assert.equal(v.verdict, "verified");
  const chip = el.shadowRoot.querySelector(".chip");
  assert.equal(chip.dataset.state, "verified");
  assert.match(chip.textContent, /Verified/);
  assert.equal(el.shadowRoot.querySelector("[role=status]").getAttribute("aria-live"), "polite");
  assert.equal(chip.querySelector(".icon").getAttribute("aria-hidden"), "true");
  el.remove();
});

test("badge: tampered receipt -> Not verified", async () => {
  const el = make("idemcore-badge", {}, { keys: KEY, logText: LOG, receipt: BAD });
  const p = verdictOf(el); main.append(el);
  assert.equal((await p).verdict, "not_verified");
  assert.match(text(el), /Not verified/);
  el.remove();
});

test("badge: could not check (no receipt / bad JSON / fetch failure)", async () => {
  for (const [attrs, reason] of [[{}, "no_receipt"], [{ receipt: "{oops" }, "bad_json"], [{ src: "/receipts/missing.json" }, "fetch_failed"]]) {
    globalThis.fetch = async () => { throw new TypeError("network error"); };
    const el = make("idemcore-badge", attrs);
    const p = verdictOf(el); main.append(el);
    const v = await p;
    assert.equal(v.verdict, "could_not_check");
    assert.equal(v.reason, reason);
    assert.match(text(el), /Could not check/);
    el.remove();
  }
});

test("badge: Vietnamese strings with locale=vi, fixed state attribute", async () => {
  const el = make("idemcore-badge", { locale: "vi", state: "verified" });
  main.append(el);
  assert.match(text(el), /Đã xác minh/);
  el.setAttribute("state", "not_verified"); assert.match(text(el), /Không xác minh được/);
  el.setAttribute("state", "could_not_check"); assert.match(text(el), /Chưa kiểm tra được/);
  el.remove();
});

test("receipt viewer: PASS, date, hashes, reference digest, self-verify link; nothing else", async () => {
  const el = make("idemcore-receipt", {}, { keys: KEY, logText: LOG, receipt: R });
  const p = verdictOf(el); main.append(el);
  await p;
  const t = text(el);
  assert.match(t, /Result: PASS/);
  assert.ok(el.shadowRoot.querySelector("time[datetime='" + R.issued_at + "']"));
  for (const k of ["prompt_hash", "output_token_hash", "weights_hash", "params_hash", "log_chain"]) {
    const code = [...el.shadowRoot.querySelectorAll("code")].find((c) => c.title === R[k]);
    assert.ok(code, k);
    assert.ok(code.textContent.length < 64, "shortened on screen");
  }
  assert.match(t, /Reference digest/);
  const a = el.shadowRoot.querySelector("a[href='https://idemcore.net/verify']");
  assert.ok(a); assert.equal(a.getAttribute("rel"), "noopener noreferrer");
  for (const k of ["tenant_id", "model_id", "engine_version", "engine_build", "signature", "key_id", "receipt_id"]) assert.ok(!t.includes(String(R[k])), k + " not shown");
  assert.ok(el.shadowRoot.querySelector("article[aria-label]"));
  assert.ok(el.shadowRoot.querySelector("h2"));
  el.remove();
});

test("receipt viewer: tampered -> FAIL with details; vi locale", async () => {
  const el = make("idemcore-receipt", { locale: "vi" }, { keys: KEY, logText: LOG, receipt: BAD });
  const p = verdictOf(el); main.append(el);
  await p;
  assert.match(text(el), /KHÔNG ĐẠT \(FAIL\)/);
  assert.ok(el.shadowRoot.querySelector("details summary"));
  assert.match(text(el), /idemcore\.net\/verify/);
  el.remove();
});

test("receipt viewer: clear error state when nothing can be checked", async () => {
  const el = make("idemcore-receipt", { receipt: "not json" });
  const p = verdictOf(el); main.append(el); await p;
  const alert = el.shadowRoot.querySelector("[role=alert]");
  assert.ok(alert); assert.match(alert.textContent, /not valid JSON/);
  el.remove();
});

test("no markup injection from receipt content", async () => {
  const evil = { ...R, issued_at: "<img src=x onerror=alert(1)>", prompt_hash: "<script>alert(1)<\/script>" };
  const el = make("idemcore-receipt", {}, { keys: KEY, receipt: evil });
  const p = verdictOf(el); main.append(el); await p;
  assert.equal(el.shadowRoot.querySelector("img"), null);
  assert.equal(el.shadowRoot.querySelector("script"), null);
  el.remove();
});

test("verify button: native button, keyboard-activatable, PASS then FAIL", async () => {
  const el = make("idemcore-verify-button", {}, { keys: KEY, logText: LOG, receipt: R });
  main.append(el);
  const btn = el.shadowRoot.querySelector("button");
  assert.equal(btn.getAttribute("type"), "button");
  assert.equal(btn.textContent, "Verify this receipt");
  btn.focus();
  assert.equal(el.shadowRoot.activeElement, btn, "focusable");
  let p = verdictOf(el);
  btn.click(); // Enter/Space on a native <button> fire click
  assert.ok(el.shadowRoot.querySelector("[data-loader=running-bits]"), "loader while checking");
  assert.equal(btn.getAttribute("aria-busy"), "true");
  await p;
  assert.equal(el.shadowRoot.querySelector("[role=status]").textContent, "PASS");
  assert.equal(el.shadowRoot.activeElement, btn, "focus kept");
  assert.equal(btn.textContent, "Verify again");
  el.receipt = BAD;
  p = verdictOf(el); btn.click(); await p;
  assert.equal(el.shadowRoot.querySelector("[role=status]").textContent, "FAIL");
  assert.ok(el.shadowRoot.querySelector("a[href='https://idemcore.net/verify']"));
  el.remove();
});

test("verify button: link mode, safe verify-url", () => {
  const el = make("idemcore-verify-button", { mode: "link", "verify-url": "javascript:alert(1)", locale: "vi" });
  main.append(el);
  const a = el.shadowRoot.querySelector("a");
  assert.equal(a.getAttribute("href"), "https://idemcore.net/verify");
  assert.match(a.textContent, /Xác minh tại idemcore\.net\/verify/);
  assert.equal(el.shadowRoot.querySelector("button"), null);
  el.remove();
});

test("axe-core: no violations in rendered components (contrast is checked in contrast.test.mjs)", async () => {
  const axe = (await import("axe-core")).default;
  const host = document.createElement("div");
  for (const [tag, props, attrs] of [["idemcore-receipt", { keys: KEY, logText: LOG, receipt: R }, {}], ["idemcore-receipt", { keys: KEY, logText: LOG, receipt: BAD }, {}], ["idemcore-badge", { keys: KEY, receipt: R }, {}], ["idemcore-verify-button", { keys: KEY, receipt: R }, {}], ["idemcore-verify-button", {}, { mode: "link" }]]) {
    const el = make(tag, attrs, props); const p = tag === "idemcore-verify-button" ? null : verdictOf(el);
    main.append(el); if (p) await p;
    const copy = document.createElement("section");
    copy.setAttribute("aria-label", tag + " " + host.childElementCount);
    for (const n of el.shadowRoot.childNodes) if (n.nodeName !== "STYLE") copy.append(n.cloneNode(true));
    host.append(copy); el.remove();
  }
  main.append(host);
  const res = await axe.run(host, { rules: { "color-contrast": { enabled: false } } });
  assert.deepEqual(res.violations.map((v) => v.id + ": " + v.help), []);
  host.remove();
});
