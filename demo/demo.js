// Preview wiring. Loads the synthetic samples and sets them on the elements.
(async () => {
  const get = (p) => fetch(p).then((r) => (p.endsWith(".json") ? r.json() : r.text()));
  const [receipt, log, key] = await Promise.all([get("../test/fixtures/r6_draft_receipt.json"), get("../test/fixtures/r6_draft.log"), get("../test/fixtures/r6_draft_test_key.jwk.json")]);
  const last = receipt.output_token_hash.slice(-1);
  const bad = { ...receipt, output_token_hash: receipt.output_token_hash.slice(0, -1) + (last === "0" ? "1" : "0") };
  const results = {};
  const set = (id, r) => {
    const el = document.getElementById(id);
    el.addEventListener("idemcore-verdict", (e) => { results[id] = e.detail.verdict; document.body.setAttribute("data-results", JSON.stringify(results)); });
    el.keys = key; el.logText = log; el.receipt = r;
  };
  ["b-ok", "r-ok", "v-ok"].forEach((id) => set(id, receipt));
  ["b-bad", "r-bad", "v-bad"].forEach((id) => set(id, bad));
  document.getElementById("b-none").addEventListener("idemcore-verdict", (e) => { results["b-none"] = e.detail.verdict; document.body.setAttribute("data-results", JSON.stringify(results)); });
  const all = () => document.querySelectorAll("idemcore-badge, idemcore-receipt, idemcore-verify-button");
  const picked = (name) => { const i = document.querySelector('input[name="' + name + '"]:checked'); return i ? i.value : ""; };
  const pick = (name, v) => { const i = document.querySelector('input[name="' + name + '"][value="' + v + '"]'); if (i) i.checked = true; };
  let locale = "en";
  const applyTheme = () => {
    const v = picked("theme"); document.body.className = v;
    all().forEach((el) => (v ? el.setAttribute("theme", v) : el.removeAttribute("theme")));
  };
  const applyLocale = () => {
    locale = picked("locale") || "en";
    document.documentElement.lang = locale;
    all().forEach((el) => el.setAttribute("locale", locale));
    document.querySelectorAll("[data-en]").forEach((n) => { if (!n.hasAttribute("data-copied")) n.textContent = n.getAttribute("data-" + locale); });
  };
  const applyCard = () => {
    const ex = picked("card") === "expanded";
    document.querySelectorAll("idemcore-receipt").forEach((el) => (ex ? el.setAttribute("expanded", "") : el.removeAttribute("expanded")));
  };
  document.getElementById("theme").addEventListener("change", applyTheme);
  document.getElementById("locale").addEventListener("change", applyLocale);
  document.getElementById("card").addEventListener("change", applyCard);
  document.querySelectorAll(".snip-copy").forEach((b) => b.addEventListener("click", () => {
    const code = document.getElementById(b.getAttribute("data-target"));
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(code.textContent).then(() => {
      b.setAttribute("data-copied", ""); b.textContent = locale === "vi" ? "Đã chép" : "Copied";
      setTimeout(() => { b.removeAttribute("data-copied"); b.textContent = b.getAttribute("data-" + locale); }, 1600);
    }, () => undefined);
  }));
  const q = new URLSearchParams(location.search);
  if (q.get("theme")) { pick("theme", q.get("theme")); applyTheme(); }
  if (q.get("locale")) { pick("locale", q.get("locale")); }
  if (q.get("expanded") === "1" || q.get("card") === "expanded") { pick("card", "expanded"); }
  applyLocale(); applyCard();
  if (q.get("click")) { document.querySelector("#v-ok").shadowRoot.querySelector("button").click(); document.querySelector("#v-bad").shadowRoot.querySelector("button").click(); }
})();
