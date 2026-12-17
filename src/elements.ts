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
  return h("span", { class: "chip", "data-state": state }, h("span", { class: "icon", "aria-hidden": "true" }, ICON[state]), verdictLabel(s, state));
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
  const a = h("a", { href, target: "_blank", rel: "noopener noreferrer" }, s.selfVerifyLink, h("span", { class: "sr" }, " " + s.opensNewTab));
  if (cls) a.setAttribute("class", cls);
  return a;
}

async function fetchText(url: string): Promise<string> {
  const r = await fetch(url, { credentials: "omit", headers: { accept: "application/json, text/plain" } });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return r.text();
}

abstract class IdemcoreBase extends HTMLBase {
  static get observedAttributes(): string[] { return ["receipt", "src", "log-src", "locale", "theme", "verify-url", "state", "mode"]; }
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
  attributeChangedCallback(): void { if (this.isConnected) this.refresh(); }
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
  private copyBtn(s: Strings, label: string, value: string): HTMLElement {
    const b = h("button", { type: "button", class: "ghost", "aria-label": s.copy + ": " + label }, s.copy);
    b.addEventListener("click", () => {
      const done = () => { b.textContent = s.copied; setTimeout(() => { b.textContent = s.copy; }, 1500); };
      const c = (navigator as Navigator & { clipboard?: Clipboard }).clipboard;
      if (c && c.writeText) c.writeText(value).then(done, () => undefined);
    });
    return b;
  }
  private hashRow(s: Strings, label: string, value: string): HTMLElement[] {
    return [h("dt", {}, label), h("dd", {}, h("code", { title: value }, short(value)), this.copyBtn(s, label, value))];
  }
  protected render(): void {
    const s = this.strings, loc = pickLocale(this.getAttribute("locale")), st = this.state, r = this.currentReceipt();
    const card = h("article", { class: "card", part: "card", "aria-label": s.title });
    card.append(h("div", { class: "head" }, h("h2", {}, s.title), h("span", { role: "status", "aria-live": "polite" }, chip(s, st))));
    if (st === "verified" || st === "not_verified") {
      card.append(h("p", { class: "verdict" }, s.result + ": ", h("span", { class: "out", "data-state": st }, st === "verified" ? s.pass : s.fail)));
    } else if (st === "could_not_check") {
      card.append(h("p", { class: "msg", role: "alert" }, reasonText(s, this.last?.reason)));
    }
    if (r) {
      const dl = h("dl");
      if (typeof r.issued_at === "string") dl.append(h("dt", {}, s.date), h("dd", {}, h("time", { datetime: r.issued_at }, fmtDate(r.issued_at, loc))));
      for (const [k, lbl] of HASHES) if (typeof r[k] === "string" && r[k]) dl.append(...this.hashRow(s, s[lbl], r[k] as string));
      const ref = typeof r.log_chain === "string" ? r.log_chain : typeof r.chain_digest === "string" ? r.chain_digest : undefined;
      if (ref) dl.append(...this.hashRow(s, s.reference, ref));
      card.append(dl);
    }
    if (st === "not_verified" && this.last?.errors.length) {
      const ul = h("ul");
      for (const e of this.last.errors) ul.append(h("li", {}, e));
      card.append(h("details", {}, h("summary", {}, s.why), ul));
    }
    card.append(h("p", { class: "foot" }, s.howTo + " ", verifyLink(s, this.verifyUrl)));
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
    this.btn.textContent = st === "idle" || st === "checking" ? s.verifyButton : s.verifyAgain;
    if (st === "checking") { this.btn.setAttribute("aria-disabled", "true"); this.btn.setAttribute("aria-busy", "true"); }
    else { this.btn.removeAttribute("aria-disabled"); this.btn.removeAttribute("aria-busy"); }
    const out = this.out!;
    out.setAttribute("data-state", st);
    if (st === "checking") out.replaceChildren(bits(s.checking));
    else if (st === "verified") out.replaceChildren(s.pass);
    else if (st === "not_verified") out.replaceChildren(s.fail);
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
