# Changelog

## Unreleased

- Receipt card redesign: header bar with the Idemcore mark, title and status chip; summary with result, date and
  reference digest; footer with the self-verify instructions and a **Copy receipt JSON** button.
- Compact by default: the cryptographic hashes are in a collapsible drawer (**Show cryptographic hashes (n)** /
  **Xem chi tiết mã băm (n)**). `<idemcore-receipt expanded>` opens it by default.
- Icon copy buttons with **Copied** / **Đã chép** feedback; links restyled in the Idemcore accent color.
- Running-bits loader shown in the card body and inside the verify button while a check runs.
- New theme variables: `--idemcore-surface`, `-surface-border`, `-code-bg`, `-accent`, `-btn-hover`, `-radius`,
  `-radius-sm`, `-shadow`, `-card-width`. Parts `header` and `hashes`.
- Vietnamese labels without mixed English (Mã tham chiếu, Mã băm câu hỏi, Mã băm đầu ra, ...).
- Preview page: segmented controls for theme, language and compact/expanded, plus copyable HTML and React snippets.

## 0.1.0

- Package author is `Idemcore <dev@idemcore.net>`.
- Publishing runs when a `v*` tag is pushed, with npm provenance through OIDC (environment `npm`).
- CI prints the `npm pack --dry-run` file list.

Initial npm release (prepared; published by the publish workflow).

- Receipt viewer, verified badge and self-verify button as custom elements.
- Verdicts from `@idemcore/sdk` 0.5 `verifyReceipt`; parity tests against `idemcore-verify` 0.5.1.
- EN/VI strings, light/dark themes, CSP-friendly styles, running-bits loader.
