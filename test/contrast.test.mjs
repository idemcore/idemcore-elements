// WCAG AA contrast for every text/background pair in both themes (4.5:1 text, 3:1 focus ring).
import { test } from "node:test";
import assert from "node:assert/strict";
import { TOKENS } from "../dist/index.js";

function lum(hex) {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
export function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }

for (const theme of ["light", "dark"]) {
  const t = TOKENS[theme];
  const pairs = [["fg", "bg"], ["muted", "bg"], ["okFg", "okBg"], ["failFg", "failBg"], ["unkFg", "unkBg"], ["btnFg", "btnBg"], ["link", "bg"], ["okFg", "bg"], ["failFg", "bg"], ["unkFg", "bg"]];
  for (const [f, b] of pairs) test(theme + ": " + f + " on " + b + " >= 4.5", () => assert.ok(ratio(t[f], t[b]) >= 4.5, ratio(t[f], t[b]).toFixed(2)));
  test(theme + ": focus ring >= 3", () => assert.ok(ratio(t.focus, t.bg) >= 3));
  test(theme + ": loader squares >= 3 (non-text)", () => assert.ok(ratio(t.bits, t.bg) >= 3, ratio(t.bits, t.bg).toFixed(2)));
}
