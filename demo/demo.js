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
  document.getElementById("theme").addEventListener("change", (e) => {
    const v = e.target.value; document.body.className = v;
    all().forEach((el) => (v ? el.setAttribute("theme", v) : el.removeAttribute("theme")));
  });
  document.getElementById("locale").addEventListener("change", (e) => {
    document.documentElement.lang = e.target.value;
    all().forEach((el) => el.setAttribute("locale", e.target.value));
  });
  const q = new URLSearchParams(location.search);
  if (q.get("theme")) { const s = document.getElementById("theme"); s.value = q.get("theme"); s.dispatchEvent(new Event("change")); }
  if (q.get("locale")) { const s = document.getElementById("locale"); s.value = q.get("locale"); s.dispatchEvent(new Event("change")); }
  if (q.get("click")) { document.querySelector("#v-ok").shadowRoot.querySelector("button").click(); document.querySelector("#v-bad").shadowRoot.querySelector("button").click(); }
})();
