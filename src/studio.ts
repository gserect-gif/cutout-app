// The editor shell of the 2.4.0 remaster: one large preview, a tool rail,
// background thumbnails, keyboard shortcuts, recent pictures and the title bar.
// Like ui.ts it drives the controls in index.html; image work stays in main.ts.

import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import "./ui"; // first: it draws the tool icons this file adds key hints to

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const el = (tag: string, className: string, html = "") => {
  const node = document.createElement(tag);
  node.className = className;
  node.innerHTML = html;
  return node;
};
const watchClass = (node: HTMLElement, run: () => void) =>
  new MutationObserver(run).observe(node, { attributes: true, attributeFilter: ["class"] });
const shown = (node: HTMLElement) => !node.classList.contains("hidden");

const workspace = byId("workspace");
const dropzone = byId("dropzone");
const row = workspace.querySelector(".canvas-row") as HTMLElement;
const resultImg = byId("resultImg");
const eraseCanvas = byId("eraseCanvas");
const processing = byId("processingOverlay");

// ----- Tool rail beside the preview -----

const stage = el("div", "stage");
const rail = el("div", "tool-rail");
// Named here because the row also holds other elements, so :last-child would miss.
const [originalPane, resultPane] = row.querySelectorAll<HTMLElement>(".canvas-pane");
originalPane.classList.add("pane-original");
resultPane.classList.add("pane-result");
row.before(stage);
stage.append(rail, row);
for (const id of ["pickBtn", "eraseBtn", "touchupBtn", "compareBtn", "modelCompareBtn"]) rail.append(byId(id));

const SHORTCUTS: Record<string, [key: string, id: string]> = {
  p: ["P", "pickBtn"],
  o: ["O", "eraseBtn"],
  b: ["B", "touchupBtn"],
  c: ["C", "compareBtn"],
  m: ["M", "modelCompareBtn"],
};
for (const [key, id] of Object.values(SHORTCUTS)) {
  const button = byId<HTMLButtonElement>(id);
  button.title = `${button.getAttribute("aria-label") ?? button.title} (${key})`;
  button.append(el("kbd", "tool-key", key));
}

// ----- One preview: the result, or the original -----

const holdBtn = el("button", "btn btn-ghost btn-small hold-original hidden", "Hold to see original") as HTMLButtonElement;
holdBtn.type = "button";
holdBtn.title = "Hold this, or the Space bar";
row.append(holdBtn);

let holding = false;
function updateView() {
  const hasResult = shown(resultImg);
  const erasing = shown(eraseCanvas);
  const original = erasing || holding || (!hasResult && !shown(processing));
  row.classList.toggle("view-original", original);
  holdBtn.classList.toggle("hidden", !hasResult || erasing);
}
for (const node of [resultImg, eraseCanvas, processing]) watchClass(node, updateView);
function hold(on: boolean) {
  holding = on;
  updateView();
}
holdBtn.addEventListener("pointerdown", () => hold(true));
for (const type of ["pointerup", "pointerleave", "pointercancel"]) holdBtn.addEventListener(type, () => hold(false));
window.addEventListener("blur", () => hold(false));
updateView();

// ----- Background thumbnails under the preview -----

const strip = el("div", "bg-strip");
stage.after(strip);

const press = (selector: string) => document.querySelector<HTMLElement>(selector)?.click();
const openPanel = () => {
  if (!shown(byId("exportPopover"))) byId("exportOptionsBtn").click();
};
function showBackgroundSection() {
  openPanel();
  const title = byId("bgModeToggle").closest(".export-section")?.querySelector<HTMLElement>(".settings-section-title");
  if (title?.getAttribute("aria-expanded") === "false") title.click();
  title?.scrollIntoView({ block: "start" });
}

const BACKGROUNDS: [label: string, preview: string, apply: () => void][] = [
  ["Transparent", "repeating-conic-gradient(#8884 0 25%, transparent 0 50%) 0 0 / 10px 10px", () => press('[data-bg-mode="transparent"]')],
  ...(["#ffffff:White", "#000000:Black", "#f3f4f6:Light gray", "#34c759:Green", "#0a84ff:Blue", "#ff3b30:Red"].map((entry) => {
    const [color, name] = entry.split(":");
    return [name, color, () => {
      press('[data-bg-mode="color"]');
      press(`#colorSwatches [data-color="${color}"]`);
    }] as [string, string, () => void];
  })),
  ["Gradient", "linear-gradient(135deg, #e2984a, #5b6b8c)", () => { press('[data-bg-mode="gradient"]'); showBackgroundSection(); }],
  ["Blurred photo", "radial-gradient(circle, #999, #444)", () => press('[data-bg-mode="blur"]')],
];
for (const [label, preview, apply] of BACKGROUNDS) {
  const button = el("button", "bg-thumb") as HTMLButtonElement;
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", `${label} background`);
  button.style.background = preview;
  button.addEventListener("click", () => {
    apply();
    for (const other of strip.children) other.classList.toggle("active", other === button);
  });
  strip.append(button);
}
const more = el("button", "btn btn-ghost btn-small", "Image or custom color") as HTMLButtonElement;
more.type = "button";
more.addEventListener("click", showBackgroundSection);
strip.append(more);
const updateStrip = () => strip.classList.toggle("hidden", !shown(resultImg));
watchClass(resultImg, updateStrip);
updateStrip();

// ----- Keyboard shortcuts -----

window.addEventListener("keydown", (e) => {
  if (!shown(workspace) || shown(byId("settingsOverlay")) || document.querySelector(".modal:not(.hidden)")) return;
  const target = e.target as HTMLElement;
  if (target.closest("textarea, select, input:not([type=range])")) return;
  const key = e.key.toLowerCase();

  if (e.ctrlKey || e.metaKey) {
    if (key === "e") {
      e.preventDefault();
      byId("exportBtn").click();
    } else if (key === "c" && !window.getSelection()?.toString()) {
      e.preventDefault();
      byId("copyBtn").click();
    }
    return;
  }
  if (e.altKey) return;
  if (e.code === "Space") {
    if (target.closest("button")) return;
    e.preventDefault();
    if (shown(resultImg)) hold(true);
  } else if (SHORTCUTS[key]) {
    byId(SHORTCUTS[key][1]).click();
  }
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space" && holding) hold(false);
});

// ----- Recent pictures on the start screen -----

const RECENT_KEY = "cutout-recent";
const recentBox = el("div", "recent hidden", '<div class="recent-head"><span>Recent</span><button type="button" class="btn btn-ghost btn-small">Clear</button></div><div class="recent-list"></div>');
dropzone.append(recentBox);
let openRecent: (path: string) => void = () => {};

function readRecent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((p) => typeof p === "string") : [];
  } catch {
    return [];
  }
}
function writeRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    // Not remembered, that's all.
  }
}
export function rememberRecent(path: string) {
  writeRecent([path, ...readRecent().filter((p) => p !== path)].slice(0, 8));
}
function renderRecent() {
  const list = recentBox.querySelector(".recent-list") as HTMLElement;
  list.innerHTML = "";
  const paths = readRecent();
  recentBox.classList.toggle("hidden", paths.length === 0);
  for (const path of paths) {
    const name = path.split(/[\\/]/).pop() ?? path;
    const button = el("button", "recent-item") as HTMLButtonElement;
    button.type = "button";
    button.title = path;
    const img = document.createElement("img");
    img.alt = "";
    const label = el("span", "");
    label.textContent = name;
    button.append(img, label);
    button.addEventListener("click", () => openRecent(path));
    list.append(button);
    // A file that was moved or deleted drops off the list.
    invoke<string>("generate_thumbnail", { path })
      .then((thumb) => (img.src = convertFileSrc(thumb)))
      .catch(() => {
        writeRecent(readRecent().filter((p) => p !== path));
        button.remove();
      });
  }
}
recentBox.querySelector("button")!.addEventListener("click", () => {
  writeRecent([]);
  renderRecent();
});
watchClass(dropzone, () => {
  if (shown(dropzone)) renderRecent();
});

export function initStudio(open: (path: string) => void) {
  openRecent = open;
  renderRecent();
}

// ----- Title bar: file name and model picker, plus our own window buttons on Windows -----

const titlebar = document.querySelector(".titlebar") as HTMLElement;
const toolbar = workspace.querySelector(".workspace-toolbar") as HTMLElement;
toolbar.classList.add("title-tools");
for (const node of [toolbar, ...toolbar.querySelectorAll<HTMLElement>(".file-meta, .file-meta span, .toolbar-actions")]) {
  node.setAttribute("data-tauri-drag-region", "");
}
byId("settingsBtn").before(toolbar);
const updateToolbar = () => toolbar.classList.toggle("hidden", !shown(workspace));
watchClass(workspace, updateToolbar);
updateToolbar();

async function ownWindowButtons() {
  if (!navigator.userAgent.includes("Windows")) return;
  const win = getCurrentWindow();
  await win.setDecorations(false);
  const glyph = (body: string) => `<svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true">${body}</svg>`;
  const buttons = el("div", "window-buttons");
  const add = (label: string, body: string, run: () => Promise<void>, extra = "") => {
    const button = el("button", `window-btn ${extra}`, glyph(body)) as HTMLButtonElement;
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.addEventListener("click", () => void run());
    buttons.append(button);
  };
  add("Minimize", '<path d="M0 5.5h10"/>', () => win.minimize());
  add("Maximize", '<rect x="0.5" y="0.5" width="9" height="9"/>', () => win.toggleMaximize());
  add("Close", '<path d="M0 0l10 10M10 0L0 10"/>', () => win.close(), "close");
  titlebar.append(buttons);
  titlebar.classList.add("own-frame");
}
// If this fails the normal Windows title bar simply stays.
ownWindowButtons().catch((err) => console.warn("custom title bar:", err));
