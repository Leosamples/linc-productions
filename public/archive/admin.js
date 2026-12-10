// Loaded by index.html only for ?admin=1, Shift+M, or a tab that already
// holds a key. Asks for the key, checks it with the server, and only then
// fetches the editor (GET /api/portfolio/admin-ui, which also requires the
// key). With no valid key, nothing changes on the page.

const KEY_STORE = "portfolio-admin-key";
let page = null;
let started = false;

export default async function admin(api) {
  page = api;
  api.hooks.prompt = () => { if (!started) ask(); };
  await api.ready;

  let stored = null;
  try { stored = sessionStorage.getItem(KEY_STORE); } catch {}
  if (stored) {
    try {
      if (await verify(stored)) { await launch(stored); return; }
    } catch { return; }
    forget();
  }
  if (api.prompt) ask();
}

async function verify(candidate) {
  if (!candidate) return false;
  const r = await fetch("/api/portfolio/auth", { method: "POST", headers: { "x-admin-key": candidate }, cache: "no-store" });
  return r.ok;
}

async function launch(key) {
  if (started) return;
  const r = await fetch("/api/portfolio/admin-ui", { headers: { "x-admin-key": key }, cache: "no-store" });
  if (!r.ok) throw new Error("HTTP " + r.status);
  const url = URL.createObjectURL(new Blob([await r.text()], { type: "text/javascript" }));
  try {
    const mod = await import(url);
    started = true;
    await mod.default(page, key);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function forget() { try { sessionStorage.removeItem(KEY_STORE); } catch {} }

function ask() {
  if (document.getElementById("adm-gate")) return;
  const style = document.createElement("style");
  style.textContent = `
    #adm-gate { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; padding: 1rem; background: rgba(0,0,0,.72); backdrop-filter: blur(6px); }
    #adm-gate form { width: min(100%, 24rem); background: #000; border: 1px solid var(--line-strong); border-radius: 6px; padding: 1.5rem; font: 400 .875rem/1.5 var(--sans); }
    #adm-gate h2 { font: 400 1.5rem/1.1 var(--serif); margin-bottom: 1rem; }
    #adm-gate input { width: 100%; font: 400 .9rem/1.4 var(--sans); color: var(--paper); background: var(--panel); border: 1px solid var(--line-strong); border-radius: 3px; padding: .65rem .75rem; }
    #adm-gate input:focus { outline: none; border-color: var(--signal); }
    #adm-gate p { color: #ff8a80; font-size: .8rem; min-height: 1.2em; margin: .5rem 0; }
    #adm-gate .row { display: flex; justify-content: flex-end; gap: .5rem; }
    #adm-gate button { font: 500 .75rem/1 var(--sans); padding: .55rem .9rem; border-radius: 999px; border: 1px solid var(--line-strong); }
    #adm-gate button[type=submit] { background: var(--paper); color: var(--ink); border-color: var(--paper); }
  `;
  const wrap = document.createElement("div");
  wrap.id = "adm-gate";
  wrap.setAttribute("role", "dialog");
  wrap.setAttribute("aria-modal", "true");
  wrap.innerHTML = `<form><h2>Admin</h2>
    <input type="password" autocomplete="current-password" aria-label="Admin key" placeholder="Admin key" required>
    <p role="alert"></p>
    <div class="row"><button type="button" data-cancel>Cancel</button><button type="submit">Unlock</button></div></form>`;
  document.head.appendChild(style);
  document.body.appendChild(wrap);

  const form = wrap.querySelector("form");
  const input = wrap.querySelector("input");
  const error = wrap.querySelector("p");
  const submit = wrap.querySelector("button[type=submit]");
  const close = () => { wrap.remove(); style.remove(); document.removeEventListener("keydown", onKey); };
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
      if (!(await verify(candidate))) { error.textContent = "That key is wrong."; input.select(); return; }
      try { sessionStorage.setItem(KEY_STORE, candidate); } catch {}
      close();
      await launch(candidate);
    } catch {
      error.textContent = "Couldn't reach the server. Try again.";
    } finally {
      submit.disabled = false;
    }
  });
}
