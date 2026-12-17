// CSP-friendliness and responsive rules, checked on the built files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CSS_FOR_TEST } from "./css.mjs";

const files = ["dist/idemcore-elements.min.js", "dist/idemcore-elements.esm.js", ...readdirSync("src").map((f) => "src/" + f)];
test("no eval / new Function / innerHTML / document.write / inline style attributes", () => {
  for (const f of files) {
    const s = readFileSync(f, "utf8");
    for (const re of [/\beval\s*\(/, /new\s+Function\s*\(/, /\.innerHTML\b/, /\.outerHTML\s*=/, /insertAdjacentHTML/, /document\.write/, /setAttribute\(\s*["']style["']/, /setTimeout\(\s*["']/]) assert.doesNotMatch(s, re, f + " " + re);
  }
});
test("styles: constructable stylesheet preferred, nonce option for the fallback", () => {
  const s = readFileSync("src/styles.ts", "utf8");
  assert.match(s, /adoptedStyleSheets/); assert.match(s, /nonce/);
});
test("responsive down to 320px: no fixed widths over 320px, wrapping and a narrow layout", () => {
  const css = CSS_FOR_TEST;
  for (const m of css.matchAll(/(?<![-\w])(?:min-)?width:(\d+)px/g)) assert.ok(Number(m[1]) <= 320, m[0]);
  assert.match(css, /overflow-wrap:anywhere/); assert.match(css, /flex-wrap:wrap/); assert.match(css, /@media \(max-width:420px\)/);
});
test("dark theme and system preference supported; reduced motion respected", () => {
  const css = CSS_FOR_TEST;
  assert.match(css, /:host\(\[theme=dark\]\)/); assert.match(css, /prefers-color-scheme:dark/); assert.match(css, /prefers-reduced-motion/);
});
test("no plain loading text or spinner in the source", () => {
  for (const f of readdirSync("src")) assert.doesNotMatch(readFileSync("src/" + f, "utf8"), /Loading|Đang tải|spinner/i, f);
});
