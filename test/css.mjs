import { readFileSync } from "node:fs";
const src = readFileSync(new URL("../dist/idemcore-elements.esm.js", import.meta.url), "utf8");
// The CSS string is bundled as-is; pull out the max-width / theme rules by scanning the bundle text.
export const CSS_FOR_TEST = src;
