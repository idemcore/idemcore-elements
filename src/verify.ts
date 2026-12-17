// In-browser verdict, built on the published SDK (@idemcore/sdk 0.5) verifyReceipt.
// Same verdict as the open verifier (idemcore-verify 0.5.1) on the published sample receipts; see test/parity.test.mjs.
import { verifyReceipt, type VerificationResult } from "@idemcore/sdk";

export type Verdict = "verified" | "not_verified" | "could_not_check";
export type Reason = "no_receipt" | "bad_json" | "fetch_failed" | "no_crypto" | "error";

export interface VerdictResult {
  verdict: Verdict;
  /** true when verdict is "verified", false otherwise */
  ok: boolean;
  /** Messages from the verifier (for "not_verified"), empty otherwise. */
  errors: string[];
  /** Why the check could not run (for "could_not_check"). */
  reason?: Reason;
  /** The receipt that was checked, when one could be read. */
  receipt?: Record<string, unknown>;
  /** Raw SDK result, for advanced use. */
  result?: VerificationResult;
}

export interface CheckOptions {
  /** Trusted public keys: a JWK, JWK array or JWKS. Default: the SDK's bundled Idemcore production key. */
  keys?: unknown;
  /** Public token log text; when given, the log commitment is checked too. */
  logText?: string;
}

/** Accepts a receipt object, a JSON string, or a share/API response that has receipt (and log_text). */
export function readInput(input: unknown): { receipt?: Record<string, unknown>; logText?: string; reason?: Reason } {
  let v: unknown = input;
  if (v === undefined || v === null || v === "") return { reason: "no_receipt" };
  if (typeof v === "string") {
    try { v = JSON.parse(v); } catch { return { reason: "bad_json" }; }
  }
  if (typeof v !== "object" || v === null || Array.isArray(v)) return { reason: "bad_json" };
  const o = v as Record<string, unknown>;
  if (o.receipt && typeof o.receipt === "object" && !Array.isArray(o.receipt)) {
    return { receipt: o.receipt as Record<string, unknown>, logText: typeof o.log_text === "string" ? o.log_text : undefined };
  }
  return { receipt: o };
}

let ed25519: Promise<boolean> | null = null;
/** true when this runtime's WebCrypto can verify Ed25519 signatures. */
export function canCheckSignatures(): Promise<boolean> {
  if (!ed25519) {
    ed25519 = (async () => {
      try {
        const c = (globalThis as { crypto?: Crypto }).crypto;
        if (!c || !c.subtle) return false;
        const raw = new Uint8Array(32); raw[0] = 1;
        await c.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
        return true;
      } catch { return false; }
    })();
  }
  return ed25519;
}
/** Test hook. */
export function _resetCryptoProbe(): void { ed25519 = null; }

/** Check a receipt and map the result to one of three verdicts. Never throws. */
export async function checkReceipt(input: unknown, opts: CheckOptions = {}): Promise<VerdictResult> {
  const parsed = readInput(input);
  if (!parsed.receipt) return { verdict: "could_not_check", ok: false, errors: [], reason: parsed.reason ?? "no_receipt" };
  const receipt = parsed.receipt;
  if (!(await canCheckSignatures())) return { verdict: "could_not_check", ok: false, errors: [], reason: "no_crypto", receipt };
  const logText = opts.logText ?? parsed.logText;
  try {
    const result = await verifyReceipt(receipt, { keys: opts.keys, logText });
    const errors = Object.values(result.levels).flatMap((l) => l.errors ?? []);
    return result.ok
      ? { verdict: "verified", ok: true, errors: [], receipt, result }
      : { verdict: "not_verified", ok: false, errors: errors.length ? errors : ["verification failed"], receipt, result };
  } catch {
    return { verdict: "could_not_check", ok: false, errors: [], reason: "error", receipt };
  }
}
