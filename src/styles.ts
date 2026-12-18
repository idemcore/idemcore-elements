// Styles live in constructable stylesheets (adoptedStyleSheets), which a strict CSP allows without
// 'unsafe-inline'. Older browsers get a <style> element; pass a nonce with setStyleNonce() for those.
export const TOKENS = {
  light: {
    bg: "#ffffff", fg: "#1c1917", muted: "#57534e", border: "#e7e5e4",
    surface: "#fafaf9", surfaceBorder: "#eeedeb", codeBg: "#f5f5f4",
    okFg: "#0b6b2e", okBg: "#eaf6ee", failFg: "#a8231b", failBg: "#fdecea", unkFg: "#4a4a4a", unkBg: "#f1f1f0",
    btnBg: "#c2410c", btnFg: "#ffffff", btnHover: "#9a3412", link: "#c2410c", focus: "#c2410c", bits: "#ea580c", accent: "#c2410c",
  },
  dark: {
    bg: "#141414", fg: "#f5f5f4", muted: "#a8a29e", border: "#2e2e2e",
    surface: "#1b1b1b", surfaceBorder: "#262626", codeBg: "#1f1f1f",
    okFg: "#7ee2a8", okBg: "#0f2a1a", failFg: "#ff9b91", failBg: "#3a1310", unkFg: "#d6d6d6", unkBg: "#2a2a2a",
    btnBg: "#fb923c", btnFg: "#1c1917", btnHover: "#fdba74", link: "#fb923c", focus: "#fb923c", bits: "#ff8a3d", accent: "#fb923c",
  },
} as const;

const kebab = (k: string) => k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
function vars(t: Record<string, string>): string {
  return Object.entries(t).map(([k, v]) => "--idc-" + kebab(k) + ":var(--idemcore-" + kebab(k) + "," + v + ");").join("");
}

// Extra host-themeable properties that are not colors (sizes, type, elevation).
const EXTRA = "--idc-radius:var(--idemcore-radius,12px);--idc-radius-sm:var(--idemcore-radius-sm,7px);" +
  "--idc-shadow:var(--idemcore-shadow,0 1px 2px rgba(28,25,23,.05),0 1px 3px rgba(28,25,23,.04));" +
  "--idc-card-width:var(--idemcore-card-width,640px);";

export const CSS = ":host{" + vars(TOKENS.light) + EXTRA + "display:inline-block;max-width:100%;box-sizing:border-box;" +
  "font-family:var(--idemcore-font,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif);font-size:var(--idemcore-font-size,14px);line-height:1.5;color:var(--idc-fg);" +
  "-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}" +
  ":host([theme=dark]){" + vars(TOKENS.dark) + "}" +
  "@media (prefers-color-scheme:dark){:host(:not([theme=light]):not([theme=dark])){" + vars(TOKENS.dark) + "}}" +
  ":host([hidden]){display:none}" +
  "*,*::before,*::after{box-sizing:border-box}" +
  ".sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}" +
  // status chip
  ".chip{display:inline-flex;align-items:center;gap:5px;padding:2px 9px 2px 7px;border-radius:999px;font-weight:600;font-size:.86em;line-height:1.5;border:1px solid transparent;white-space:nowrap;letter-spacing:.005em}" +
  ".chip .icon{width:13px;height:13px;flex:none}" +
  ".chip[data-state=verified]{color:var(--idc-ok-fg);background:var(--idc-ok-bg);border-color:color-mix(in srgb,var(--idc-ok-fg) 28%,transparent)}" +
  ".chip[data-state=not_verified]{color:var(--idc-fail-fg);background:var(--idc-fail-bg);border-color:color-mix(in srgb,var(--idc-fail-fg) 28%,transparent)}" +
  ".chip[data-state=could_not_check]{color:var(--idc-unk-fg);background:var(--idc-unk-bg);border-color:color-mix(in srgb,var(--idc-unk-fg) 22%,transparent)}" +
  ".chip[data-state=checking]{background:var(--idc-surface);border-color:var(--idc-border);padding:5px 10px}" +
  "@supports not (border-color:color-mix(in srgb,red 20%,transparent)){.chip[data-state=verified],.chip[data-state=not_verified],.chip[data-state=could_not_check]{border-color:currentColor}}" +
  ".icon{font-size:1em;line-height:1}" +
  // running-bits loader
  ".bits{display:inline-flex;gap:3px;align-items:center;vertical-align:middle}" +
  ".bits i{display:block;width:6px;height:6px;border-radius:1.5px;background:var(--idc-bits);opacity:.2;animation:idc-wave 1.1s ease-in-out infinite}" +
  ".bits i:nth-child(2){animation-delay:.1s}.bits i:nth-child(3){animation-delay:.2s}.bits i:nth-child(4){animation-delay:.3s}" +
  ".bits i:nth-child(5){animation-delay:.4s}.bits i:nth-child(6){animation-delay:.5s}.bits i:nth-child(7){animation-delay:.6s}.bits i:nth-child(8){animation-delay:.7s}" +
  "@keyframes idc-wave{0%,60%,100%{opacity:.2}30%{opacity:1}}" +
  "@media (prefers-reduced-motion:reduce){.bits i{animation-duration:2.4s}}" +
  // card

  ".card{display:block;width:100%;min-width:0;max-width:var(--idc-card-width);background:var(--idc-bg);border:1px solid var(--idc-border);border-radius:var(--idc-radius);box-shadow:var(--idc-shadow);overflow:hidden}" +
  ".head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin:0;padding:10px 16px;background:var(--idc-surface);border-bottom:1px solid var(--idc-surface-border)}" +
  ".brand{display:inline-flex;align-items:center;gap:8px;min-width:0}" +
  ".mark{flex:none;display:block}" +
  ".mark rect.on{fill:var(--idc-accent)}.mark rect.off{fill:var(--idc-accent);opacity:.22}" +
  ".head h2{font-size:.96em;margin:0;font-weight:600;letter-spacing:-.005em}" +
  ".body{padding:14px 16px 6px}" +
  "dl{margin:0;display:grid;grid-template-columns:minmax(0,max-content) minmax(0,1fr);gap:8px 16px;align-items:center}" +
  "dt{color:var(--idc-muted);font-weight:500;font-size:.93em}dd{margin:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}" +
  ".summary dd{font-variant-numeric:tabular-nums}" +
  ".summary.checking{display:flex;align-items:center;gap:10px;padding:4px 0 8px;color:var(--idc-muted)}" +
  "code{font-family:var(--idemcore-mono,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);font-size:.88em;overflow-wrap:anywhere;background:var(--idc-code-bg);border:1px solid var(--idc-surface-border);border-radius:5px;padding:1px 6px;color:var(--idc-fg)}" +
  "@media (max-width:420px){dl{grid-template-columns:minmax(0,1fr);gap:2px 0}dt{margin-top:6px}dd{margin-bottom:2px}.head,.body{padding-left:12px;padding-right:12px}.foot{padding-left:12px;padding-right:12px}}" +
  // result
  ".out{font-weight:650}.out[data-state=verified]{color:var(--idc-ok-fg)}.out[data-state=not_verified]{color:var(--idc-fail-fg)}.out[data-state=could_not_check]{color:var(--idc-unk-fg)}" +
  ".pill-out{display:inline-flex;align-items:center;gap:4px;font-size:.86em;letter-spacing:.02em;padding:1px 8px;border-radius:6px;border:1px solid currentColor}" +
  ".pill-out .ic{width:12px;height:12px}" +
  ".out[data-state=verified].pill-out{background:var(--idc-ok-bg)}.out[data-state=not_verified].pill-out{background:var(--idc-fail-bg)}" +
  // buttons
  "button{font:inherit;cursor:pointer;border-radius:var(--idc-radius-sm);min-height:32px}" +
  "button.primary{display:inline-flex;align-items:center;gap:8px;background:var(--idc-btn-bg);color:var(--idc-btn-fg);border:1px solid var(--idc-btn-bg);padding:6px 14px;font-weight:600;box-shadow:0 1px 1px rgba(0,0,0,.06);transition:background-color .15s ease,border-color .15s ease}" +
  "button.primary:hover{background:var(--idc-btn-hover);border-color:var(--idc-btn-hover)}" +
  "button.primary[aria-busy=true]{cursor:progress}" +
  "button.primary .bits i{background:currentColor}" +
  "button:disabled{cursor:default;opacity:.85}" +
  "button.copy{display:inline-flex;align-items:center;gap:5px;background:transparent;color:var(--idc-muted);border:1px solid transparent;padding:2px 7px;min-height:26px;font-size:.84em;font-weight:500;border-radius:6px;transition:background-color .15s ease,color .15s ease,border-color .15s ease}" +
  "button.copy:hover{background:var(--idc-code-bg);color:var(--idc-fg);border-color:var(--idc-border)}" +
  "button.copy .ic-wrap{display:inline-flex}.button.copy .ic,.ic{flex:none}" +
  "button.copy[data-copied]{color:var(--idc-ok-fg)}" +
  "button.copy.json{border-color:var(--idc-border);background:var(--idc-bg);color:var(--idc-fg);min-height:30px;padding:3px 10px;font-size:.86em;white-space:nowrap}" +
  "button.copy.json:hover{background:var(--idc-surface)}" +
  "button.copy.json[data-copied]{color:var(--idc-ok-fg);border-color:color-mix(in srgb,var(--idc-ok-fg) 40%,transparent)}" +
  // links
  "a.vlink{display:inline-flex;align-items:center;gap:4px;color:var(--idc-link);text-decoration:none;font-weight:500;border-radius:4px}" +
  "a.vlink .lnk{text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--idc-link) 35%,transparent);text-underline-offset:3px;text-decoration-thickness:1px}" +
  "a.vlink:hover .lnk{text-decoration-color:currentColor}" +
  "a.vlink .ic{width:12px;height:12px;opacity:.8}" +
  "a.as-button{display:inline-flex;text-decoration:none;background:var(--idc-btn-bg);color:var(--idc-btn-fg);padding:6px 14px;border-radius:var(--idc-radius-sm);font-weight:600;min-height:32px}" +
  "a.as-button .lnk{text-decoration:none}a.as-button:hover{background:var(--idc-btn-hover)}" +
  ":focus-visible{outline:2px solid var(--idc-focus);outline-offset:2px}" +
  ".row{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px}" +
  ".msg{margin:10px 0 4px;padding:8px 10px;border-radius:var(--idc-radius-sm);background:var(--idc-unk-bg);color:var(--idc-fg)}" +
  // hash drawer
  "details.drawer,details.why{margin:10px 0 4px;border-top:1px solid var(--idc-surface-border)}" +
  "details.why{border-top:0;margin-top:8px}" +
  "summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:6px;padding:9px 2px;color:var(--idc-fg);font-weight:500;font-size:.93em;border-radius:6px;user-select:none}" +
  "summary::-webkit-details-marker{display:none}" +
  "summary:hover{color:var(--idc-accent)}" +
  "summary .ic-chevron{width:13px;height:13px;color:var(--idc-muted);transition:transform .18s ease}" +
  "details[open]>summary .ic-chevron{transform:rotate(90deg)}" +
  "summary .count{color:var(--idc-muted);font-variant-numeric:tabular-nums}" +
  ".drawer-body{padding:2px 0 8px}" +
  "details .hash-list{padding:8px 10px;background:var(--idc-surface);border:1px solid var(--idc-surface-border);border-radius:var(--idc-radius-sm)}" +
  "@media (prefers-reduced-motion:no-preference){details[open]>.drawer-body,details[open]>ul{animation:idc-open .18s ease-out}}" +
  "@keyframes idc-open{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}" +
  "details ul{margin:0 0 8px;padding:8px 10px 8px 28px;background:var(--idc-fail-bg);color:var(--idc-fail-fg);border-radius:var(--idc-radius-sm);font-size:.92em}" +
  // footer
  ".foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;margin:8px 0 0;padding:10px 16px;border-top:1px solid var(--idc-surface-border);background:var(--idc-surface)}" +
  ".foot .how{margin:0;color:var(--idc-muted);font-size:.88em;flex:1 1 220px;min-width:0}";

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
