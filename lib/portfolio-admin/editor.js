// Portfolio admin editor. Never in public/: it is served only by
// GET /api/portfolio/admin-ui, which requires the admin key, and imported by
// /archive/admin.js after the key has been verified. Visitors never get it.
//
// How it works:
// - Every frame on the sphere is an "item". Changes update the items, redraw
//   the sphere in place (api.render), and save the whole manifest to Vercel
//   Blob via POST /api/portfolio/manifest, debounced.
// - Files go straight from the browser to Blob (client uploads), using a
//   short-lived token from POST /api/portfolio/upload. The admin key travels
//   in the x-admin-key header and lives only in this tab's sessionStorage.
// - Replaced or deleted Blob files are removed after the save that dropped
//   them succeeds. Files in public/ are never touched.

const KEY_STORE = "portfolio-admin-key";
const MB = 1024 * 1024;
const PHOTO = { maxWidth: 2400, quality: 0.85 };
const THUMB = { maxWidth: 1200, quality: 0.82 };
const AVATAR = { maxWidth: 800, quality: 0.9 };
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const MAX_IMAGE = 15 * MB;
const MAX_VIDEO = 150 * MB;
const VIDEO_WARN = 40 * MB;
const MULTIPART_FROM = 20 * MB;
const SAVE_DELAY = 800;
const BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";
const SHOT_FIELDS = ["src", "thumb", "video", "preview", "title", "client", "place", "year", "note", "tall"];
// A neutral 4:3 tile for frames whose preview isn't ready yet.
const PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#0c0c0c"/></svg>');

let A = null;             // page hooks from index.html (render, cardEl, hooks, ...)
let upload = null;        // @vercel/blob/client upload(), loaded on start
let key = null;
let editing = false;
let base = null;          // the manifest minus shots (site, intro, avatar, space)
let items = [];           // { shot, local, status: "ready"|"uploading", progress, abort, ring }
let selected = null;      // index into items
let saveTimer = null, renderTimer = null, saving = false, saveAgain = false, saveFailed = false;
const pendingDeletes = new Set();
let ui = {};
let toasts = null;

// Called by /archive/admin.js once the key is verified and the page is ready.
// options.missing: env var names the server reported missing (e.g. no Blob).
// options.files: files dropped on the page before it was unlocked.
// Returns addFiles so the caller can hand over more files later.
export default async function start(api, verifiedKey, options = {}) {
  if (editing) return addFiles;
  A = api;
  key = verifiedKey;
  injectStyles();
  toasts = el("div", { id: "ed-toasts", "aria-live": "polite" });
  document.body.appendChild(toasts);
  // Absolute URL: this module is imported from a blob: URL, which can't
  // resolve root-relative specifiers.
  try {
    ({ upload } = await import(new URL("/archive/vendor/blob-client.js", location.origin).href));
  } catch {
    toast("Admin", { error: "The upload library (/archive/vendor/blob-client.js) couldn't load. Reload the page; if it keeps happening, run npm run archive:vendor and redeploy." });
  }
  enableEditing();
  if (options.missing && options.missing.length) showSetupProblem(options.missing);
  if (options.files && options.files.length) addFiles(options.files);
  return addFiles;
}

const SETUP_STEPS = {
  BLOB_READ_WRITE_TOKEN:
    "Vercel dashboard → linc-productions → Storage → Create Database → Blob → name it, Create → Connect to project (Production, Preview, Development) → Deployments → ⋯ on the latest → Redeploy.",
  PORTFOLIO_ADMIN_KEY:
    "Vercel dashboard → linc-productions → Settings → Environment Variables → Add PORTFOLIO_ADMIN_KEY (Production) → Save → Redeploy.",
};

// A persistent banner naming exactly what the server is missing.
function showSetupProblem(missing) {
  document.getElementById("ed-setup")?.remove();
  const box = el("div", { id: "ed-setup", role: "alert" },
    el("strong", {}, "Uploads can't be saved yet: the server is missing configuration."));
  for (const name of missing) {
    box.appendChild(el("p", {}, el("code", {}, name), " isn't set. ", SETUP_STEPS[name] || "Add it in Vercel → Settings → Environment Variables, then redeploy."));
  }
  document.body.appendChild(box);
}

function forgetKey() {
  key = null;
  try { sessionStorage.removeItem(KEY_STORE); } catch {}
}

function lockOut() {
  forgetKey();
  toast("Admin", { error: "The admin key was rejected, so changes can't be saved. Reload with ?admin=1 to unlock again." });
}

// ── Edit mode ────────────────────────────────────────────────────────
function enableEditing() {
  if (editing) return;
  editing = true;
  base = clone(A.manifest());
  items = (base.shots || []).filter((s) => s && s.src).map((s) => ({ shot: pick(s), local: null, status: "ready", progress: 0 }));
  delete base.shots;

  document.body.classList.add("editing");
  A.closePanel();
  A.setHold(true);
  A.hooks.onFrameClick = (i) => { A.closePanel(); select(i); return true; };
  A.hooks.afterRender = decorateCards;

  buildToolbar();
  buildPanel();
  buildDropOverlay();
  window.addEventListener("beforeunload", warnIfBusy);
  decorateCards();
  setStatus();
}

function exitEditing() {
  if (busy() && !confirm("Uploads or saves are still running. Leave anyway?")) return;
  forgetKey();
  location.href = location.pathname;
}

function busy() { return saving || saveTimer !== null || items.some((it) => it.status === "uploading"); }
function warnIfBusy(e) { if (busy()) { e.preventDefault(); e.returnValue = ""; } }

function buildToolbar() {
  const add = el("button", { class: "ed-btn primary", type: "button" }, "+ Add project");
  const index = el("button", { class: "ed-btn", type: "button" }, "Index");
  const media = el("button", { class: "ed-btn", type: "button" }, "Intro & avatar");
  const exit = el("button", { class: "ed-btn", type: "button" }, "Done");
  const status = el("span", { class: "ed-status", role: "status" });
  add.addEventListener("click", () => pickFiles([...IMAGE_TYPES, ...VIDEO_TYPES, ".mov"].join(","), true, addFiles));
  index.addEventListener("click", () => { flushRender(); A.openGrid(); });
  media.addEventListener("click", openMediaSettings);
  exit.addEventListener("click", exitEditing);
  ui.status = status;
  ui.bar = el("div", { id: "ed-bar", role: "toolbar", "aria-label": "Portfolio admin" },
    el("span", { class: "ed-label" }, "Editing"), add, index, media, status, exit);
  document.body.appendChild(ui.bar);
}

function setStatus() {
  if (!ui.status) return;
  const uploading = items.filter((it) => it.status === "uploading").length;
  let text = "All changes saved";
  ui.status.classList.toggle("bad", false);
  if (uploading) text = `Uploading ${uploading}…`;
  else if (saving || saveTimer !== null) text = "Saving…";
  else if (saveFailed) { text = "Not saved. Retrying on next change"; ui.status.classList.add("bad"); }
  ui.status.textContent = text;
}

// ── Sphere decorations: selection, drop target, upload rings ─────────
function decorateCards() {
  items.forEach((it, i) => {
    const card = A.cardEl(i);
    it.ring = null;
    if (!card) return;
    card.classList.toggle("ed-selected", i === selected);
    card.classList.toggle("ed-uploading", it.status === "uploading");
    if (it.status === "uploading") {
      const fg = svg("circle", { class: "fg", cx: 18, cy: 18, r: 15.9155, pathLength: 100 });
      const label = el("span", {}, "");
      card.appendChild(el("div", { class: "ed-ring" },
        svgRoot(svg("circle", { class: "bg", cx: 18, cy: 18, r: 15.9155 }), fg), label));
      it.ring = { fg, label };
      paintRing(it);
    }
  });
}

function paintRing(it) {
  if (!it.ring) return;
  const p = Math.max(0, Math.min(100, it.progress));
  it.ring.fg.style.strokeDasharray = `${p} 100`;
  it.ring.label.textContent = p < 1 ? "…" : Math.round(p) + "%";
}

function select(i) {
  selected = i === null || i === undefined || !items[i] ? null : i;
  items.forEach((_, j) => { const c = A.cardEl(j); if (c) c.classList.toggle("ed-selected", j === selected); });
  fillPanel();
}

// ── Side panel for the selected frame ────────────────────────────────
function buildPanel() {
  const field = (name, label, tag = "input") => {
    const input = tag === "textarea" ? el("textarea", { id: `ed-f-${name}`, rows: "4" }) : el("input", { type: "text", id: `ed-f-${name}` });
    input.addEventListener("input", () => {
      if (selected === null) return;
      items[selected].shot[name] = input.value;
      scheduleRender();
      scheduleSave();
    });
    return { input, node: el("label", { class: "ed-field" }, el("span", {}, label), input) };
  };
  const f = {
    title: field("title", "Title"),
    client: field("client", "Client"),
    place: field("place", "Category"),
    year: field("year", "Year"),
    note: field("note", "Description", "textarea"),
  };
  f.year.input.inputMode = "numeric";
  f.year.input.maxLength = 9;

  const preview = el("div", { class: "ed-preview" });
  const kind = el("span", { class: "ed-kind" });
  const replace = el("button", { class: "ed-btn", type: "button" }, "Replace media");
  const left = el("button", { class: "ed-btn", type: "button", "aria-label": "Move earlier" }, "← Move");
  const right = el("button", { class: "ed-btn", type: "button", "aria-label": "Move later" }, "Move →");
  const remove = el("button", { class: "ed-btn danger", type: "button" }, "Delete");
  const close = el("button", { class: "ed-x", type: "button", "aria-label": "Close panel" }, "×");
  const position = el("span", { class: "ed-pos" });

  replace.addEventListener("click", () => {
    const i = selected;
    pickFiles([...IMAGE_TYPES, ...VIDEO_TYPES, ".mov"].join(","), false, (files) => replaceItem(i, files[0]));
  });
  left.addEventListener("click", () => move(-1));
  right.addEventListener("click", () => move(1));
  armDelete(remove, () => deleteItem(selected));
  close.addEventListener("click", () => select(null));

  ui.panel = el("aside", { id: "ed-panel", "aria-label": "Frame details", hidden: "" },
    el("div", { class: "ed-panel-head" }, kind, position, close),
    preview,
    el("div", { class: "ed-row" }, replace),
    f.title.node, f.client.node,
    el("div", { class: "ed-two" }, f.place.node, f.year.node),
    f.note.node,
    el("div", { class: "ed-row" }, left, right, el("span", { class: "ed-grow" }), remove));
  ui.fields = f;
  ui.preview = preview; ui.kind = kind; ui.position = position; ui.left = left; ui.right = right; ui.replace = replace;
  document.body.appendChild(ui.panel);
}

function fillPanel() {
  const p = ui.panel;
  if (!p) return;
  if (selected === null) { p.hidden = true; return; }
  const it = items[selected];
  p.hidden = false;
  for (const [name, f] of Object.entries(ui.fields)) {
    if (document.activeElement !== f.input) f.input.value = it.shot[name] || "";
  }
  const shot = displayShot(it);
  ui.kind.textContent = shot.video || it.local?.video ? "Video" : "Photo";
  ui.position.textContent = `${selected + 1} of ${items.length}`;
  ui.preview.textContent = "";
  if (shot.thumb) ui.preview.appendChild(el("img", { src: shot.thumb, alt: "" }));
  if (it.status === "uploading") ui.preview.appendChild(el("span", { class: "ed-badge" }, "Uploading…"));
  ui.left.disabled = selected === 0;
  ui.right.disabled = selected === items.length - 1;
  ui.replace.disabled = it.status === "uploading";
}

// ── Drag and drop anywhere on the page ───────────────────────────────
function buildDropOverlay() {
  const text = el("strong", {}, "Drop to add to portfolio");
  const sub = el("span", {}, "Photos (JPG, PNG, WebP, up to 15 MB) · Videos (MP4, MOV, up to 150 MB)");
  ui.drop = el("div", { id: "ed-drop", "aria-hidden": "true" }, el("div", {}, text, sub));
  ui.dropText = text;
  document.body.appendChild(ui.drop);

  let depth = 0, target = null;
  const setTarget = (i) => {
    if (target === i) return;
    if (target !== null) A.cardEl(target)?.classList.remove("ed-target");
    target = i;
    if (target !== null) {
      A.cardEl(target)?.classList.add("ed-target");
      ui.dropText.textContent = `Drop to replace “${items[target]?.shot.title || "this frame"}”`;
    } else ui.dropText.textContent = "Drop to add to portfolio";
  };
  const hide = () => { depth = 0; ui.drop.classList.remove("on"); setTarget(null); };

  window.addEventListener("dragenter", (e) => {
    if (!editing || !hasFiles(e)) return;
    e.preventDefault();
    depth++;
    ui.drop.classList.add("on");
  });
  window.addEventListener("dragover", (e) => {
    if (!editing || !hasFiles(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setTarget(cardAt(e.clientX, e.clientY));
  });
  window.addEventListener("dragleave", (e) => {
    if (!editing || !hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) hide();
  });
  window.addEventListener("drop", (e) => {
    if (!editing || !hasFiles(e)) return;
    e.preventDefault();
    const onto = cardAt(e.clientX, e.clientY);
    hide();
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;
    // Dropped onto a frame: the first file replaces it, any others are added.
    if (onto !== null && items[onto]?.status !== "uploading") {
      replaceItem(onto, files[0]);
      if (files.length > 1) addFiles(files.slice(1));
    } else addFiles(files);
  });
}

function hasFiles(e) { return !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files"); }

function cardAt(x, y) {
  const hit = document.elementFromPoint(x, y);
  // The side panel's preview counts as the selected frame.
  if (hit && hit.closest && hit.closest("#ed-panel .ed-preview") && selected !== null) return selected;
  const card = hit && hit.closest && hit.closest(".card");
  if (!card) return null;
  const i = Number(card.dataset.index);
  return Number.isInteger(i) && items[i] ? i : null;
}

// ── Adding, replacing, moving, deleting ──────────────────────────────
function addFiles(files) {
  const accepted = files.filter((f) => checkFile(f));
  if (!accepted.length) return;
  const first = items.length;
  const fresh = accepted.map((file) => ({
    shot: { src: "", thumb: "", title: humanize(file.name), client: "", place: "", year: "", note: "" },
    local: null, status: "uploading", progress: 0, file,
  }));
  items.push(...fresh);
  selected = first;
  renderNow();
  fillPanel();
  setStatus();
  // One at a time, so progress is easy to follow and the connection isn't split.
  (async () => { for (const it of fresh) await ingest(it, it.file); })();
}

function replaceItem(i, file) {
  const it = items[i];
  if (!it || !file || it.status === "uploading" || !checkFile(file)) return;
  ingest(it, file, true);
}

async function ingest(it, file, isReplace = false) {
  delete it.file;
  if (!items.includes(it)) return; // deleted while queued
  const before = { ...it.shot };
  it.status = "uploading";
  it.progress = 0;
  it.abort = new AbortController();
  const t = toast(file.name);
  setStatus();
  try {
    const result = isVideo(file) ? await ingestVideo(it, file, t) : await ingestPhoto(it, file, t);
    if (!items.includes(it)) return;
    Object.assign(it.shot, result);
    if (!result.video) delete it.shot.video;
    delete it.shot.preview;
    it.status = "ready";
    t.done(isReplace ? "Replaced" : "Added");
    if (isReplace) for (const k of ["src", "thumb", "video", "preview"]) if (before[k]) pendingDeletes.add(before[k]);
    renderNow();
    releaseLocal(it);
    fillPanel();
    scheduleSave(0);
  } catch (err) {
    if (err && err.name === "AbortError") { t.fail("Cancelled"); return; }
    t.fail(friendlyError(err));
    if (!items.includes(it)) return;
    releaseLocal(it, true);
    it.status = "ready";
    if (!isReplace) {
      const idx = items.indexOf(it);
      items.splice(idx, 1);
      if (selected !== null && selected >= items.length) selected = items.length ? items.length - 1 : null;
    }
    renderNow();
    fillPanel();
  } finally {
    setStatus();
  }
}

async function ingestPhoto(it, file, t) {
  t.status("Preparing…");
  const big = await resizeImage(file, PHOTO);
  const small = await resizeImage(file, THUMB);
  showLocal(it, { src: URL.createObjectURL(small.blob) });
  t.status("Uploading…");
  const name = slug(file.name);
  const src = await uploadBlob(`portfolio/photos/${name}.${big.ext}`, big.blob, big.type, it, t, 0, 75);
  const thumb = await uploadBlob(`portfolio/photos/${name}-thumb.${small.ext}`, small.blob, small.type, it, t, 75, 100);
  return { src: src.url, thumb: thumb.url };
}

async function ingestVideo(it, file, t) {
  t.status("Making poster…");
  const poster = await makePoster(file);
  if (poster.fallback) t.warn("This browser couldn't read a frame from the video, so it got a plain poster. MP4 (H.264) plays in every browser.");
  else if (file.size > VIDEO_WARN) t.warn(`${Math.round(file.size / MB)} MB video. It will upload, but visitors wait longer for it to start.`);
  const posterBig = await resizeImage(poster.blob, PHOTO);
  const posterSmall = await resizeImage(poster.blob, THUMB);
  showLocal(it, { src: URL.createObjectURL(posterSmall.blob), video: true });
  const name = slug(file.name);
  const type = file.type || "video/quicktime";
  const ext = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov" }[type] || "mp4";
  if (!poster.fallback && file.size <= VIDEO_WARN) t.status("Uploading…");
  const video = await uploadBlob(`portfolio/video/${name}.${ext}`, file, type, it, t, 0, 88);
  const src = await uploadBlob(`portfolio/posters/${name}.${posterBig.ext}`, posterBig.blob, posterBig.type, it, t, 88, 96);
  const thumb = await uploadBlob(`portfolio/posters/${name}-thumb.${posterSmall.ext}`, posterSmall.blob, posterSmall.type, it, t, 96, 100);
  return { src: src.url, thumb: thumb.url, video: video.url };
}

// Show an in-browser preview on the frame while the real files upload.
function showLocal(it, local) {
  releaseLocal(it, true);
  it.local = local;
  renderNow();
  fillPanel();
}

function releaseLocal(it, now = false) {
  const url = it.local && it.local.src;
  it.local = null;
  if (url) setTimeout(() => URL.revokeObjectURL(url), now ? 0 : 4000);
}

function move(delta) {
  if (selected === null) return;
  const to = selected + delta;
  if (to < 0 || to >= items.length) return;
  [items[selected], items[to]] = [items[to], items[selected]];
  selected = to;
  renderNow();
  fillPanel();
  scheduleSave(0);
}

function deleteItem(i) {
  const it = items[i];
  if (!it) return;
  if (it.status === "uploading" && it.abort) it.abort.abort();
  releaseLocal(it, true);
  for (const k of ["src", "thumb", "video", "preview"]) if (it.shot[k]) pendingDeletes.add(it.shot[k]);
  items.splice(i, 1);
  selected = null;
  renderNow();
  fillPanel();
  scheduleSave(0);
}

// ── Render + save ────────────────────────────────────────────────────
function displayShot(it) {
  const s = { ...it.shot };
  if (it.local) { s.src = it.local.src; s.thumb = it.local.src; if (it.local.video) s.video = "local"; }
  return s;
}

function renderNow() {
  clearTimeout(renderTimer); renderTimer = null;
  A.render(items.map((it) => {
    const s = displayShot(it);
    // A new frame with nothing to show yet still gets a slot on the sphere.
    if (!s.src) { s.src = PLACEHOLDER; s.thumb = PLACEHOLDER; }
    return s;
  }));
}
function scheduleRender() { clearTimeout(renderTimer); renderTimer = setTimeout(renderNow, 600); }
function flushRender() { if (renderTimer) renderNow(); }

function buildManifest() {
  const shots = items.filter((it) => it.shot.src).map((it) => {
    const s = {};
    for (const k of SHOT_FIELDS) {
      const v = it.shot[k];
      if (v === undefined || v === null) continue;
      if (typeof v === "string") {
        const trimmed = v.trim();
        if (!trimmed && !["title", "place", "note"].includes(k)) continue;
        s[k] = trimmed;
      } else s[k] = v;
    }
    return s;
  });
  return { ...clone(base), shots };
}

function scheduleSave(delay = SAVE_DELAY) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; save(); }, delay);
  setStatus();
}

async function save() {
  if (saving) { saveAgain = true; return; }
  if (!key) { lockOut(); return; }
  saving = true;
  setStatus();
  const manifest = buildManifest();
  try {
    const r = await fetch("/api/portfolio/manifest", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify(manifest),
      cache: "no-store",
    });
    if (r.status === 401) { saveFailed = true; lockOut(); return; }
    if (!r.ok) {
      let msg = "The server couldn't save the change.";
      try { msg = (await r.json()).error || msg; } catch {}
      throw new Error(msg);
    }
    saveFailed = false;
    await cleanUp(manifest);
  } catch (err) {
    saveFailed = true;
    toast("Saving", { error: friendlyError(err) });
  } finally {
    saving = false;
    if (saveAgain) { saveAgain = false; save(); }
    setStatus();
  }
}

// Delete replaced/removed Blob files that the saved manifest no longer uses.
async function cleanUp(manifest) {
  const live = JSON.stringify(manifest);
  const stillUploading = JSON.stringify(items.map((it) => it.shot));
  const urls = [...pendingDeletes].filter((u) => isBlobUrl(u) && !live.includes(u) && !stillUploading.includes(u));
  [...pendingDeletes].filter((u) => !isBlobUrl(u) || live.includes(u)).forEach((u) => pendingDeletes.delete(u));
  if (!urls.length) return;
  try {
    const r = await fetch("/api/portfolio/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key },
      body: JSON.stringify({ urls }),
    });
    if (r.ok) urls.forEach((u) => pendingDeletes.delete(u));
  } catch {}
}

// ── Intro film + avatar ──────────────────────────────────────────────
function openMediaSettings() {
  const filmPreview = el("div", { class: "ed-preview wide" });
  const avatarPreview = el("div", { class: "ed-preview wide" });
  const paint = () => {
    filmPreview.textContent = "";
    if (base.intro && base.intro.video) filmPreview.appendChild(el("video", { src: base.intro.video, muted: "", loop: "", playsinline: "", autoplay: "", controls: "" }));
    else filmPreview.textContent = "No intro film";
    avatarPreview.textContent = "";
    if (base.avatar) avatarPreview.appendChild(el("img", { src: base.avatar, alt: "" }));
    else avatarPreview.textContent = "No avatar";
  };
  paint();

  const filmBtn = el("button", { class: "ed-btn", type: "button" }, "Replace");
  const filmSlot = el("div", { class: "ed-slot" }, el("h3", {}, "Intro film"), filmPreview,
    el("p", {}, "MP4, MOV or WebM, up to 150 MB. Under 30 MB loads best. Plays muted."), el("div", {}, filmBtn));
  filmBtn.addEventListener("click", () => pickFiles([...VIDEO_TYPES, ".mov"].join(","), false, (f) => replaceIntro(f[0], paint)));
  slotDrop(filmSlot, (files) => replaceIntro(files.find(isVideo), paint));

  const avatarBtn = el("button", { class: "ed-btn", type: "button" }, "Replace");
  const avatarSlot = el("div", { class: "ed-slot" }, el("h3", {}, "Avatar"), avatarPreview,
    el("p", {}, "JPG, PNG or WebP. Shown in the top bar and the corner."), el("div", {}, avatarBtn));
  avatarBtn.addEventListener("click", () => pickFiles(IMAGE_TYPES.join(","), false, (f) => replaceAvatar(f[0], paint)));
  slotDrop(avatarSlot, (files) => replaceAvatar(files.find(isImage), paint));

  openDialog(el("div", { class: "ed-card wide" },
    el("h2", {}, "Intro & avatar"),
    el("p", { class: "ed-sub" }, "Click Replace or drop a file onto a slot."),
    el("div", { class: "ed-slots" }, filmSlot, avatarSlot),
    el("div", { class: "ed-actions" }, closeButton("Done"))));
}

async function replaceIntro(file, repaint) {
  if (!file) return;
  if (!isVideo(file)) { toast(file.name, { error: "The intro film must be an MP4, MOV or WebM video." }); return; }
  if (!checkFile(file)) return;
  const t = toast(file.name);
  try {
    const type = file.type || "video/quicktime";
    const ext = { "video/webm": "webm", "video/quicktime": "mov" }[type] || "mp4";
    const result = await uploadBlob(`portfolio/video/intro-${slug(file.name)}.${ext}`, file, type, null, t, 0, 100);
    t.done("Uploaded");
    if (base.intro && base.intro.video) pendingDeletes.add(base.intro.video);
    base.intro = { ...(base.intro || {}), video: result.url };
    repaint();
    scheduleSave(0);
  } catch (err) { t.fail(friendlyError(err)); }
}

async function replaceAvatar(file, repaint) {
  if (!file) return;
  if (!isImage(file)) { toast(file.name, { error: "The avatar must be a JPG, PNG or WebP image." }); return; }
  if (!checkFile(file)) return;
  const t = toast(file.name);
  try {
    const image = await resizeImage(file, AVATAR);
    const result = await uploadBlob(`portfolio/photos/avatar-${slug(file.name)}.${image.ext}`, image.blob, image.type, null, t, 0, 100);
    t.done("Uploaded");
    if (base.avatar) pendingDeletes.add(base.avatar);
    base.avatar = result.url;
    for (const id of ["avatar", "home-logo"]) { const img = document.getElementById(id); if (img) { img.hidden = false; img.src = result.url; } }
    repaint();
    scheduleSave(0);
  } catch (err) { t.fail(friendlyError(err)); }
}

// ── Upload plumbing ──────────────────────────────────────────────────
function uploadBlob(pathname, body, contentType, it, t, from, to) {
  return upload(pathname, body, {
    access: "public",
    handleUploadUrl: "/api/portfolio/upload",
    headers: { "x-admin-key": key || "" },
    contentType,
    multipart: body.size > MULTIPART_FROM,
    abortSignal: it && it.abort ? it.abort.signal : undefined,
    onUploadProgress: (e) => {
      const p = from + (e.percentage / 100) * (to - from);
      t.progress(p);
      if (it) { it.progress = p; paintRing(it); }
    },
  });
}

function checkFile(f) {
  if (isImage(f)) {
    if (f.size > MAX_IMAGE) { toast(f.name, { error: "Photos can be up to 15 MB." }); return false; }
    return true;
  }
  if (isVideo(f)) {
    if (f.size > MAX_VIDEO) { toast(f.name, { error: "Videos can be up to 150 MB. Compress it first (see ARCHIVE-MEDIA.md)." }); return false; }
    return true;
  }
  toast(f.name, { error: "Only JPG, PNG, WebP, MP4 or MOV files can be added." });
  return false;
}

// Resize with canvas; WebP when the browser can encode it, otherwise JPEG.
async function resizeImage(file, { maxWidth, quality }) {
  let source;
  try {
    source = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("decode: That image couldn't be read. Try a JPG, PNG or WebP file.");
  }
  const scale = Math.min(1, maxWidth / source.width);
  const w = Math.max(1, Math.round(source.width * scale));
  const h = Math.max(1, Math.round(source.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, w, h);
  if (source.close) source.close();
  let blob = await new Promise((r) => canvas.toBlob(r, "image/webp", quality));
  if (!blob || blob.type !== "image/webp") blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
  if (!blob) throw new Error("decode: That image couldn't be processed.");
  return { blob, type: blob.type, ext: blob.type === "image/webp" ? "webp" : "jpg" };
}

// Poster still from the first frame that isn't (nearly) black. Falls back to
// a plain titled card when the browser can't decode the video (e.g. HEVC MOV).
async function makePoster(file) {
  const url = URL.createObjectURL(file);
  const v = document.createElement("video");
  v.muted = true; v.playsInline = true; v.preload = "auto"; v.crossOrigin = "anonymous";
  try {
    v.src = url;
    await once(v, "loadeddata", 15000);
    const d = isFinite(v.duration) ? v.duration : 0;
    const times = [...new Set([Math.min(1, d * 0.1), d * 0.25, d * 0.5, Math.min(0.1, d)].map((x) => +x.toFixed(2)))];
    const w = v.videoWidth, h = v.videoHeight;
    if (!w || !h) throw new Error("no frames");
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    for (const time of times) {
      v.currentTime = time;
      await once(v, "seeked", 8000);
      ctx.drawImage(v, 0, 0, w, h);
      if (frameLooksGood(ctx, w, h)) break;
    }
    const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
    if (!blob) throw new Error("no poster");
    return { blob, fallback: false };
  } catch {
    return { blob: await fallbackPoster(file.name), fallback: true };
  } finally {
    v.removeAttribute("src"); v.load();
    URL.revokeObjectURL(url);
  }
}

function frameLooksGood(ctx, w, h) {
  const data = ctx.getImageData(0, 0, w, h).data;
  const step = Math.max(4, Math.floor(data.length / 4 / 2000)) * 4;
  let sum = 0, sumSq = 0, n = 0;
  for (let i = 0; i < data.length; i += step) {
    const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    sum += y; sumSq += y * y; n++;
  }
  const mean = sum / n, sd = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
  return mean > 18 && sd > 8;
}

async function fallbackPoster(name) {
  const c = document.createElement("canvas");
  c.width = 1600; c.height = 900;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 1600, 900);
  g.addColorStop(0, "#0c0c0c"); g.addColorStop(1, "#06121c");
  x.fillStyle = g; x.fillRect(0, 0, 1600, 900);
  x.strokeStyle = "#35B7FF"; x.lineWidth = 4;
  x.beginPath(); x.arc(800, 400, 70, 0, Math.PI * 2); x.stroke();
  x.fillStyle = "#F5F2EA";
  x.beginPath(); x.moveTo(780, 365); x.lineTo(780, 435); x.lineTo(838, 400); x.closePath(); x.fill();
  x.font = "48px Georgia, serif"; x.textAlign = "center";
  x.fillText(humanize(name), 800, 560);
  return new Promise((r) => c.toBlob(r, "image/png"));
}

function once(target, event, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { cleanup(); reject(new Error("timeout")); }, ms);
    const ok = () => { cleanup(); resolve(); };
    const bad = () => { cleanup(); reject(new Error("media error")); };
    const cleanup = () => { clearTimeout(timer); target.removeEventListener(event, ok); target.removeEventListener("error", bad); };
    target.addEventListener(event, ok);
    target.addEventListener("error", bad);
  });
}

function friendlyError(err) {
  const text = String((err && (err.message || err.name)) || err || "");
  const lower = text.toLowerCase();
  if (lower.startsWith("type:") || lower.startsWith("decode:")) return text.slice(text.indexOf(":") + 1).trim();
  if (lower.includes("too large") || lower.includes("filetoolarge") || lower.includes("maximum size")) {
    return "File too big. Photos can be up to 15 MB and videos up to 150 MB.";
  }
  if (lower.includes("content type") || lower.includes("contenttype")) return "That file type isn't allowed here.";
  if (lower.includes("isn't connected") || lower.includes("503")) {
    showSetupProblem(["BLOB_READ_WRITE_TOKEN"]);
    return "BLOB_READ_WRITE_TOKEN is missing: Vercel Blob isn't connected to this project. See the steps at the top of the page.";
  }
  if (lower.includes("413") || lower.includes("payload too large")) return "File too big for the server. Photos can be up to 15 MB and videos up to 150 MB.";
  if (lower.includes("unauthorized") || lower.includes("401")) {
    return "Upload refused (401): the admin key was rejected. Reload with ?admin=1 and enter the key again.";
  }
  if (lower.includes("client token")) return "Upload refused: Blob couldn't issue an upload token. Check BLOB_READ_WRITE_TOKEN in Vercel.";
  if (lower.includes("failed to fetch") || lower.includes("network") || lower.includes("load failed")) {
    return "Network problem. Check your connection and try again.";
  }
  return text || "Something went wrong.";
}

// ── Small helpers ────────────────────────────────────────────────────

function readKey() { try { return sessionStorage.getItem(KEY_STORE); } catch { return null; } }
function clone(v) { return JSON.parse(JSON.stringify(v)); }
function pick(s) { const o = {}; for (const k of SHOT_FIELDS) if (s[k] !== undefined) o[k] = s[k]; return o; }

function isImage(f) { return !!f && IMAGE_TYPES.includes(f.type); }
function isVideo(f) { return !!f && (VIDEO_TYPES.includes(f.type) || (!f.type && /\.mov$/i.test(f.name))); }

function isBlobUrl(u) {
  if (typeof u !== "string") return false;
  try { const url = new URL(u); return url.protocol === "https:" && url.hostname.endsWith(BLOB_HOST_SUFFIX); }
  catch { return false; }
}

function humanize(filename) {
  const b = filename.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return b ? b.replace(/\b\w/g, (c) => c.toUpperCase()) : "Untitled";
}

function slug(filename) {
  return filename.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";
}

function pickFiles(accept, multiple, onPick) {
  const input = el("input", { type: "file", accept, id: "ed-file-input", hidden: "" });
  input.multiple = multiple;
  input.addEventListener("change", () => {
    const files = Array.from(input.files || []);
    input.remove();
    if (files.length) onPick(files);
  });
  document.getElementById("ed-file-input")?.remove();
  document.body.appendChild(input);
  input.click();
}

function slotDrop(node, onFiles) {
  node.addEventListener("dragover", (e) => { e.preventDefault(); e.stopPropagation(); node.classList.add("over"); });
  node.addEventListener("dragleave", () => node.classList.remove("over"));
  node.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    node.classList.remove("over");
    const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
    if (files.length) onFiles(files);
  });
}

// Two-step delete: first click arms the button, second click deletes.
function armDelete(button, action) {
  let timer = null;
  button.addEventListener("click", () => {
    if (button.classList.contains("armed")) {
      clearTimeout(timer);
      button.classList.remove("armed"); button.textContent = "Delete";
      action();
      return;
    }
    button.classList.add("armed");
    button.textContent = "Confirm delete";
    timer = setTimeout(() => { button.classList.remove("armed"); button.textContent = "Delete"; }, 3500);
  });
}

function openDialog(content) {
  const dialog = el("div", { class: "ed-dialog", role: "dialog", "aria-modal": "true" }, content);
  const close = () => { dialog.remove(); document.removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") close(); };
  dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest("[data-ed-close]")) close(); });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(dialog);
  return { close };
}

function closeButton(label) {
  return el("button", { class: "ed-btn", type: "button", "data-ed-close": "" }, label);
}

function toast(name, opts = {}) {
  const pct = el("span", {}, "");
  const msg = el("div", { class: "msg" }, "");
  const fill = el("i");
  const node = el("div", { class: "ed-toast" },
    el("div", { class: "name" }, el("span", {}, name), pct),
    el("div", { class: "bar" }, fill), msg);
  toasts.appendChild(node);
  const api = {
    progress(p) { const v = Math.max(0, Math.min(100, p)); fill.style.width = v + "%"; pct.textContent = Math.round(v) + "%"; },
    status(text) { msg.textContent = text; },
    warn(text) { node.classList.add("warn"); msg.textContent = text; },
    done(text) { api.progress(100); node.classList.remove("warn"); node.classList.add("ok"); msg.textContent = text || "Done"; setTimeout(() => node.remove(), 4000); },
    fail(text) { node.classList.remove("warn"); node.classList.add("error"); msg.textContent = text; pct.textContent = ""; setTimeout(() => node.remove(), 12000); },
  };
  if (opts.error) api.fail(opts.error);
  return api;
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "value") node.value = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) if (c !== null && c !== undefined) node.append(c);
  return node;
}

function svg(tag, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}
function svgRoot(...children) {
  const root = svg("svg", { viewBox: "0 0 36 36", "aria-hidden": "true" });
  root.append(...children);
  return root;
}

// ── Styles (injected only in edit mode) ──────────────────────────────
function injectStyles() {
  const style = document.createElement("style");
  style.textContent = `
  .ed-btn {
    display: inline-flex; align-items: center; gap: .45rem; white-space: nowrap;
    font: 500 .75rem/1 var(--sans); color: var(--paper);
    padding: .55rem .9rem; border-radius: 999px;
    border: 1px solid var(--line-strong); background: rgba(5,5,5,.8);
    cursor: pointer; transition: border-color .25s, color .25s, background .25s;
  }
  .ed-btn:hover { border-color: var(--signal); color: var(--signal); }
  .ed-btn.primary { background: var(--paper); color: var(--ink); border-color: var(--paper); }
  .ed-btn.primary:hover { background: var(--signal); border-color: var(--signal); color: var(--ink); }
  .ed-btn.danger:hover, .ed-btn.armed { border-color: #ff6b5e; color: #ff6b5e; }
  .ed-btn[disabled] { opacity: .4; pointer-events: none; }

  #viewport::after {
    content: ""; position: absolute; left: 50%; top: 50%;
    width: var(--sphere-d, 0px); height: var(--sphere-d, 0px); transform: translate(-50%, -50%);
    border-radius: 50%; border: 1px solid rgba(53, 183, 255, 0.38);
    box-shadow: inset 0 0 80px rgba(53, 183, 255, 0.08), 0 0 40px rgba(53, 183, 255, 0.08);
    pointer-events: none;
  }
  body.editing #intro, body.editing #colophon { opacity: 0 !important; visibility: hidden; }

  #ed-bar {
    position: fixed; left: 50%; transform: translateX(-50%); z-index: 70;
    bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
    display: flex; align-items: center; gap: .4rem; flex-wrap: wrap; justify-content: center;
    max-width: calc(100vw - 2rem); padding: .45rem; border-radius: 999px;
    background: rgba(0,0,0,.82); backdrop-filter: blur(12px);
    border: 1px solid rgba(53,183,255,.35); box-shadow: 0 10px 40px rgba(0,0,0,.6);
    font: 500 .75rem/1 var(--sans);
  }
  #ed-bar .ed-label { display: inline-flex; align-items: center; gap: .5rem; padding: 0 .6rem; color: var(--paper); letter-spacing: .04em; }
  #ed-bar .ed-label::before { content: ""; width: 7px; height: 7px; border-radius: 99px; background: var(--signal); box-shadow: 0 0 10px var(--signal); }
  .ed-status { color: var(--muted); padding: 0 .6rem; min-width: 8.5rem; text-align: center; }
  .ed-status.bad { color: #ff8a80; }
  @media (max-width: 640px) {
    #ed-bar { border-radius: 14px; }
    #ed-bar .ed-label { display: none; }
    .ed-status { order: 10; flex-basis: 100%; padding: .25rem 0 0; }
  }

  .card.ed-selected { border-color: var(--signal); box-shadow: 0 0 0 2px var(--signal), 0 0 40px rgba(53,183,255,.45); }
  .card.ed-target { border-color: var(--signal); box-shadow: 0 0 0 3px var(--signal), 0 0 60px rgba(53,183,255,.7); }
  .card.ed-target img { opacity: .55; }
  .card.ed-uploading img { opacity: .5; }
  .ed-ring { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; transform: translate(-50%,-50%); display: grid; place-items: center; pointer-events: none; }
  .ed-ring svg { position: absolute; inset: 0; transform: rotate(-90deg); }
  .ed-ring circle { fill: none; stroke-width: 2.6; }
  .ed-ring .bg { stroke: rgba(245,242,234,.18); }
  .ed-ring .fg { stroke: var(--signal); stroke-linecap: round; stroke-dasharray: 0 100; transition: stroke-dasharray .2s; }
  .ed-ring span { font: 600 .6rem/1 var(--sans); color: var(--paper); font-variant-numeric: tabular-nums; text-shadow: 0 1px 4px #000; }

  #ed-drop {
    position: fixed; inset: 0; z-index: 60; pointer-events: none;
    display: grid; place-items: end center; padding-bottom: 6.5rem;
    border: 2px dashed rgba(53,183,255,.6); background: rgba(5,12,20,.35);
    opacity: 0; transition: opacity .2s;
  }
  #ed-drop.on { opacity: 1; }
  #ed-drop div { display: grid; gap: .35rem; text-align: center; padding: 1rem 1.4rem; border-radius: 12px; background: rgba(0,0,0,.8); border: 1px solid var(--line-strong); }
  #ed-drop strong { font: 400 1.6rem/1.1 var(--serif); color: var(--paper); }
  #ed-drop span { font: 400 .75rem/1.4 var(--sans); color: var(--muted); }

  #ed-panel {
    position: fixed; z-index: 65; right: clamp(1rem,3vw,2rem);
    top: calc(5rem + env(safe-area-inset-top, 0px)); bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px));
    width: min(21rem, calc(100vw - 2rem)); overflow-y: auto;
    background: rgba(0,0,0,.88); backdrop-filter: blur(14px);
    border: 1px solid var(--line-strong); border-radius: 6px; padding: 1rem;
    font: 400 .85rem/1.5 var(--sans);
  }
  @media (max-width: 640px) {
    #ed-panel { left: 1rem; right: 1rem; width: auto; top: auto; max-height: 55vh; bottom: calc(7rem + env(safe-area-inset-bottom, 0px)); }
  }
  .ed-panel-head { display: flex; align-items: center; gap: .6rem; margin-bottom: .75rem; }
  .ed-kind { font: 500 .7rem/1 var(--sans); letter-spacing: .08em; text-transform: uppercase; color: var(--signal); }
  .ed-pos { color: var(--muted); font-size: .75rem; font-variant-numeric: tabular-nums; }
  .ed-x { margin-left: auto; width: 28px; height: 28px; border-radius: 99px; border: 1px solid var(--line-strong); font-size: 1rem; line-height: 1; }
  .ed-x:hover { border-color: var(--signal); color: var(--signal); }
  .ed-preview { position: relative; aspect-ratio: 16/10; background: var(--panel); border: 1px solid var(--line); border-radius: 3px; overflow: hidden; display: grid; place-items: center; color: var(--muted); font-size: .75rem; margin-bottom: .75rem; }
  .ed-preview img, .ed-preview video { width: 100%; height: 100%; object-fit: contain; display: block; }
  .ed-badge { position: absolute; left: .5rem; bottom: .5rem; padding: .25rem .5rem; border-radius: 99px; background: rgba(0,0,0,.75); color: var(--paper); font-size: .7rem; }
  .ed-row { display: flex; gap: .4rem; align-items: center; margin-bottom: 1rem; }
  .ed-grow { flex: 1; }
  .ed-two { display: grid; grid-template-columns: 1fr 6rem; gap: .6rem; }
  .ed-field { display: grid; gap: .3rem; margin-bottom: .8rem; }
  .ed-field span { font-size: .72rem; color: var(--muted); letter-spacing: .02em; }
  .ed-field input, .ed-field textarea {
    width: 100%; font: 400 .9rem/1.4 var(--sans); color: var(--paper);
    background: var(--panel); border: 1px solid var(--line-strong); border-radius: 3px; padding: .55rem .65rem;
  }
  .ed-field textarea { resize: vertical; min-height: 5rem; }
  .ed-field input:focus, .ed-field textarea:focus { outline: none; border-color: var(--signal); }

  .ed-dialog { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 1rem; background: rgba(0,0,0,.72); backdrop-filter: blur(6px); }
  .ed-card { width: min(100%, 28rem); max-height: calc(100vh - 2rem); overflow-y: auto; background: #000; border: 1px solid var(--line-strong); border-radius: 6px; padding: 1.5rem; font: 400 .875rem/1.5 var(--sans); }
  .ed-card.wide { width: min(100%, 46rem); }
  .ed-card h2 { font: 400 1.6rem/1.1 var(--serif); margin-bottom: .35rem; }
  .ed-sub { color: var(--muted); font-size: .8rem; margin-bottom: 1.25rem; }
  .ed-actions { display: flex; justify-content: flex-end; gap: .5rem; margin-top: .5rem; }
  .ed-error { color: #ff8a80; font-size: .8rem; min-height: 1.2em; margin-bottom: .5rem; }
  .ed-slots { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
  @media (max-width: 640px) { .ed-slots { grid-template-columns: 1fr; } }
  .ed-slot { border: 1px solid var(--line); border-radius: 3px; padding: 1rem; display: grid; gap: .75rem; align-content: start; }
  .ed-slot.over { border-color: var(--signal); background: rgba(53,183,255,.05); }
  .ed-slot h3 { font: 500 .8rem/1 var(--sans); letter-spacing: .04em; }
  .ed-slot p { color: var(--muted); font-size: .75rem; }
  .ed-slot .ed-preview { margin: 0; }

  #ed-setup { position: fixed; left: 1rem; right: 1rem; top: calc(4.5rem + env(safe-area-inset-top, 0px)); z-index: 88; max-width: 44rem; margin: 0 auto; padding: 1rem 1.2rem; border-radius: 6px; background: #1a0606; border: 1px solid #ff6b5e; color: var(--paper); font: 400 .82rem/1.55 var(--sans); }
  #ed-setup strong { display: block; margin-bottom: .4rem; color: #ff8a80; }
  #ed-setup p { margin-top: .35rem; }
  #ed-setup code { color: var(--signal); }
  #ed-toasts { position: fixed; left: clamp(1rem,3vw,2rem); bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px)); z-index: 95; display: grid; gap: .5rem; width: min(22rem, calc(100vw - 2rem)); pointer-events: none; }
  .ed-toast { pointer-events: auto; background: #000; border: 1px solid var(--line-strong); border-radius: 4px; padding: .7rem .85rem; font: 400 .78rem/1.4 var(--sans); }
  .ed-toast .name { display: flex; justify-content: space-between; gap: .75rem; color: var(--paper); }
  .ed-toast .name span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ed-toast .name span:last-child { color: var(--muted); font-variant-numeric: tabular-nums; flex: none; }
  .ed-toast .bar { margin-top: .5rem; height: 2px; background: var(--line); overflow: hidden; }
  .ed-toast .bar i { display: block; height: 100%; width: 0; background: var(--signal); transition: width .2s; }
  .ed-toast .msg { margin-top: .4rem; color: var(--muted); }
  .ed-toast.error { border-color: #ff6b5e; }
  .ed-toast.error .msg { color: #ff8a80; }
  .ed-toast.warn .msg { color: #ffd28a; }
  .ed-toast.ok .bar i { background: #6fdc9b; }
  `;
  document.head.appendChild(style);
}
