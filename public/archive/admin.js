// Loaded by index.html only for ?admin=1, Shift+M, or a tab that already
// holds a key. Asks for the key, checks it with the server, and only then
// fetches the editor (GET /api/portfolio/admin-ui, which also requires the
// key). Visitors never load this file.
//
// From the moment it loads, it owns file drops on the page: dropping files
// before the key is entered never makes the browser open the file. Dropped
// files are held and handed to the editor once it's unlocked.

const KEY_STORE = "portfolio-admin-key";
const SETUP_STEPS = {
  PORTFOLIO_ADMIN_KEY:
    "Vercel dashboard → linc-productions → Settings → Environment Variables → Add: Key PORTFOLIO_ADMIN_KEY, a long random value, Environment Production → Save → Deployments → ⋯ on the latest → Redeploy.",
  BLOB_READ_WRITE_TOKEN:
    "Vercel dashboard → linc-productions → Storage → Create Database → Blob → name it, Create → Connect to project (Production, Preview, Development) → Deployments → ⋯ on the latest → Redeploy.",
};

let page = null;
let started = false;
let held = [];          // files dropped before unlocking
let editorDrop = null;  // the editor's addFiles, once it's running
let ui = null;

export default async function admin(api) {
  page = api;
  api.hooks.prompt = () => { if (!started) ask(); };
  injectStyles();
  catchDrops();

  await api.ready;

  let stored = null;
  try { stored = sessionStorage.getItem(KEY_STORE); } catch {}
  if (stored) {
    const result = await check(stored);
    if (result.ok) { await launch(stored, result.missing); return; }
    forget();
    if (result.missing) { showLocked(); showProblem(result.missing); return; }
  }
  showLocked();
  if (api.prompt || held.length) ask();
}

// POST /api/portfolio/auth → { ok, missing? }. 503 means the server itself
// isn't configured (no PORTFOLIO_ADMIN_KEY).
async function check(candidate) {
  if (!candidate) return { ok: false };
  let r;
  try {
    r = await fetch("/api/portfolio/auth", { method: "POST", headers: { "x-admin-key": candidate }, cache: "no-store" });
  } catch {
    return { ok: false, offline: true };
  }
  let body = {};
  try { body = await r.json(); } catch {}
  if (r.status === 503) return { ok: false, missing: body.missing || ["PORTFOLIO_ADMIN_KEY"] };
  return { ok: r.ok, missing: body.missing || [] };
}

async function launch(key, missing) {
  if (started) return;
  const r = await fetch("/api/portfolio/admin-ui", { headers: { "x-admin-key": key }, cache: "no-store" });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const url = URL.createObjectURL(new Blob([await r.text()], { type: "text/javascript" }));
  try {
    const mod = await import(url);
    const files = held;
    held = [];
    editorDrop = await mod.default(page, key, { missing: missing || [], files });
    started = true;
    hideLocked();
    if (held.length) { editorDrop(held); held = []; }
  } finally {
    URL.revokeObjectURL(url);
  }
}

function editorOn() { return started || !!(page && page.hooks.onFrameClick); }

function forget() { try { sessionStorage.removeItem(KEY_STORE); } catch {} }

// ── File drops before the editor is running ──────────────────────────
function catchDrops() {
  const overlay = el("div", "adm-drop");
  overlay.innerHTML = "<div><strong>Drop to add to portfolio</strong><span>Enter the admin key to start the upload.</span></div>";
  document.body.appendChild(overlay);
  let depth = 0;
  const isFiles = (e) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");
  const hide = () => { depth = 0; overlay.classList.remove("on"); };

  window.addEventListener("dragenter", (e) => {
    if (editorOn() || !isFiles(e)) return;
    e.preventDefault();
    depth++;
    overlay.classList.add("on");
  });
  window.addEventListener("dragover", (e) => {
    if (editorOn() || !isFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  });
  window.addEventListener("dragleave", (e) => {
    if (editorOn() || !isFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (!depth) hide();
  });
  window.addEventListener("drop", (e) => {
    if (editorOn() || !isFiles(e)) return;
    e.preventDefault();
    hide();
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;
    held.push(...files);
    if (ui) ui.count.textContent = `${held.length} file${held.length === 1 ? "" : "s"} waiting`;
    ask();
  });
}

// ── Locked state: a small chip so it's obvious admin isn't active yet ─
function showLocked() {
  if (started || document.getElementById("adm-locked")) return;
  const chip = el("button", "adm-locked");
  chip.type = "button";
  chip.innerHTML = '<span class="dot"></span>Admin locked · Unlock';
  chip.addEventListener("click", ask);
  document.body.appendChild(chip);
}
function hideLocked() { document.getElementById("adm-locked")?.remove(); }

function showProblem(missing) {
  document.getElementById("adm-problem")?.remove();
  const box = el("div", "adm-problem");
  box.setAttribute("role", "alert");
  box.innerHTML = "<strong>Uploads can't work yet: the server is missing configuration.</strong>";
  for (const name of missing) {
    const p = document.createElement("p");
    p.innerHTML = `<code>${name}</code> isn't set. `;
    p.appendChild(document.createTextNode(SETUP_STEPS[name] || "Add it in Vercel → Settings → Environment Variables, then redeploy."));
    box.appendChild(p);
  }
  document.body.appendChild(box);
}

// ── Key prompt ───────────────────────────────────────────────────────
function ask() {
  if (started || document.getElementById("adm-gate")) return;
  const wrap = el("div", "adm-gate");
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.innerHTML = `<form><h2>Admin</h2>
    <input type="password" autocomplete="current-password" aria-label="Admin key" placeholder="Admin key" required>
    <small class="count"></small>
    <p role="alert"></p>
    <div class="row"><button type="button" data-cancel>Cancel</button><button type="submit">Unlock</button></div></form>`;
  document.body.appendChild(wrap);

  const form = wrap.querySelector("form");
  const input = wrap.querySelector("input");
  const error = wrap.querySelector("p");
  const submit = wrap.querySelector("button[type=submit]");
  ui = { count: wrap.querySelector(".count") };
  if (held.length) ui.count.textContent = `${held.length} file${held.length === 1 ? "" : "s"} waiting`;
  const close = () => { wrap.remove(); ui = null; document.removeEventListener("keydown", onKey); showLocked(); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", onKey);
  wrap.querySelector("[data-cancel]").addEventListener("click", close);
  wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
  input.focus();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    submit.disabled = true;
    error.textContent = "";
    const candidate = input.value.trim();
    try {
      const result = await check(candidate);
      if (result.offline) { error.textContent = "Couldn't reach the server. Check your connection and try again."; return; }
      if (result.missing && !result.ok) { close(); showProblem(result.missing); return; }
      if (!result.ok) { error.textContent = "That key is wrong."; input.select(); return; }
      try { sessionStorage.setItem(KEY_STORE, candidate); } catch {}
      document.removeEventListener("keydown", onKey);
      wrap.remove();
      ui = null;
      await launch(candidate, result.missing);
    } catch {
      error.textContent = "The editor couldn't load. Reload the page and try again.";
    } finally {
      submit.disabled = false;
    }
  });
}

function el(tag, id) {
  const node = document.createElement(tag);
  if (id) node.id = id;
  return node;
}

function injectStyles() {
  const style = document.createElement("style");
  style.textContent = `
    #adm-gate { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; padding: 1rem; background: rgba(0,0,0,.72); backdrop-filter: blur(6px); }
    #adm-gate form { width: min(100%, 24rem); background: #000; border: 1px solid var(--line-strong); border-radius: 6px; padding: 1.5rem; font: 400 .875rem/1.5 var(--sans); }
    #adm-gate h2 { font: 400 1.5rem/1.1 var(--serif); margin-bottom: 1rem; }
    #adm-gate input { width: 100%; font: 400 .9rem/1.4 var(--sans); color: var(--paper); background: var(--panel); border: 1px solid var(--line-strong); border-radius: 3px; padding: .65rem .75rem; }
    #adm-gate input:focus { outline: none; border-color: var(--signal); }
    #adm-gate .count { display: block; color: var(--signal); font-size: .75rem; margin-top: .5rem; min-height: 1em; }
    #adm-gate p { color: #ff8a80; font-size: .8rem; min-height: 1.2em; margin: .25rem 0 .5rem; }
    #adm-gate .row { display: flex; justify-content: flex-end; gap: .5rem; }
    #adm-gate button, #adm-locked { font: 500 .75rem/1 var(--sans); padding: .55rem .9rem; border-radius: 999px; border: 1px solid var(--line-strong); color: var(--paper); background: rgba(5,5,5,.85); }
    #adm-gate button[type=submit] { background: var(--paper); color: var(--ink); border-color: var(--paper); }
    #adm-locked { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(1rem + env(safe-area-inset-bottom, 0px)); z-index: 70; display: inline-flex; align-items: center; gap: .5rem; cursor: pointer; }
    #adm-locked .dot { width: 7px; height: 7px; border-radius: 99px; background: #ffb547; }
    #adm-locked:hover { border-color: var(--signal); }
    #adm-drop { position: fixed; inset: 0; z-index: 85; pointer-events: none; display: grid; place-items: center; border: 2px dashed rgba(53,183,255,.6); background: rgba(5,12,20,.45); opacity: 0; transition: opacity .2s; }
    #adm-drop.on { opacity: 1; }
    #adm-drop div { display: grid; gap: .35rem; text-align: center; padding: 1rem 1.4rem; border-radius: 12px; background: rgba(0,0,0,.85); border: 1px solid var(--line-strong); }
    #adm-drop strong { font: 400 1.6rem/1.1 var(--serif); color: var(--paper); }
    #adm-drop span { font: 400 .78rem/1.4 var(--sans); color: var(--muted); }
    #adm-problem { position: fixed; left: 1rem; right: 1rem; top: calc(4.5rem + env(safe-area-inset-top, 0px)); z-index: 88; max-width: 44rem; margin: 0 auto; padding: 1rem 1.2rem; border-radius: 6px; background: #1a0606; border: 1px solid #ff6b5e; color: var(--paper); font: 400 .82rem/1.55 var(--sans); }
    #adm-problem strong { display: block; margin-bottom: .4rem; color: #ff8a80; }
    #adm-problem p { margin-top: .35rem; }
    #adm-problem code { color: var(--signal); }
  `;
  document.head.appendChild(style);
}
