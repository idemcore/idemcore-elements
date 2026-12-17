import { build } from "esbuild";
import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
const common = { bundle: true, target: ["es2020"], legalComments: "none", logLevel: "warning" };
// npm entries: ESM, @idemcore/sdk stays an external dependency.
await build({ ...common, entryPoints: ["src/index.ts", "src/define.ts"], outdir: "dist", format: "esm", external: ["@idemcore/sdk"], splitting: true, chunkNames: "chunks/[name]-[hash]" });
// Script tag: one self-contained file, SDK bundled.
await build({ ...common, entryPoints: ["src/browser.ts"], outfile: "dist/idemcore-elements.min.js", format: "iife", globalName: "IdemcoreElements", minify: true });
await build({ ...common, entryPoints: ["src/browser.ts"], outfile: "dist/idemcore-elements.esm.js", format: "esm", minify: true });
execSync("npx tsc -p tsconfig.json", { stdio: "inherit" });
console.log("built dist/");
