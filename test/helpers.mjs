import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync, spawnSync } from "node:child_process";

export const FIX = join(dirname(fileURLToPath(import.meta.url)), "fixtures");
export const J = (n) => JSON.parse(readFileSync(join(FIX, n), "utf8"));
export const T = (n) => readFileSync(join(FIX, n), "utf8");

/** Flip the last hex digit of a field (keeps it valid lowercase hex; the signature or commitment check has to catch it). */
export function flipHex(s) { const c = s.at(-1); return s.slice(0, -1) + (c === "0" ? "1" : "0"); }

/** Published samples: the public test vectors of idemcore-verifier (tests/vectors) and the SDK's r6 chat vector. */
export function samples() {
  const R = J("r6_draft_receipt.json"), RO = J("r6_draft_receipt_optional.json"), SHARE = J("r6_draft_share.json"), CHAT = J("r6_chat_vector.json");
  const LOG = T("r6_draft.log"), KEY = J("r6_draft_test_key.jwk.json"), KEY_OPT = J("r6_draft_optional_key.jwk.json");
  const base = [
    { name: "r6_draft_receipt", receipt: R, log: LOG, key: KEY },
    { name: "r6_draft_receipt_optional", receipt: RO, log: LOG, key: KEY_OPT },
    { name: "r6_draft_share", receipt: SHARE.receipt, log: SHARE.log_text, key: KEY },
    { name: "r6_chat_vector", receipt: CHAT.receipt, log: CHAT.log_text, key: CHAT.public_jwk },
  ];
  const out = [];
  for (const s of base) {
    out.push({ ...s, expect: true });
    out.push({ ...s, name: s.name + " tampered output_token_hash", receipt: { ...s.receipt, output_token_hash: flipHex(s.receipt.output_token_hash) }, expect: false });
    out.push({ ...s, name: s.name + " tampered log_chain", receipt: { ...s.receipt, log_chain: flipHex(s.receipt.log_chain) }, expect: false });
    out.push({ ...s, name: s.name + " tampered issued_at", receipt: { ...s.receipt, issued_at: "2026-12-05T10:44:30.755Z" }, expect: false });
    const lines = s.log.split("\n");
    const i = lines.findIndex((l) => /^\d/.test(l) || /^[0-9a-f]+\s/.test(l));
    if (i >= 0) {
      const t = lines.slice(); t[i] = t[i].replace(/[0-9a-f](?=[^0-9a-f]*$)/, (c) => (c === "0" ? "1" : "0"));
      if (t[i] !== lines[i]) out.push({ ...s, name: s.name + " tampered log", log: t.join("\n"), expect: false });
    }
  }
  out.push({ name: "r6_draft_receipt wrong key", receipt: R, log: LOG, key: KEY_OPT, expect: false });
  return out;
}

/** The published open verifier, idemcore-verify 0.5.1. Fails closed: throws when it is not available. */
export function pyVerifier() {
  const cands = [process.env.IDEMCORE_VERIFY_PY, join(FIX, "..", "..", ".venv-verify", "bin", "python"), "python3"].filter(Boolean);
  for (const py of cands) {
    const r = spawnSync(py, ["-m", "idemcore_verify", "--version"], { encoding: "utf8" });
    if (r.status === 0 && /0\.5\.1/.test(r.stdout + r.stderr)) return py;
  }
  throw new Error("idemcore-verify 0.5.1 not found: run scripts/setup-verifier.sh (or set IDEMCORE_VERIFY_PY)");
}

export function pyVerdict(py, s) {
  const d = mkdtempSync(join(tmpdir(), "idc-el-"));
  writeFileSync(join(d, "r.json"), JSON.stringify(s.receipt));
  writeFileSync(join(d, "log.txt"), s.log);
  writeFileSync(join(d, "k.json"), JSON.stringify(s.key));
  const r = spawnSync(py, ["-m", "idemcore_verify", "receipt", "--experimental-r6", "--json", "--key", join(d, "k.json"), join(d, "r.json"), join(d, "log.txt")], { encoding: "utf8" });
  let ok = false;
  try { ok = JSON.parse(r.stdout.trim().split("\n").at(-1)).ok === true; } catch { ok = false; }
  return { ok: ok && r.status === 0, status: r.status };
}

/** Minimal DOM for component tests (jsdom). */
export async function dom() {
  const { JSDOM } = await import("jsdom");
  const w = new JSDOM("<!doctype html><html lang='en'><head><title>t</title></head><body><main></main></body></html>", { pretendToBeVisual: true }).window;
  for (const k of ["window", "document", "HTMLElement", "customElements", "CustomEvent", "Node", "Event", "KeyboardEvent", "MouseEvent", "location"]) {
    Object.defineProperty(globalThis, k, { value: k === "window" ? w : w[k], configurable: true, writable: true });
  }
  return w;
}
export const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
export function verdictOf(el) { return new Promise((res) => el.addEventListener("idemcore-verdict", (e) => res(e.detail), { once: true })); }
