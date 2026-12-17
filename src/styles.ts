// Styles live in constructable stylesheets (adoptedStyleSheets), which a strict CSP allows without
// 'unsafe-inline'. Older browsers get a <style> element; pass a nonce with setStyleNonce() for those.
export const TOKENS = {
  light: {
    bg: "#ffffff", fg: "#1a1a1a", muted: "#4d4d4d", border: "#c8c8c8",
    okFg: "#0b6b2e", okBg: "#e7f5ec", failFg: "#a8231b", failBg: "#fdecea", unkFg: "#4a4a4a", unkBg: "#efefef",
    btnBg: "#b93d0a", btnFg: "#ffffff", link: "#1d4ed8", focus: "#1d4ed8", bits: "#f26b1d",
  },
  dark: {
    bg: "#141414", fg: "#f2f2f2", muted: "#b8b8b8", border: "#3d3d3d",
    okFg: "#7ee2a8", okBg: "#0f2a1a", failFg: "#ff9b91", failBg: "#3a1310", unkFg: "#d6d6d6", unkBg: "#2a2a2a",
    btnBg: "#fb923c", btnFg: "#1a1a1a", link: "#93b4ff", focus: "#93b4ff", bits: "#ff8a3d",
  },
} as const;

function vars(t: Record<string, string>): string {
  return Object.entries(t).map(([k, v]) => "--idc-" + k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()) + ":var(--idemcore-" +
    k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()) + "," + v + ");").join("");
}

export const CSS = ":host{" + vars(TOKENS.light) + "display:inline-block;max-width:100%;box-sizing:border-box;" +
  "font-family:var(--idemcore-font,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif);font-size:var(--idemcore-font-size,14px);line-height:1.45;color:var(--idc-fg)}" +
  ":host([theme=dark]){" + vars(TOKENS.dark) + "}" +
  "@media (prefers-color-scheme:dark){:host(:not([theme=light]):not([theme=dark])){" + vars(TOKENS.dark) + "}}" +
  ":host([hidden]){display:none}" +
  "*,*::before,*::after{box-sizing:border-box}" +
  ".sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}" +
  ".chip{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;font-weight:600;border:1px solid transparent;white-space:nowrap}" +
  ".chip[data-state=verified]{color:var(--idc-ok-fg);background:var(--idc-ok-bg);border-color:var(--idc-ok-fg)}" +
  ".chip[data-state=not_verified]{color:var(--idc-fail-fg);background:var(--idc-fail-bg);border-color:var(--idc-fail-fg)}" +
  ".chip[data-state=could_not_check]{color:var(--idc-unk-fg);background:var(--idc-unk-bg);border-color:var(--idc-unk-fg)}" +
  ".chip[data-state=checking]{background:transparent;border-color:var(--idc-border)}" +
  ".icon{font-size:1em;line-height:1}" +
  ".bits{display:inline-flex;gap:3px;align-items:center;vertical-align:middle}" +
  ".bits i{display:block;width:6px;height:6px;border-radius:1px;background:var(--idc-bits);opacity:.2;animation:idc-wave 1.1s ease-in-out infinite}" +
  ".bits i:nth-child(2){animation-delay:.1s}.bits i:nth-child(3){animation-delay:.2s}.bits i:nth-child(4){animation-delay:.3s}" +
  ".bits i:nth-child(5){animation-delay:.4s}.bits i:nth-child(6){animation-delay:.5s}.bits i:nth-child(7){animation-delay:.6s}.bits i:nth-child(8){animation-delay:.7s}" +
  "@keyframes idc-wave{0%,60%,100%{opacity:.2}30%{opacity:1}}" +
  "@media (prefers-reduced-motion:reduce){.bits i{animation-duration:2.4s}}" +
  ".card{display:block;width:100%;min-width:0;max-width:640px;background:var(--idc-bg);border:1px solid var(--idc-border);border-radius:10px;padding:14px 16px}" +
  ".head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin:0 0 10px}" +
  ".head h2{font-size:1.05em;margin:0;font-weight:650}" +
  ".verdict{margin:0 0 10px;font-weight:700}" +
  "dl{margin:0;display:grid;grid-template-columns:minmax(0,max-content) minmax(0,1fr);gap:6px 12px;align-items:center}" +
  "dt{color:var(--idc-muted);font-weight:500}dd{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}" +
  "code{font-family:var(--idemcore-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:.92em;overflow-wrap:anywhere}" +
  "@media (max-width:420px){dl{grid-template-columns:minmax(0,1fr)}dt{margin-top:4px}}" +
  "button{font:inherit;cursor:pointer;border-radius:8px;min-height:32px}" +
  "button.primary{background:var(--idc-btn-bg);color:var(--idc-btn-fg);border:1px solid var(--idc-btn-bg);padding:6px 14px;font-weight:600}" +
  "button.ghost{background:transparent;color:var(--idc-link);border:1px solid var(--idc-border);padding:2px 8px;min-height:28px;font-size:.88em}" +
  "button:disabled{cursor:default;opacity:.85}" +
  "a{color:var(--idc-link);text-underline-offset:2px}" +
  "a.as-button{display:inline-block;text-decoration:none;background:var(--idc-btn-bg);color:var(--idc-btn-fg);padding:6px 14px;border-radius:8px;font-weight:600}" +
  ":focus-visible{outline:3px solid var(--idc-focus);outline-offset:2px}" +
  ".row{display:flex;flex-wrap:wrap;align-items:center;gap:10px}" +
  ".out{font-weight:700}.out[data-state=verified]{color:var(--idc-ok-fg)}.out[data-state=not_verified]{color:var(--idc-fail-fg)}.out[data-state=could_not_check]{color:var(--idc-unk-fg)}" +
  ".msg{margin:8px 0 0;color:var(--idc-fg)}" +
  "details{margin-top:10px}summary{cursor:pointer;color:var(--idc-link)}details ul{margin:6px 0 0;padding-left:18px}" +
  ".foot{margin:12px 0 0;color:var(--idc-muted);font-size:.92em}";

let nonce: string | undefined;
/** Nonce for the <style> fallback in browsers without constructable stylesheets (strict CSP). */
export function setStyleNonce(n: string | undefined): void { nonce = n; }

let sheet: CSSStyleSheet | null | undefined;
export function applyStyles(root: ShadowRoot): void {
  if (sheet === undefined) {
    try {
      const s = new CSSStyleSheet();
      s.replaceSync(CSS);
      sheet = "adoptedStyleSheets" in root ? s : null;
    } catch { sheet = null; }
  }
  if (sheet) { (root as ShadowRoot & { adoptedStyleSheets: CSSStyleSheet[] }).adoptedStyleSheets = [sheet]; return; }
  const el = document.createElement("style");
  if (nonce) el.setAttribute("nonce", nonce);
  el.textContent = CSS;
  root.appendChild(el);
}
