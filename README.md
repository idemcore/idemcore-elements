# @idemcore/elements

UI building blocks for Idemcore receipts: a **receipt viewer**, a **verified badge** and a **self-verify button**.
They are standard custom elements, so they work with any framework (React, Vue, Svelte, Angular) or none, from a
script tag or from npm, with TypeScript types.

> Status: 0.1.0, prepared for npm. Released through the publish workflow (trusted publishing).

Tiếng Việt: xem [phần tiếng Việt](#tiếng-việt) bên dưới hoặc [docs/vi/README.md](docs/vi/README.md).

## What the elements show

Evidence on screen is limited to: the verified chip, PASS/FAIL, hashes, the reference digest, the date, and how to
check the receipt yourself. Other receipt fields are not displayed.

## Install

```sh
npm install @idemcore/elements
```

Script tag: build once (`npm run build` is listed below) and self-host `dist/idemcore-elements.min.js`:

```html
<script src="/assets/idemcore-elements.min.js"><\/script>
```

The script-tag build registers the elements and exposes `window.IdemcoreElements`.

## Quickstart

### HTML

```html
<idemcore-badge src="/receipts/rcpt_123.json"></idemcore-badge>
<idemcore-receipt src="/receipts/rcpt_123.json" locale="vi"></idemcore-receipt>
<idemcore-verify-button src="/receipts/rcpt_123.json"></idemcore-verify-button>
<script src="/assets/idemcore-elements.min.js"><\/script>
```

### npm / bundler

```ts
import { defineElements, checkReceipt } from "@idemcore/elements";
defineElements();

const el = document.querySelector("idemcore-receipt")!;
el.receipt = apiResponse.receipt;   // or the whole response: { receipt, log_text }
el.logText = apiResponse.log_text;  // optional: also checks the log commitment
el.addEventListener("idemcore-verdict", (e) => console.log(e.detail.verdict));

// Without UI:
const v = await checkReceipt(apiResponse);   // { verdict: "verified" | "not_verified" | "could_not_check", ... }
```

Or import `@idemcore/elements/define` to register the elements as a side effect.

React example: `<idemcore-badge ref={(el) => el && (el.receipt = receipt)} />`.

## Components

| Tag | What it does |
| --- | --- |
| `<idemcore-receipt>` | Receipt card: chip, PASS/FAIL, date, hashes, reference digest, how to self-verify. Checks on load. |
| `<idemcore-badge>` | Chip with three states: **Verified**, **Not verified**, **Could not check**. Checks on load. |
| `<idemcore-verify-button>` | Button that checks in the browser and shows PASS/FAIL, next to a link to idemcore.net/verify. With `mode="link"` it is a link to idemcore.net/verify. |

### Props (all three elements)

| Attribute | Property | Type | Default | Description |
| --- | --- | --- | --- | --- |
| `receipt` | `receipt` | object or JSON string | | The receipt, or an API/share response with `receipt` and `log_text`. |
| `src` | | URL | | Load the receipt JSON from a URL (sent without credentials). |
| `log-src` | `logText` | URL / string | | Public token log. When given, the log commitment is checked too. |
| | `keys` | JWK, JWK array or JWKS | bundled Idemcore production key | Trusted public keys. |
| `locale` | | `en` or `vi` | browser language | UI language. |
| `theme` | | `light`, `dark` or unset | unset (follows the system) | Color theme. |
| `verify-url` | | URL | `https://idemcore.net/verify` | Self-verify link (http/https URLs are accepted). |

Element-specific: `<idemcore-badge state="verified|not_verified|could_not_check">` shows a known state without
checking. `<idemcore-verify-button mode="local|link">` (default `local`).

Methods and events: `el.verify()` runs the check and resolves with the result; `el.verdict` holds the last result;
each check fires `idemcore-verdict` (bubbles, composed) with the result in `event.detail`.

JS API: `checkReceipt(input, { keys?, logText? })`, `defineElements()`, `setStyleNonce(nonce)`, `STRINGS`, `TOKENS`.

### Verdicts

| Verdict | Meaning |
| --- | --- |
| `verified` | The signature checks against a trusted key, and the log commitment matches when a log is given. |
| `not_verified` | The check found a problem: a changed field, an untrusted key, a log mismatch or a malformed receipt. |
| `could_not_check` | No receipt, invalid JSON, the receipt could not be loaded, or the browser cannot check Ed25519 signatures. |

The check is `verifyReceipt` from the published SDK (`@idemcore/sdk` 0.5). `test/parity.test.mjs` runs the published
open verifier (`idemcore-verify` 0.5.1) next to it on the published sample receipts and on tampered copies; the
verdicts must match and every tampered copy must FAIL.

## Theming

Set CSS custom properties on the element or any ancestor:

```css
idemcore-receipt { --idemcore-btn-bg: #1f3a8a; --idemcore-btn-fg: #ffffff; --idemcore-font: Inter, sans-serif; }
```

Properties: `--idemcore-bg`, `-fg`, `-muted`, `-border`, `-ok-fg`, `-ok-bg`, `-fail-fg`, `-fail-bg`, `-unk-fg`,
`-unk-bg`, `-btn-bg`, `-btn-fg`, `-link`, `-focus`, `-bits` (loader squares), `-font`, `-font-size`, `-mono`.
Parts for `::part()`: `card`, `badge`, `button`, `result`. The default light and dark tokens meet WCAG AA contrast
(checked in `test/contrast.test.mjs`). If you override colors, keep text at 4.5:1 or more.

## Accessibility

- Native `<button>` and `<a>` elements: keyboard focus, Enter/Space, visible focus ring.
- Results are announced through `role="status"` / `aria-live="polite"`; error states use `role="alert"`.
- Icons are decorative (`aria-hidden`); every state has a text label in English and Vietnamese.
- The loading state is the Idemcore running-bits loader (small orange squares lighting up in a wave) with a
  screen-reader label; motion slows down under `prefers-reduced-motion`.
- Layout wraps down to 320 px wide.

## Security notes

- Checks run locally in the browser with WebCrypto. The receipt is not sent anywhere, except that `src` / `log-src`
  fetch the URLs you give them (without credentials).
- No `innerHTML`, no `eval`: receipt content is rendered as text.
- CSP: works under `script-src 'self'; style-src 'self'` (styles use constructable stylesheets). For browsers
  without them, call `setStyleNonce(nonce)` so the fallback `<style>` carries your nonce.
- Trust: by default the bundled Idemcore production public key from the SDK. Pass `keys` to pin your own key set.
- A badge on a web page is a statement made by that page. For an independent check, verify the receipt yourself at
  idemcore.net/verify or with `pip install idemcore-verify`.
- `verify-url` accepts http/https URLs; anything else falls back to idemcore.net/verify.

## Development

```sh
npm install
scripts/setup-verifier.sh      # installs idemcore-verify 0.5.1 in .venv-verify for the parity tests
npm test                       # build + all tests
python3 -m http.server         # then open /demo/ (preview page, not deployed)
```

## Releasing

Push a tag `v<version>` that matches `package.json` (for example `v0.1.0`). `.github/workflows/publish.yml` then runs
the tests and `npm pack --dry-run`, and publishes with npm provenance through OIDC (GitHub environment `npm`).
Provenance needs a public repository; while the repository is private the workflow stops before publishing.
A manual run of the workflow is a dry run by default.

## Tiếng Việt

Bộ thành phần giao diện cho biên nhận Idemcore: **xem biên nhận**, **huy hiệu đã xác minh** (Đã xác minh / Không xác
minh được / Chưa kiểm tra được) và **nút tự xác minh** (kiểm tra ngay trong trình duyệt, hiện ĐẠT/KHÔNG ĐẠT, kèm liên
kết idemcore.net/verify). Dùng được qua thẻ script hoặc npm, có kiểu TypeScript. Đặt `locale="vi"` để hiện tiếng Việt.
Hướng dẫn đầy đủ: [docs/vi/README.md](docs/vi/README.md).

## License

Apache-2.0
