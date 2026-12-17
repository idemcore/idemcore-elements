# Changelog

## 0.1.0

- Package author is `Idemcore <dev@idemcore.net>`.
- Publishing runs when a `v*` tag is pushed, with npm provenance through OIDC (environment `npm`).
- CI prints the `npm pack --dry-run` file list.

Initial npm release (prepared; published by the publish workflow).

- Receipt viewer, verified badge and self-verify button as custom elements.
- Verdicts from `@idemcore/sdk` 0.5 `verifyReceipt`; parity tests against `idemcore-verify` 0.5.1.
- EN/VI strings, light/dark themes, CSP-friendly styles, running-bits loader.
