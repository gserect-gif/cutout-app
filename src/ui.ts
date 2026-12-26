// Layout behaviour of the 2.4.0 interface: tool icons, the docked edit panel,
// collapsible sections and settings tabs. It only rearranges what is already
// in index.html; the app logic stays in main.ts.

const svg = (body: string) =>
  `<svg class="icon" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const TOOL_ICONS: Record<string, [label: string, body: string]> = {
  pickBtn: ["Pick subject", '<path d="M6 3l14 8-6 1.5-3 6z"/><path d="M13 13l5 6"/>'],
  modelCompareBtn: ["Compare two models", '<rect x="3" y="5" width="8" height="14" rx="1"/><rect x="13" y="5" width="8" height="14" rx="1"/>'],
  eraseBtn: ["Erase object", '<path d="M8 20h12M5 15l9-9 5 5-9 9H8z M11 9l5 5"/>'],
  compareBtn: ["Before and after", '<path d="M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4"/>'],
  touchupBtn: ["Touch up", '<path d="M20 4l-9 9M9 14c-3 0-3 3-5 5 3 1 7 0 7-3z"/>'],
  copyBtn: ["Copy", '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 011-1h10"/>'],
  dragBtn: ["Drag out", '<path d="M14 4h6v6M20 4l-8 8M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>'],
};

for (const [id, [label, body]] of Object.entries(TOOL_ICONS)) {
  const button = document.getElementById(id);
  if (!button) continue;
  button.innerHTML = svg(body);
  button.classList.add("tool-btn");
  button.setAttribute("aria-label", label);
  if (!button.title) button.title = label;
}

// ----- Edit panel: docked on the right while open -----

const panel = document.getElementById("exportPopover") as HTMLElement;

new MutationObserver(() => {
  const open = !panel.classList.contains("hidden");
  if (document.body.classList.contains("panel-open") === open) return;
  document.body.classList.toggle("panel-open", open);
  // The brush and eraser overlays follow the preview's new size.
  window.dispatchEvent(new Event("resize"));
}).observe(panel, { attributes: true, attributeFilter: ["class"] });

const head = document.createElement("div");
head.className = "panel-head";
head.innerHTML = '<span>Edit and export</span><button class="btn btn-ghost btn-small" type="button">Close</button>';
head.querySelector("button")!.addEventListener("click", () => panel.classList.add("hidden"));
panel.prepend(head);

const SECTIONS_KEY = "cutout-open-sections";
const openSections = new Set<string>(["Format", "Background"]);
try {
  const saved = JSON.parse(localStorage.getItem(SECTIONS_KEY) ?? "null");
  if (Array.isArray(saved)) {
    openSections.clear();
    saved.forEach((name) => openSections.add(String(name)));
  }
} catch {
  // Storage unavailable: keep the defaults.
}

for (const section of panel.querySelectorAll<HTMLElement>(".export-section")) {
  const title = section.querySelector<HTMLElement>(":scope > .settings-section-title");
  if (!title) continue;
  const name = title.textContent ?? "";
  title.setAttribute("role", "button");
  title.tabIndex = 0;
  const show = (open: boolean) => {
    section.classList.toggle("collapsed", !open);
    title.setAttribute("aria-expanded", String(open));
  };
  show(openSections.has(name));
  const toggle = () => {
    if (openSections.has(name)) openSections.delete(name);
    else openSections.add(name);
    show(openSections.has(name));
    try {
      localStorage.setItem(SECTIONS_KEY, JSON.stringify([...openSections]));
    } catch {
      // Not remembered, that's all.
    }
  };
  title.addEventListener("click", toggle);
  title.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      toggle();
    }
  });
}

// ----- Settings tabs -----

const TABS = ["General", "Performance", "Models"] as const;
type Tab = (typeof TABS)[number];
const settings = document.querySelector(".settings-panel") as HTMLElement;

function tabOf(block: Element): Tab {
  const title = block.querySelector(".settings-section-title")?.textContent ?? "";
  if (title === "GPU acceleration" || title === "Memory and speed") return "Performance";
  if (title === "Models" || title === "Custom models") return "Models";
  return "General";
}

const bar = document.createElement("div");
bar.className = "settings-tabs";

export function showSettingsTab(tab: Tab) {
  for (const button of bar.querySelectorAll("button")) {
    button.classList.toggle("active", button.textContent === tab);
  }
  for (const block of Array.from(settings.children)) {
    if (block === bar || block.classList.contains("settings-header")) continue;
    block.classList.toggle("tab-off", tabOf(block) !== tab);
  }
}

for (const tab of TABS) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = tab;
  button.addEventListener("click", () => showSettingsTab(tab));
  bar.appendChild(button);
}
settings.querySelector(".settings-header")!.after(bar);
showSettingsTab("General");
