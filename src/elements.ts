// Three framework-agnostic custom elements. DOM is built with createElement and textContent
// (no innerHTML, no eval), so receipt content can never inject markup.
import { checkReceipt, readInput, type Reason, type Verdict, type VerdictResult } from "./verify.js";
import { STRINGS, pickLocale, type Strings } from "./i18n.js";
import { applyStyles } from "./styles.js";

const HTMLBase = (typeof HTMLElement !== "undefined" ? HTMLElement : class {}) as typeof HTMLElement;
export const DEFAULT_VERIFY_URL = "https://idemcore.net/verify";
export type ViewState = Verdict | "checking" | "idle";

type Child = Node | string | null | undefined | false;
function h(tag: string, attrs: Record<string, string> = {}, ...kids: Child[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const k of kids) if (k !== null && k !== undefined && k !== false) el.append(typeof k === "string" ? document.createTextNode(k) : k);
  return el;
}

const SVG_NS = "http://www.w3.org/2000/svg";
/** Decorative inline SVG icon (built with createElementNS, never markup strings). */
function icon(name: string, paths: string[], extra: Record<string, string> = {}): SVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  const attrs: Record<string, string> = { viewBox: "0 0 16 16", width: "14", height: "14", fill: "none", stroke: "currentColor",
    "stroke-width": "1.5", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", focusable: "false", class: "ic ic-" + name, ...extra };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  for (const d of paths) { const p = document.createElementNS(SVG_NS, "path"); p.setAttribute("d", d); svg.append(p); }
  return svg;
}
const ICONS = {
  copy: () => icon("copy", ["M5.5 5.5V3.75A1.25 1.25 0 0 1 6.75 2.5h5.5a1.25 1.25 0 0 1 1.25 1.25v5.5a1.25 1.25 0 0 1-1.25 1.25H10.5",
    "M3.75 5.5h5.5a1.25 1.25 0 0 1 1.25 1.25v5.5a1.25 1.25 0 0 1-1.25 1.25h-5.5A1.25 1.25 0 0 1 2.5 12.25v-5.5A1.25 1.25 0 0 1 3.75 5.5Z"]),
  check: () => icon("check", ["M3.25 8.5 6.5 11.5 12.75 4.75"]),
  chevron: () => icon("chevron", ["M6 3.75 10.25 8 6 12.25"]),
  external: () => icon("external", ["M6.5 3.5H4A1.5 1.5 0 0 0 2.5 5v7A1.5 1.5 0 0 0 4 13.5h7A1.5 1.5 0 0 0 12.5 12V9.5", "M9.5 2.5h4v4", "M13.25 2.75 7.5 8.5"]),
  json: () => icon("json", ["M6 2.75c-1.5 0-2 .75-2 2v1.5c0 .75-.5 1.25-1.25 1.75C3.5 8.5 4 9 4 9.75v1.5c0 1.25.5 2 2 2",
    "M10 2.75c1.5 0 2 .75 2 2v1.5c0 .75.5 1.25 1.25 1.75-.75.5-1.25 1-1.25 1.75v1.5c0 1.25-.5 2-2 2"]),
};
/** Small Idemcore mark: a 3x3 grid of bits with the diagonal lit. */
function mark(): SVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 16 16", width: "16", height: "16", "aria-hidden": "true", focusable: "false", class: "mark" })) svg.setAttribute(k, v);
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
    const r = document.createElementNS(SVG_NS, "rect");
    for (const [k, v] of Object.entries({ x: String(1 + x * 5), y: String(1 + y * 5), width: "4", height: "4", rx: "1", class: x + y === 2 || (x === 0 && y === 0) || (x === 2 && y === 2) ? "on" : "off" })) r.setAttribute(k, v);
    svg.append(r);
  }
  return svg;
}

/** Idemcore running-bits loader: small orange squares lighting up in a wave. */
export function bits(label: string): HTMLElement {
  const b = h("span", { class: "bits", "data-loader": "running-bits" });
  for (let i = 0; i < 8; i++) b.append(h("i", { "aria-hidden": "true" }));
  b.append(h("span", { class: "sr" }, label));
  return b;
}

const ICON: Record<Verdict, string> = { verified: "\u2713", not_verified: "\u2715", could_not_check: "?" };
export function verdictLabel(s: Strings, v: Verdict): string {
  return v === "verified" ? s.verified : v === "not_verified" ? s.notVerified : s.couldNotCheck;
}
function chip(s: Strings, state: ViewState): HTMLElement {
  if (state === "checking" || state === "idle") return h("span", { class: "chip", "data-state": "checking" }, bits(s.checking));
  const glyph = state === "verified" ? icon("check", ["M3.25 8.5 6.5 11.5 12.75 4.75"], { class: "icon ic ic-check" }) : h("span", { class: "icon", "aria-hidden": "true" }, ICON[state]);
  return h("span", { class: "chip", "data-state": state }, glyph, verdictLabel(s, state));
}
export function reasonText(s: Strings, r: Reason | undefined): string {
  switch (r) {
    case "no_receipt": return s.noReceipt;
    case "bad_json": return s.badJson;
    case "fetch_failed": return s.fetchFailed;
    case "no_crypto": return s.noCrypto;
    default: return s.error;
  }
}
function safeUrl(v: string | null): string {
  if (!v) return DEFAULT_VERIFY_URL;
  try { const u = new URL(v, typeof location !== "undefined" ? location.href : DEFAULT_VERIFY_URL); return u.protocol === "https:" || u.protocol === "http:" ? u.href : DEFAULT_VERIFY_URL; }
  catch { return DEFAULT_VERIFY_URL; }
}
function verifyLink(s: Strings, href: string, cls?: string): HTMLElement {
  const a = h("a", { href, target: "_blank", rel: "noopener noreferrer" }, h("span", { class: "lnk" }, s.selfVerifyLink), ICONS.external(), h("span", { class: "sr" }, " " + s.opensNewTab));
  a.setAttribute("class", cls ? cls + " vlink" : "vlink");
  return a;
}

async function fetchText(url: string): Promise<string> {
  const r = await fetch(url, { credentials: "omit", headers: { accept: "application/json, text/plain" } });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.text();
}

async function copyText(value: string): Promise<boolean> {
  const c = (navigator as Navigator & { clipboard?: Clipboard }).clipboard;
  if (!c || !c.writeText) return false;
  try { await c.writeText(value); return true; } catch { return false; }
}

abstract class IdemcoreBase extends HTMLBase {
  static get observedAttributes(): string[] { return ["receipt", "src", "log-src", "locale", "theme", "verify-url", "state", "mode", "expanded"]; }
  protected root: ShadowRoot;
  protected view: HTMLElement;
  protected _receipt: unknown = undefined;
  protected _logText: string | undefined = undefined;
  protected _keys: unknown = undefined;
  protected state: ViewState = "idle";
  protected last: VerdictResult | undefined;
  private seq = 0;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: "open" });
    applyStyles(this.root);
    this.view = document.createElement("div");
    this.root.append(this.view);
    // Values set on the element before the tag was defined (upgrade pattern).
    const self = this as unknown as Record<string, unknown>;
    for (const [p, field] of [["receipt", "_receipt"], ["logText", "_logText"], ["keys", "_keys"]] as const) {
      if (Object.prototype.hasOwnProperty.call(this, p)) { const v = self[p]; delete self[p]; self[field] = v; }
    }
  }
  /** Receipt object, JSON string, or share/API response with receipt and log_text. */
  get receipt(): unknown { return this._receipt; }
  set receipt(v: unknown) { this._receipt = v; this.refresh(); }
  /** Public token log text (optional): adds the log commitment check. */
  get logText(): string | undefined { return this._logText; }
  set logText(v: string | undefined) { this._logText = v; this.refresh(); }
  /** Trusted public keys (JWK, JWK array or JWKS). Default: the SDK's bundled Idemcore production key. */
  get keys(): unknown { return this._keys; }
  set keys(v: unknown) { this._keys = v; this.refresh(); }
  /** Last verdict, if any. */
  get verdict(): VerdictResult | undefined { return this.last; }

  protected get strings(): Strings { return STRINGS[pickLocale(this.getAttribute("locale"))]; }
  protected get verifyUrl(): string { return safeUrl(this.getAttribute("verify-url")); }
  connectedCallback(): void { this.refresh(); }
  attributeChangedCallback(name?: string): void {
    if (name === "expanded") { this.onExpandedChange(); return; }
    if (this.isConnected) this.refresh();
  }
  protected onExpandedChange(): void { /* receipt card */ }
  protected abstract autoVerify(): boolean;
  protected refresh(): void {
    if (!this.isConnected) return;
    if (this.autoVerify()) void this.verify(); else this.render();
  }
  protected currentReceipt(): Record<string, unknown> | undefined {
    return readInput(this._receipt ?? this.getAttribute("receipt") ?? undefined).receipt ?? this.last?.receipt;
  }
  /** Run the check now. Resolves with the verdict and fires an "idemcore-verdict" event. Never throws. */
  async verify(): Promise<VerdictResult> {
    const my = ++this.seq;
    this.state = "checking";
    this.render();
    let res: VerdictResult;
    let input: unknown = this._receipt ?? this.getAttribute("receipt") ?? undefined;
    let logText = this._logText;
    let failed = false;
    const src = this.getAttribute("src"), logSrc = this.getAttribute("log-src");
    try {
      if (input === undefined && src) input = await fetchText(src);
      if (logText === undefined && logSrc) logText = await fetchText(logSrc);
    } catch { failed = true; }
    res = failed ? { verdict: "could_not_check", ok: false, errors: [], reason: "fetch_failed" }
      : await checkReceipt(input, { keys: this._keys, logText });
    if (my !== this.seq) return res;
    this.last = res;
    this.state = res.verdict;
    this.render();
    this.dispatchEvent(new CustomEvent("idemcore-verdict", { detail: res, bubbles: true, composed: true }));
    return res;
  }
  protected abstract render(): void;
}

/** <idemcore-badge>: verified / not verified / could not check. */
export class IdemcoreBadge extends IdemcoreBase {
  protected autoVerify(): boolean { return !this.fixedState(); }
  private fixedState(): Verdict | undefined {
    const s = this.getAttribute("state");
    return s === "verified" || s === "not_verified" || s === "could_not_check" ? s : undefined;
  }
  protected render(): void {
    const s = this.strings, st = this.fixedState() ?? this.state;
    this.view.replaceChildren(h("span", { role: "status", "aria-live": "polite", part: "badge" }, chip(s, st)));
    this.view.setAttribute("data-state", st);
  }
}

const HASHES: [string, keyof Strings][] = [
  ["prompt_hash", "promptHash"], ["output_token_hash", "outputHash"], ["output_text_hash", "outputTextHash"],
  ["weights_hash", "weightsHash"], ["params_hash", "paramsHash"],
];
function short(hx: string): string { return hx.length > 24 ? hx.slice(0, 12) + "\u2026" + hx.slice(-8) : hx; }
function fmtDate(iso: string, locale: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  try { return new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(d) + " UTC"; }
  catch { return iso; }
}

/** <idemcore-receipt>: a receipt's public fields and its verification result. */
export class IdemcoreReceipt extends IdemcoreBase {
  protected autoVerify(): boolean { return true; }
  /** User's own open/closed choice for the hash drawer (null: follow the "expanded" attribute). */
  private userOpen: boolean | null = null;
  private drawer: HTMLDetailsElement | undefined;

  /** Whether the cryptographic hash drawer starts open (the "expanded" attribute). */
  get expanded(): boolean { return this.hasAttribute("expanded"); }
  set expanded(v: boolean) { if (v) this.setAttribute("expanded", ""); else this.removeAttribute("expanded"); }
  protected onExpandedChange(): void {
    this.userOpen = null;
    if (this.drawer) this.drawer.open = this.expanded;
  }

  private copyBtn(s: Strings, label: string, value: string, opts: { text?: string; done?: string; cls?: string; icon?: () => SVGElement } = {}): HTMLElement {
    const idle = opts.text ?? s.copy, doneText = opts.done ?? s.copied;
    const lab = h("span", { class: "lbl" }, idle);
    const b = h("button", { type: "button", class: "copy" + (opts.cls ? " " + opts.cls : ""), "aria-label": s.copy + ": " + label, title: idle },
      h("span", { class: "ic-wrap", "aria-hidden": "true" }, (opts.icon ?? ICONS.copy)()), lab);
    let timer: ReturnType<typeof setTimeout> | undefined;
    b.addEventListener("click", () => {
      void copyText(value).then((ok) => {
        if (!ok) return;
        b.setAttribute("data-copied", "");
        b.querySelector(".ic-wrap")!.replaceChildren(ICONS.check());
        lab.textContent = doneText;
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          b.removeAttribute("data-copied");
          b.querySelector(".ic-wrap")!.replaceChildren((opts.icon ?? ICONS.copy)());
          lab.textContent = idle;
        }, 1600);
      });
    });
    return b;
  }
  private hashRow(s: Strings, label: string, value: string): HTMLElement[] {
    return [h("dt", {}, label), h("dd", {}, h("code", { title: value }, short(value)), this.copyBtn(s, label, value))];
  }
  protected render(): void {
    const s = this.strings, loc = pickLocale(this.getAttribute("locale")), st = this.state, r = this.currentReceipt();
    const card = h("article", { class: "card", part: "card", "aria-label": s.title });
    card.append(h("header", { class: "head", part: "header" },
      h("div", { class: "brand" }, mark(), h("h2", {}, s.title)),
      h("span", { role: "status", "aria-live": "polite" }, chip(s, st))));

    const body = h("div", { class: "body" });
    const hashes: [string, string][] = [];
    if (r) for (const [k, lbl] of HASHES) if (typeof r[k] === "string" && r[k]) hashes.push([s[lbl] as string, r[k] as string]);
    const ref = r ? (typeof r.log_chain === "string" ? r.log_chain : typeof r.chain_digest === "string" ? r.chain_digest : undefined) : undefined;

    if (st === "checking" || st === "idle") {
      body.append(h("div", { class: "summary checking" }, bits(s.checking), h("span", { class: "checking-label", "aria-hidden": "true" }, s.checking)));
    } else {
      const sum = h("dl", { class: "summary" });
      if (st === "verified" || st === "not_verified") {
        sum.append(h("dt", {}, s.result + ": "), h("dd", {}, h("span", { class: "out pill-out", "data-state": st }, st === "verified" ? s.pass : s.fail)));
      }
      if (r && typeof r.issued_at === "string") sum.append(h("dt", {}, s.date), h("dd", {}, h("time", { datetime: r.issued_at }, fmtDate(r.issued_at, loc))));
      if (ref) sum.append(...this.hashRow(s, s.reference, ref));
      if (sum.childNodes.length) body.append(sum);
    }
    if (st === "could_not_check") body.append(h("p", { class: "msg", role: "alert" }, reasonText(s, this.last?.reason)));

    this.drawer = undefined;
    if (hashes.length || ref) {
      const rows: [string, string][] = ref ? [...hashes, [s.reference, ref]] : hashes;
      const dl = h("dl", { class: "hash-list" });
      for (const [label, value] of rows) dl.append(...this.hashRow(s, label, value));
      const d = h("details", { class: "drawer", part: "hashes" },
        h("summary", {}, ICONS.chevron(), h("span", {}, s.hashes), h("span", { class: "count" }, "(" + rows.length + ")")),
        h("div", { class: "drawer-body" }, dl)) as HTMLDetailsElement;
      d.open = this.userOpen ?? this.expanded;
      d.addEventListener("toggle", () => { if (d.isConnected) this.userOpen = d.open; });
      this.drawer = d;
      body.append(d);
    }
    if (st === "not_verified" && this.last?.errors.length) {
      const ul = h("ul");
      for (const e of this.last.errors) ul.append(h("li", {}, e));
      body.append(h("details", { class: "why" }, h("summary", {}, ICONS.chevron(), h("span", {}, s.why)), ul));
    }
    card.append(body);

    const foot = h("footer", { class: "foot" }, h("p", { class: "how" }, s.howTo + " ", verifyLink(s, this.verifyUrl)));
    if (r) {
      let json = "";
      try { json = JSON.stringify(r, null, 2); } catch { json = ""; }
      if (json) foot.append(this.copyBtn(s, s.copyJson, json, { text: s.copyJson, done: s.copiedJson, cls: "json", icon: ICONS.json }));
    }
    card.append(foot);
    this.view.replaceChildren(card);
    this.view.setAttribute("data-state", st);
  }
}

/** <idemcore-verify-button>: verify in the browser and show PASS/FAIL, or (mode="link") link to idemcore.net/verify. */
export class IdemcoreVerifyButton extends IdemcoreBase {
  private btn: HTMLButtonElement | undefined;
  private out: HTMLElement | undefined;
  private link: HTMLElement | undefined;
  protected autoVerify(): boolean { return false; }
  protected refresh(): void { if (this.state !== "checking") { this.state = "idle"; this.last = undefined; } super.refresh(); }
  protected render(): void {
    const s = this.strings;
    if (this.getAttribute("mode") === "link") {
      this.btn = undefined; this.out = undefined;
      this.view.replaceChildren(verifyLink(s, this.verifyUrl, "as-button"));
      return;
    }
    if (!this.btn || !this.btn.isConnected) {
      this.btn = h("button", { type: "button", class: "primary", part: "button" }) as HTMLButtonElement;
      this.btn.addEventListener("click", () => { if (this.state !== "checking") void this.verify(); });
      this.out = h("span", { role: "status", "aria-live": "polite", class: "out", part: "result" });
      this.view.replaceChildren(h("div", { class: "row" }, this.btn, this.out));
      this.link = undefined;
    }
    const st = this.state;
    const label = st === "idle" || st === "checking" ? s.verifyButton : s.verifyAgain;
    if (st === "checking") this.btn.replaceChildren(bits(s.checking), h("span", { class: "btn-label" }, label));
    else this.btn.replaceChildren(h("span", { class: "btn-label" }, label));
    if (st === "checking") { this.btn.setAttribute("aria-disabled", "true"); this.btn.setAttribute("aria-busy", "true"); }
    else { this.btn.removeAttribute("aria-disabled"); this.btn.removeAttribute("aria-busy"); }
    const out = this.out!;
    out.setAttribute("data-state", st);
    out.classList.toggle("pill-out", st === "verified" || st === "not_verified");
    if (st === "checking") out.replaceChildren(bits(s.checking));
    else if (st === "verified") out.replaceChildren(ICONS.check(), s.pass);
    else if (st === "not_verified") out.replaceChildren(icon("x", ["M4.5 4.5 11.5 11.5", "M11.5 4.5 4.5 11.5"]), s.fail);
    else if (st === "could_not_check") out.replaceChildren(s.couldNotCheck + " \u2014 " + reasonText(s, this.last?.reason));
    else out.replaceChildren();
    const row = this.view.firstElementChild!;
    const newLink = verifyLink(s, this.verifyUrl);
    if (this.link) this.link.replaceWith(newLink); else row.append(newLink);
    this.link = newLink;
  }
}

export const TAGS = { badge: "idemcore-badge", receipt: "idemcore-receipt", button: "idemcore-verify-button" } as const;
/** Register the three custom elements (safe to call more than once). */
export function defineElements(registry: CustomElementRegistry | undefined = typeof customElements !== "undefined" ? customElements : undefined): void {
  if (!registry) return;
  if (!registry.get(TAGS.badge)) registry.define(TAGS.badge, IdemcoreBadge);
  if (!registry.get(TAGS.receipt)) registry.define(TAGS.receipt, IdemcoreReceipt);
  if (!registry.get(TAGS.button)) registry.define(TAGS.button, IdemcoreVerifyButton);
}
