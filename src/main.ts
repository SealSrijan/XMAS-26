import {
  defaultCardState,
  mountCardSection,
  type CardState,
} from "./components/cardMaker";
import { createMotionLoop, initHeroParticleCanvas, initSnowCanvas } from "./components/effects";
import { mountChristmasTree, type LightMode, type TopperType, type TreeState, type TreeTheme } from "./components/tree";
import {
  DEFAULT_ORNAMENTS,
  NAV_ITEMS,
  ORNAMENT_TYPES,
  PALETTES,
  type PaletteKey,
  type TreeOrnament,
} from "./data/christmasData";
import { trackEvent } from "./lib/analytics";
import { esc, makeRng, svgBitmapText } from "./lib/bitmap";
import {
  decodeShareQuery,
  encodeShareQuery,
  getChristmasStatus,
  getCountdown,
  getNewYearStatus,
} from "./lib/christmas";
import { sanitizeHeroName } from "./lib/pixelate";

// Storage helpers
function sGet<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}
function sSet(key: string, val: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage errors
  }
}

const prefersReduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const motion = createMotionLoop();

const ORN_CODE_LIST = ORNAMENT_TYPES.map((o) => o.id);

function decodeTreeOrnaments(raw: string | undefined): TreeOrnament[] | null {
  if (!raw) return null;
  const out: TreeOrnament[] = [];
  if (raw.includes(".") || raw.includes(",")) {
    // Legacy "row.col.idx,..." format
    raw
      .split(",")
      .filter(Boolean)
      .forEach((p, i) => {
        const [rStr, cStr, tStr] = p.split(".");
        const row = Number(rStr);
        const col = Number(cStr);
        const tIdx = Number(tStr);
        if (Number.isFinite(row) && Number.isFinite(col) && row >= 3 && row <= 30 && col >= 0 && col < 32) {
          out.push({
            id: `shared-${i}-${row}-${col}`,
            row,
            col,
            type: ORN_CODE_LIST[tIdx] || ORN_CODE_LIST[0],
            note: "",
          });
        }
      });
  } else {
    // Compact 3-char base36 chunks
    for (let i = 0; i + 2 < raw.length && out.length < 20; i += 3) {
      const row = parseInt(raw[i], 36) + 3;
      const col = parseInt(raw[i + 1], 36);
      const tIdx = parseInt(raw[i + 2], 36);
      if (Number.isFinite(row) && Number.isFinite(col) && row >= 3 && row <= 30 && col >= 0 && col < 32) {
        out.push({
          id: `shared-${out.length}-${row}-${col}`,
          row,
          col,
          type: ORN_CODE_LIST[tIdx] || ORN_CODE_LIST[0],
          note: "",
        });
      }
    }
  }
  return out.length > 0 ? out : null;
}

type ThemeMode = "light" | "dark" | "system";
const darkMedia = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

const DARK_SURFACES: Record<PaletteKey, { heroBg: string; heroFg: string; cardBg: string; cardFg: string; inkBg: string }> = {
  raster: { heroBg: "#1A0F1A", heroFg: "#F7EFF7", cardBg: "#111114", cardFg: "#F3F1F5", inkBg: "#08080A" },
  nordic: { heroBg: "#0E1C17", heroFg: "#EAF3EF", cardBg: "#0B1210", cardFg: "#E7EFEA", inkBg: "#060A08" },
  crimson: { heroBg: "#1E1010", heroFg: "#FAF0EE", cardBg: "#140E0E", cardFg: "#F6ECEA", inkBg: "#0A0606" },
};

const initialThemeMode = (() => {
  const saved = sGet<ThemeMode>("srijan.themeMode", "light");
  return saved === "light" || saved === "dark" || saved === "system" ? saved : "light";
})();

const initialPaletteKey = (() => {
  const saved = sGet<PaletteKey>("srijan.palette", "nordic");
  return saved in PALETTES ? saved : "nordic";
})();

const isPastChristmasLocal = (now: Date = new Date()): boolean =>
  now.getMonth() === 11 && now.getDate() >= 25;

let manualCountdownChoice = false;

const initialCountdownTarget = ((): "xmas" | "ny" => {
  const now = new Date();
  if (isPastChristmasLocal(now)) return "ny";
  if (getNewYearStatus(now).isNewYearDay) return "ny";
  return sGet<"xmas" | "ny">("srijan.cdtarget", "xmas");
})();

const state = {
  palette: initialPaletteKey as PaletteKey,
  themeMode: initialThemeMode as ThemeMode,
  motionOn: sGet<boolean | null>("srijan.motion", null) ?? !prefersReduce,
  snowOn: sGet<boolean>("srijan.snow", !prefersReduce),
  lightsOn: sGet<boolean>("srijan.lights", true),
  countdownTarget: initialCountdownTarget as "xmas" | "ny",
  sharedFromBanner: null as { from: string; to: string } | null,
  tree: Object.assign(
    {
      ornaments: DEFAULT_ORNAMENTS,
      lightMode: "twinkle" as LightMode,
      topper: "star" as TopperType,
      theme: "pine" as TreeTheme,
      openedGifts: [] as string[],
      soundOn: true,
    },
    sGet<Partial<TreeState>>("srijan.tree", {})
  ),
  card: (() => {
    const saved = sGet<Partial<CardState>>("srijan.card", {});
    const base = defaultCardState(PALETTES[initialPaletteKey]);
    return {
      ...base,
      colorMode: saved.colorMode === "theme" || saved.colorMode === "festive" || saved.colorMode === "full" ? saved.colorMode : base.colorMode,
      dither: typeof saved.dither === "boolean" ? saved.dither : base.dither,
      contrast: typeof saved.contrast === "number" && Number.isFinite(saved.contrast) ? saved.contrast : base.contrast,
      includeTree: typeof saved.includeTree === "boolean" ? saved.includeTree : base.includeTree,
    };
  })(),
  cleanup: [] as Array<() => void>,
};

if (!Array.isArray(state.tree.ornaments)) state.tree.ornaments = DEFAULT_ORNAMENTS;
if (!Array.isArray(state.tree.openedGifts)) state.tree.openedGifts = [];

// Hydrate directly from shared URL query (?to=...&from=...&msg=...&pal=...&orn=...)
function hydrateFromShareUrl(): void {
  const rawSearch = window.location.search || (window.location.hash.includes("?") ? window.location.hash.slice(window.location.hash.indexOf("?")) : "");
  if (!rawSearch) return;
  const payload = decodeShareQuery(rawSearch);
  if (!payload.to && !payload.from && !payload.msg && !payload.pal && !payload.orn) return;

  if (payload.pal && payload.pal in PALETTES) {
    state.palette = payload.pal as PaletteKey;
  }
  if (payload.to) state.card.toName = payload.to;
  if (payload.from) state.card.fromName = payload.from;
  if (payload.msg) state.card.message = payload.msg;

  if (payload.light && ["twinkle", "chase", "warm", "steady", "off"].includes(payload.light)) {
    state.tree.lightMode = payload.light as LightMode;
  }
  if (payload.top && ["star", "snowflake", "angel"].includes(payload.top)) {
    state.tree.topper = payload.top as TopperType;
  }
  if (payload.treeTheme && ["pine", "frosted", "midnight"].includes(payload.treeTheme)) {
    state.tree.theme = payload.treeTheme as TreeTheme;
  }
  const sharedOrns = decodeTreeOrnaments(payload.orn);
  if (sharedOrns) {
    state.tree.ornaments = sharedOrns;
  }
  if (payload.to || payload.from) {
    state.sharedFromBanner = {
      to: payload.to || "Friend",
      from: payload.from || "Srijan",
    };
    trackEvent("shared_link_open", {
      has_to: Boolean(payload.to),
      has_from: Boolean(payload.from),
    });
  }
}

hydrateFromShareUrl();

const getPal = () => PALETTES[state.palette];
const isDarkActive = (): boolean =>
  state.themeMode === "dark" || (state.themeMode === "system" && Boolean(darkMedia?.matches));
const getSurfaceColors = () => {
  const p = getPal();
  if (isDarkActive()) {
    const d = DARK_SURFACES[state.palette];
    return {
      heroBg: d.heroBg,
      heroFg: d.heroFg,
      heroRule: p.sodium,
      cardBg: d.cardBg,
      cardFg: d.cardFg,
      cardRule: "rgba(255, 255, 255, 0.28)",
      inkBg: d.inkBg,
    };
  }
  return {
    heroBg: p.sodium,
    heroFg: p.ink,
    heroRule: p.ink,
    cardBg: p.paper,
    cardFg: p.ink,
    cardRule: p.ink,
    inkBg: p.ink,
  };
};
const getDisplayName = () => sanitizeHeroName(state.card.toName || "SRIJAN", "SRIJAN");

function buildShareUrl(): string {
  const qs = encodeShareQuery({
    to: state.card.toName,
    from: state.card.fromName,
  });
  return `${window.location.origin}${window.location.pathname}${qs ? "?" + qs : ""}`;
}

const THEME_ICONS: Record<ThemeMode, string> = {
  light: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  dark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`,
  system: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>`,
};

function syncThemeButtons(): void {
  const label = `Theme: ${state.themeMode[0].toUpperCase() + state.themeMode.slice(1)}`;
  const icon = THEME_ICONS[state.themeMode];
  ["theme-toggle-desktop", "theme-toggle-mobile"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.innerHTML = icon;
      el.setAttribute("aria-label", label);
      el.setAttribute("title", label);
    }
  });
}

function applyThemeVars(): void {
  const p = PALETTES[state.palette];
  const sc = getSurfaceColors();
  const dark = isDarkActive();
  const html = document.documentElement;
  html.setAttribute("data-theme", dark ? "dark" : "light");
  const root = html.style;
  root.setProperty("--sodium", p.sodium);
  root.setProperty("--ink", p.ink);
  root.setProperty("--paper", p.paper);
  root.setProperty("--blue", p.blue);
  root.setProperty("--pink", p.pink);
  root.setProperty("--green", p.green);
  root.setProperty("--lavender", p.lavender);
  root.setProperty("--coral", p.coral);
  root.setProperty("--mint", p.mint);
  root.setProperty("--gold", p.gold);
  root.setProperty("--surf-hero", sc.heroBg);
  root.setProperty("--fg-hero", sc.heroFg);
  root.setProperty("--rule-hero", sc.heroRule);
  root.setProperty("--surf-card", sc.cardBg);
  root.setProperty("--fg-card", sc.cardFg);
  root.setProperty("--rule-card", sc.cardRule);
  root.setProperty("--surf-ink", sc.inkBg);
  syncThemeButtons();
}

function applyPalette(key: PaletteKey): void {
  state.palette = key;
  sSet("srijan.palette", key);
  applyThemeVars();
  renderFairyLights();
  renderFooter();
  window.dispatchEvent(new CustomEvent("noel:palettechange"));
}

function applyThemeMode(mode: ThemeMode): void {
  state.themeMode = mode;
  sSet("srijan.themeMode", mode);
  applyThemeVars();
  renderFairyLights();
  renderFooter();
  window.dispatchEvent(new CustomEvent("noel:palettechange"));
}

// Twinkling pixel fairy lights string right beneath the fixed header
function renderFairyLights(): void {
  const bar = document.getElementById("fairy-lights-bar");
  if (!bar) return;
  const p = getPal();
  const colors = [p.coral, p.gold, p.green, p.blue, p.pink, p.mint];
  const count = window.innerWidth < 640 ? 18 : 34;
  bar.classList.toggle("is-off", !state.lightsOn);
  bar.classList.toggle("is-animated", state.lightsOn && state.motionOn);
  bar.innerHTML = Array.from({ length: count }, (_, i) => {
    const col = colors[i % colors.length];
    const drop = i % 2 === 0 ? 4 : 8;
    const delay = (i % 5) * 0.28;
    return `<span class="fairy-bulb" style="--bulb:${col};--drop:${drop}px;--delay:${delay}s;"></span>`;
  }).join("");
}

// Tooltip
const tipEl = document.getElementById("tip") as HTMLElement;
let tipTimer = 0;
function showTip(rect: DOMRect, text: string, immediate = false): void {
  window.clearTimeout(tipTimer);
  if (!text) return;
  const run = () => {
    tipEl.textContent = text;
    tipEl.classList.add("is-visible");
    const tw = tipEl.offsetWidth;
    const th = tipEl.offsetHeight;
    let left = rect.right + 8;
    let top = rect.top - th - 8;
    if (left + tw > window.innerWidth - 8) left = Math.max(8, rect.left - tw - 8);
    if (top < 8) top = Math.min(window.innerHeight - th - 8, rect.bottom + 8);
    tipEl.style.left = `${Math.round(left)}px`;
    tipEl.style.top = `${Math.round(top)}px`;
  };
  if (immediate) run();
  else tipTimer = window.setTimeout(run, 100);
}
function hideTip(): void {
  window.clearTimeout(tipTimer);
  tipEl.classList.remove("is-visible");
}

// Snowfall
const snowCtrl = initSnowCanvas(document.getElementById("snow-canvas") as HTMLCanvasElement, {
  isActive: () => state.motionOn && state.snowOn,
  motion,
});

// Subtle festive pixel trail on desktop & touch devices
function initTrail(): void {
  const canvas = document.getElementById("trail-canvas") as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let cells: Array<{ gx: number; gy: number; born: number; color: string }> = [];
  let running = false;
  let colorIdx = 0;
  let lastKey = "";

  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  window.addEventListener("resize", size, { passive: true });

  const tick = (now: number) => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (!state.motionOn) {
      cells = [];
      running = false;
      motion.remove(tick);
      return;
    }
    const alive: typeof cells = [];
    for (const c of cells) {
      const age = now - c.born;
      if (age >= 360) continue;
      alive.push(c);
      ctx.fillStyle = c.color;
      const sz = age < 120 ? 12 : age < 240 ? 7 : 4;
      const off = (16 - sz) / 2;
      ctx.fillRect(c.gx * 16 + off, c.gy * 16 + off, sz, sz);
    }
    cells = alive;
    if (cells.length === 0) {
      running = false;
      motion.remove(tick);
    }
  };

  const spawnTrail = (clientX: number, clientY: number) => {
    if (!state.motionOn || document.documentElement.classList.contains("menu-open")) return;
    const el = document.elementFromPoint(clientX, clientY);
    const surf = el?.closest?.("[data-surface]")?.getAttribute("data-surface") || "sodium";
    if (surf === "ink") return;
    const gx = Math.floor(clientX / 16);
    const gy = Math.floor(clientY / 16);
    const key = `${gx},${gy}`;
    if (key === lastKey) return;
    lastKey = key;
    const p = getPal();
    const colors = [p.coral, p.green, p.gold, p.blue, p.pink];
    cells.push({ gx, gy, born: performance.now(), color: colors[colorIdx++ % colors.length] });
    if (cells.length > 10) cells.shift();
    if (!running) {
      running = true;
      motion.add(tick);
    }
  };

  window.addEventListener("pointermove", (e) => spawnTrail(e.clientX, e.clientY), { passive: true });
  window.addEventListener("pointerdown", (e) => spawnTrail(e.clientX, e.clientY), { passive: true });
  window.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (t) spawnTrail(t.clientX, t.clientY);
    },
    { passive: true }
  );
}

function setMotionState(on: boolean): void {
  state.motionOn = on;
  sSet("srijan.motion", on);
  document.documentElement.classList.toggle("motion-on", on);
  const label = on ? "Motion: on" : "Motion: off";
  ["motion-toggle-desktop", "motion-toggle-mobile"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = label;
      el.setAttribute("aria-pressed", on ? "true" : "false");
    }
  });
  snowCtrl.sync();
  renderFairyLights();
  window.dispatchEvent(new CustomEvent("noel:motionchange"));
}

function renderFooter(): void {
  const footer = document.getElementById("site-footer") as HTMLElement;
  const p = getPal();
  const cols = [p.coral, p.green, p.gold, p.blue];
  let stair = "";
  for (let i = 0; i < 96; i++) {
    stair += `<rect x="${i}" y="0" width="1" height="1" fill="${cols[Math.floor(i / 4) % 4]}"/>`;
  }
  const arrowSvg = `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 9L9 3M4 3h5v5"/></svg>`;
  const waIconSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.8 14.12c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-2.99 0-1.43.75-2.13 1.01-2.42.27-.29.58-.36.77-.36h.56c.18 0 .42-.07.66.5.24.58.83 2.02.9 2.17.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.97 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.65-.14.27.1 1.68.79 1.97.94.29.14.48.22.55.34.07.12.07.7-.17 1.38Z"/></svg>`;

  footer.innerHTML = `
    <div class="grid">
      <div class="col-full">
        ${svgBitmapText("SRIJAN", 10, p.sodium, { fluid: true, bold: true, className: "footer-logo-svg", ariaHidden: true })}
      </div>
    </div>
    <div class="grid footer-cols">
      <div class="footer-block footer-brand-block">
        <p class="t-micro footer-block-head eyebrow-label">Srijan Seal</p>
        <p class="t-small footer-brand-copy">Merry Christmas 2026 &amp; Happy New Year 2027. Wishing you good health, peace, and a bright year ahead.</p>
        <p class="t-micro footer-brand-role">Founder, <a class="footer-inline-link" href="https://www.spotmybusiness.in" target="_blank" rel="noopener noreferrer">Spot My Business</a> · Kolkata</p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head eyebrow-label">Sections</p>
        <ul class="footer-nav-list">
          ${NAV_ITEMS.map((n) => `<li><a class="footer-link t-small" href="${esc(n.href)}">${esc(n.label)}</a></li>`).join("")}
        </ul>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head eyebrow-label">Connect</p>
        <ul class="footer-nav-list">
          <li><a class="footer-link t-small" href="https://www.spotmybusiness.in" target="_blank" rel="noopener noreferrer"><span>Spot My Business</span>${arrowSvg}</a></li>
          <li><a class="footer-link t-small" href="https://www.linkedin.com/in/srijan-seal-2055b43a5" target="_blank" rel="noopener noreferrer"><span>LinkedIn</span>${arrowSvg}</a></li>
          <li><a class="footer-link t-small" href="https://github.com/SealSrijan" target="_blank" rel="noopener noreferrer"><span>GitHub</span>${arrowSvg}</a></li>
        </ul>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head eyebrow-label">Say Hello</p>
        <p class="t-small footer-contact-meta">Kolkata, West Bengal<br><a class="footer-inline-link tnum" href="tel:+919007960333">+91 9007960333</a></p>
        <a class="footer-wa-btn t-small" href="https://wa.me/919007960333" target="_blank" rel="noopener noreferrer">
          ${waIconSvg}
          <span>WhatsApp</span>
          ${arrowSvg}
        </a>
      </div>
    </div>
    <div class="grid footer-bottom">
      <p class="footer-honesty t-micro">&copy; 2026 Srijan Seal &middot; <a class="footer-inline-link" href="https://www.spotmybusiness.in" target="_blank" rel="noopener noreferrer">spotmybusiness.in</a></p>
      <p class="footer-ver t-micro">2026 &rarr; 2027</p>
    </div>
    <svg class="footer-staircase" viewBox="0 0 96 1" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${stair}</svg>
  `;
}

function initChrome(): void {
  const logoLink = document.getElementById("header-logo-link") as HTMLElement;
  logoLink.innerHTML = svgBitmapText("SRIJAN", 3, "currentColor", {
    bold: true,
    perCell: true,
    className: "logo-svg",
    ariaHidden: true,
  });

  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    let jitterTimer = 0;
    logoLink.addEventListener("mouseenter", () => {
      if (!state.motionOn) return;
      const rects = Array.from(logoLink.querySelectorAll("rect"));
      const dirs = [[5, 0], [-5, 0], [0, 4], [0, -4]];
      const rng = makeRng(Date.now());
      let step = 0;
      window.clearInterval(jitterTimer);
      jitterTimer = window.setInterval(() => {
        step++;
        rects.forEach((r) => {
          const bx = Number(r.dataset.gx) * 5;
          const by = Number(r.dataset.gy) * 4;
          if (step >= 3) {
            r.setAttribute("x", String(bx));
            r.setAttribute("y", String(by));
          } else {
            const d = dirs[Math.floor(rng() * dirs.length)];
            r.setAttribute("x", String(bx + d[0]));
            r.setAttribute("y", String(by + d[1]));
          }
        });
        if (step >= 3) window.clearInterval(jitterTimer);
      }, 60);
    });
  }

  document.getElementById("header-nav")!.innerHTML = NAV_ITEMS.map(
    (n) => `<a class="nav-link t-micro u-anim" href="${esc(n.href)}">${esc(n.label)}</a>`
  ).join("");
  document.getElementById("menu-nav")!.innerHTML = NAV_ITEMS.map(
    (n) => `<a class="t-h1" href="${esc(n.href)}">${esc(n.label)}</a>`
  ).join("");

  const menuCardBtn = document.getElementById("menu-card-btn") as HTMLAnchorElement | null;
  if (menuCardBtn) menuCardBtn.setAttribute("href", "#card-section");

  const cycleThemeMode = () => {
    const order: ThemeMode[] = ["light", "dark", "system"];
    const next = order[(order.indexOf(state.themeMode) + 1) % order.length];
    applyThemeMode(next);
    trackEvent("theme_switch", { type: "appearance", value: next });
  };
  document.getElementById("theme-toggle-desktop")?.addEventListener("click", cycleThemeMode);
  document.getElementById("theme-toggle-mobile")?.addEventListener("click", cycleThemeMode);

  document.getElementById("motion-toggle-desktop")!.addEventListener("click", () => setMotionState(!state.motionOn));
  document.getElementById("motion-toggle-mobile")!.addEventListener("click", () => setMotionState(!state.motionOn));
  setMotionState(state.motionOn);

  const menuEl = document.getElementById("menu") as HTMLElement;
  const openBtn = document.getElementById("menu-open-btn") as HTMLElement;
  const closeBtn = document.getElementById("menu-close-btn") as HTMLElement;

  const closeMenu = (returnFocus: boolean) => {
    menuEl.classList.remove("is-open");
    document.documentElement.classList.remove("menu-open");
    openBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) openBtn.focus();
  };
  openBtn.addEventListener("click", () => {
    menuEl.classList.add("is-open");
    document.documentElement.classList.add("menu-open");
    openBtn.setAttribute("aria-expanded", "true");
    closeBtn.focus();
  });
  closeBtn.addEventListener("click", () => closeMenu(true));
  menuEl.addEventListener("click", (e) => {
    if ((e.target as Element).closest?.("a")) closeMenu(false);
  });
  menuEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu(true);
  });

  document.getElementById("top-btn")!.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: state.motionOn ? "smooth" : "auto" });
  });

  window.addEventListener("resize", renderFairyLights, { passive: true });
  darkMedia?.addEventListener?.("change", () => {
    if (state.themeMode === "system") {
      applyThemeMode("system");
    }
  });
  applyPalette(state.palette);
}

// Surface observer so fixed header + (Top) adapt to section background
function setupObservers(): void {
  const header = document.getElementById("site-header") as HTMLElement;
  const topBtn = document.getElementById("top-btn") as HTMLElement;
  const surfaces = Array.from(document.querySelectorAll("[data-surface]")).filter(
    (el) => el.id !== "site-header" && el.id !== "menu" && el.id !== "top-btn"
  );

  const sync = () => {
    const topY = (header.getBoundingClientRect().height || 64) + 4;
    const botY = window.innerHeight - 20;
    for (const el of surfaces) {
      const r = el.getBoundingClientRect();
      if (r.top <= topY && r.bottom >= topY) {
        const s = el.getAttribute("data-surface");
        if (s) header.setAttribute("data-surface", s);
      }
      if (r.top <= botY && r.bottom >= botY) {
        const s = el.getAttribute("data-surface");
        if (s) topBtn.setAttribute("data-surface", s);
      }
    }
    topBtn.classList.toggle("is-visible", window.scrollY >= window.innerHeight * 0.7);
  };
  window.addEventListener("scroll", sync, { passive: true });
  sync();
}

function mountCountdown(wrap: HTMLElement, headingEl: HTMLElement, srEl: HTMLElement): void {
  let cdTimer = 0;

  const cdCellH = () => {
    const w = window.innerWidth;
    if (w >= 1440) return 9;
    if (w >= 1024) return 7.5;
    if (w >= 768) return 6;
    if (w >= 480) return 4.2;
    if (w >= 390) return 3.35;
    return 2.9;
  };

  const getLocalTzLabel = (d: Date): string => {
    try {
      const tzName = Intl.DateTimeFormat(undefined, { timeZoneName: "short" })
        .formatToParts(d)
        .find((pt) => pt.type === "timeZoneName")?.value;
      if (tzName) return tzName;
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
      return "";
    }
  };

  const render = () => {
    const now = new Date();
    const xmas = getChristmasStatus(now);
    const ny = getNewYearStatus(now);

    // Automatically flip to New Year once Christmas arrives in the visitor's local timezone
    if (!manualCountdownChoice && state.countdownTarget === "xmas" && (isPastChristmasLocal(now) || getCountdown(xmas.targetMs, now.getTime()).isArrived)) {
      state.countdownTarget = "ny";
      document.querySelectorAll("[data-cdtarget]").forEach((b) => {
        b.setAttribute("aria-pressed", (b as HTMLElement).dataset.cdtarget === "ny" ? "true" : "false");
      });
    }

    const isNy = state.countdownTarget === "ny";
    const targetMs = isNy ? ny.targetMs : xmas.targetMs;
    const cd = getCountdown(targetMs, now.getTime());
    const ch = cdCellH();
    const sc = getSurfaceColors();
    const tzLabel = getLocalTzLabel(now);
    const tzSuffix = tzLabel ? ` · ${tzLabel}` : "";

    headingEl.textContent = isNy
      ? (ny.isNewYearDay ? `Happy New Year ${ny.targetYear}!${tzSuffix}` : `Happy New Year ${ny.targetYear} in${tzSuffix}`)
      : (xmas.isChristmasDay ? `Merry Christmas ${xmas.targetYear}!${tzSuffix}` : `Christmas Day ${xmas.targetYear} in${tzSuffix}`);

    const parts = [
      { val: String(cd.days).padStart(2, "0"), label: "days" },
      { val: String(cd.hours).padStart(2, "0"), label: "hours" },
      { val: String(cd.minutes).padStart(2, "0"), label: "mins" },
      { val: String(cd.seconds).padStart(2, "0"), label: "secs" },
    ];

    const celebrateMsg = ny.isNewYearDay && isNy
      ? `Happy New Year ${ny.targetYear}! Wishing you peace, warmth &amp; joy.`
      : xmas.isChristmasDay
        ? "Merry Christmas! Wishing you peace, warmth &amp; joy."
        : cd.isArrived
          ? `${isNy ? `Happy New Year ${ny.targetYear}!` : "Merry Christmas!"} Wishing you peace, warmth &amp; joy.`
          : "";

    wrap.innerHTML = `
      <div class="hero-cd-row">
        ${parts
          .map(
            (pt, i) => `
          <div class="cd-pair">
            <div class="cd-group">
              ${svgBitmapText(pt.val, ch, sc.heroFg, { ariaHidden: true, bold: true })}
              <span class="t-micro cd-group-label">${pt.label}</span>
            </div>
            ${i < 3 ? `<div class="cd-colon" style="margin:0 ${Math.max(2, Math.floor(ch * 0.4))}px;">${svgBitmapText(":", ch, sc.heroFg, { ariaHidden: true, bold: true })}</div>` : ""}
          </div>`
          )
          .join("")}
      </div>
      ${celebrateMsg ? `<p class="t-small countdown-celebrate">${celebrateMsg}</p>` : ""}
    `;

    srEl.textContent = `${cd.days} days, ${cd.hours} hours, ${cd.minutes} minutes, ${cd.seconds} seconds remaining.`;
    cdTimer = window.setTimeout(render, 1000 - (Date.now() % 1000) + 12);
  };

  render();
  const onRedraw = () => {
    window.clearTimeout(cdTimer);
    render();
  };
  window.addEventListener("resize", onRedraw, { passive: true });
  window.addEventListener("noel:palettechange", onRedraw);
  window.addEventListener("noel:cdtargetchange", onRedraw);
  state.cleanup.push(() => {
    window.clearTimeout(cdTimer);
    window.removeEventListener("resize", onRedraw);
    window.removeEventListener("noel:palettechange", onRedraw);
    window.removeEventListener("noel:cdtargetchange", onRedraw);
  });
}

function renderApp(): void {
  state.cleanup.forEach((fn) => fn());
  state.cleanup = [];

  const main = document.getElementById("main") as HTMLElement;
  const heroLabel = getDisplayName();
  document.title = state.sharedFromBanner
    ? `Wish for ${state.sharedFromBanner.to} from ${state.sharedFromBanner.from} — Christmas & New Year 2027`
    : `SRIJAN — Merry Christmas 2026 & Happy New Year 2027`;

  main.innerHTML = `
    <!-- SECTION 1: HERO (Dynamic Name + Festive Banner + Live Countdown) -->
    <section class="hero-sec" id="hero" data-surface="sodium">
      <div class="festive-banner t-micro" role="status">
        <span>★ MERRY CHRISTMAS 2026</span>
        <span class="festive-sep" aria-hidden="true">✦</span>
        <span>HAPPY NEW YEAR 2027 ★</span>
      </div>

      ${
        state.sharedFromBanner
          ? `<div class="shared-greeting-strip t-small">
              <span><strong>A festive wish for ${esc(state.sharedFromBanner.to)}</strong> from ${esc(state.sharedFromBanner.from)}.</span>
              <a class="btn-text t-micro u-anim" href="#card-section">Make your own card ↓</a>
            </div>`
          : ""
      }

      <div class="grid hero-meta-row" style="padding-inline:0;">
        <div class="hero-top-address t-lead">
          <div>Season’s Greetings</div>
          <div>Christmas &amp; New Year 2027</div>
        </div>
        <div class="hero-top-date t-micro tnum" id="hero-from-to-tag">
          ${state.card.toName.trim() ? `TO: ${esc(state.card.toName.toUpperCase())}` : `BY ${esc((state.card.fromName || "SRIJAN").toUpperCase())}`} · 25.12.26 / 01.01.27
        </div>
      </div>

      <figure class="hero-display-wrap">
        <canvas class="hero-canvas" id="hero-canvas" data-testid="hero-particle-canvas" aria-label="Pixel display showing ${esc(heroLabel)}"></canvas>
        <div class="grid hero-sub-row" style="padding-inline:0;">
          <figcaption class="hero-caption t-micro" id="hero-cycle-caption">For ${esc(heroLabel)} · click to morph</figcaption>
          <div class="hero-controls">
            <div class="seg-group" id="palette-switcher" role="group" aria-label="Color theme">
              ${(Object.keys(PALETTES) as PaletteKey[])
                .map(
                  (k) =>
                    `<button type="button" class="chip-toggle t-micro" data-pal="${k}" aria-pressed="${state.palette === k ? "true" : "false"}">${PALETTES[k].label}</button>`
                )
                .join("")}
            </div>
            <button type="button" class="chip-toggle t-micro" id="lights-toggle-btn" aria-pressed="${state.lightsOn ? "true" : "false"}">Lights: ${state.lightsOn ? "on" : "off"}</button>
            <button type="button" class="chip-toggle t-micro" id="snow-toggle-btn" aria-pressed="${state.snowOn ? "true" : "false"}">Snow: ${state.snowOn ? "on" : "off"}</button>
          </div>
        </div>
      </figure>

      <h1 class="hero-wish-headline" id="hero-wish-headline">
        ${
          state.card.toName.trim()
            ? `Merry Christmas, ${esc(state.card.toName.trim())} &amp; a bright Happy New Year 2027!`
            : "Merry Christmas 2026 &amp; a bright Happy New Year 2027!"
        }
      </h1>

      <div class="hero-countdown-panel">
        <div class="hero-cd-head">
          <span class="t-micro eyebrow-label" id="hero-cd-heading">Christmas Day 2026 in</span>
          <div class="seg-group" id="cd-target-group" role="group" aria-label="Countdown target">
            <button type="button" class="chip-toggle t-micro" data-cdtarget="xmas" aria-pressed="${state.countdownTarget === "xmas" ? "true" : "false"}">Christmas 2026</button>
            <button type="button" class="chip-toggle t-micro" data-cdtarget="ny" aria-pressed="${state.countdownTarget === "ny" ? "true" : "false"}">New Year 2027</button>
          </div>
        </div>
        <div id="hero-cd-wrap"></div>
        <p class="visually-hidden" id="hero-cd-sr" aria-live="off"></p>

        <div class="hero-cta-row">
          <a class="btn-primary t-small" href="#card-section"><span>Upload Photo &amp; Make Card</span></a>
          <a class="chip-toggle t-small" href="#tree-section">Decorate the Tree ↓</a>
        </div>
      </div>
    </section>

    <!-- SECTION 2: WISH CARD -->
    <section class="sec" id="card-section" data-surface="paper">
      <div class="grid">
        <p class="col-1-3 t-micro eyebrow-label">Wish Card</p>
        <div class="col-5-12">
          <h2 class="t-h2">Make a pixel wish card and send it to someone special.</h2>
          <p class="t-body" style="margin-top:10px;">Add your names to update the banner above, turn a photo into pixel art up to <strong>64×64</strong>, and download or share the card with your link.</p>
        </div>
      </div>
      <div class="grid">
        <div class="col-full" id="home-card-mount"></div>
      </div>
    </section>

    <!-- SECTION 3: INTERACTIVE CHRISTMAS TREE -->
    <section class="sec" id="tree-section" data-surface="ink">
      <div class="grid">
        <p class="col-1-3 t-micro eyebrow-label">Christmas Tree</p>
        <div class="col-5-12">
          <h2 class="t-h2 t-paper">Decorate the tree.</h2>
          <p class="t-body" style="margin-top:10px;">Hang ornaments with your own wishes, change the lights and topper, unwrap the five gifts below, or play a carol. Your tree appears on your wish card too.</p>
        </div>
      </div>
      <div class="grid">
        <div class="col-full" id="home-tree-mount"></div>
      </div>
    </section>
  `;

  // Hero morphing particle canvas
  initHeroParticleCanvas(
    main.querySelector("#hero-canvas") as HTMLCanvasElement,
    main.querySelector("#hero-cycle-caption") as HTMLElement,
    {
      getDisplayName,
      getBg: () => getSurfaceColors().heroBg,
      getInk: () => (isDarkActive() ? getPal().sodium : getPal().ink),
      getSparkles: () => {
        const p = getPal();
        return [p.coral, p.green, p.gold, p.blue, p.pink];
      },
      isMotionOn: () => state.motionOn,
      motion,
      onCleanup: (fn) => state.cleanup.push(fn),
    }
  );

  // Palette switcher
  main.querySelector("#palette-switcher")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-pal]") as HTMLElement | null;
    if (!btn) return;
    const key = btn.dataset.pal as PaletteKey;
    applyPalette(key);
    trackEvent("theme_switch", { type: "palette", value: key });
    main.querySelectorAll("[data-pal]").forEach((b) => {
      b.setAttribute("aria-pressed", (b as HTMLElement).dataset.pal === key ? "true" : "false");
    });
  });

  // Fairy lights toggle
  const lightsBtn = main.querySelector("#lights-toggle-btn") as HTMLButtonElement;
  lightsBtn.addEventListener("click", () => {
    state.lightsOn = !state.lightsOn;
    sSet("srijan.lights", state.lightsOn);
    lightsBtn.textContent = `Lights: ${state.lightsOn ? "on" : "off"}`;
    lightsBtn.setAttribute("aria-pressed", state.lightsOn ? "true" : "false");
    renderFairyLights();
  });

  // Snow toggle
  const snowBtn = main.querySelector("#snow-toggle-btn") as HTMLButtonElement;
  snowBtn.addEventListener("click", () => {
    state.snowOn = !state.snowOn;
    sSet("srijan.snow", state.snowOn);
    snowBtn.textContent = `Snow: ${state.snowOn ? "on" : "off"}`;
    snowBtn.setAttribute("aria-pressed", state.snowOn ? "true" : "false");
    snowCtrl.sync();
  });

  // Countdown target toggle (Christmas 2026 / New Year 2027)
  main.querySelector("#cd-target-group")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-cdtarget]") as HTMLElement | null;
    if (!btn) return;
    manualCountdownChoice = true;
    state.countdownTarget = btn.dataset.cdtarget as "xmas" | "ny";
    sSet("srijan.cdtarget", state.countdownTarget);
    main.querySelectorAll("[data-cdtarget]").forEach((b) => {
      b.setAttribute("aria-pressed", (b as HTMLElement).dataset.cdtarget === state.countdownTarget ? "true" : "false");
    });
    window.dispatchEvent(new CustomEvent("noel:cdtargetchange"));
  });

  mountCountdown(
    main.querySelector("#hero-cd-wrap") as HTMLElement,
    main.querySelector("#hero-cd-heading") as HTMLElement,
    main.querySelector("#hero-cd-sr") as HTMLElement
  );

  const mountBelowFold = () => {
    const treeMount = main.querySelector("#home-tree-mount") as HTMLElement | null;
    const cardMount = main.querySelector("#home-card-mount") as HTMLElement | null;
    const fromToTag = main.querySelector("#hero-from-to-tag") as HTMLElement | null;
    const wishHeadline = main.querySelector("#hero-wish-headline") as HTMLElement | null;

    // Photo-to-Pixel Wish Card Maker + Share JPG + Link
    if (cardMount) {
      mountCardSection(cardMount, {
        getState: () => state.card,
        saveState: (next) => {
          state.card = next;
          // Never persist uploaded photo pixels or names across visits so every link opens fresh
          sSet("srijan.card", {
            colorMode: next.colorMode,
            dither: next.dither,
            contrast: next.contrast,
            includeTree: next.includeTree,
          });
        },
        getPalette: getPal,
        getTree: () => state.tree,
        onRecipientChange: (name) => {
          const trimmed = name.trim();
          if (fromToTag) {
            fromToTag.textContent = trimmed
              ? `TO: ${trimmed.toUpperCase()} · 25.12.26 / 01.01.27`
              : `BY ${(state.card.fromName || "SRIJAN").toUpperCase()} · 25.12.26 / 01.01.27`;
          }
          if (wishHeadline) {
            wishHeadline.textContent = trimmed
              ? `Merry Christmas, ${trimmed} & a bright Happy New Year 2027!`
              : "Merry Christmas 2026 & a bright Happy New Year 2027!";
          }
          window.dispatchEvent(new CustomEvent("noel:namechange"));
        },
        buildShareUrl,
        onCleanup: (fn) => state.cleanup.push(fn),
      });
    }

    // Interactive Christmas tree
    if (treeMount) {
      mountChristmasTree(treeMount, {
        getState: () => state.tree,
        saveState: (next) => {
          state.tree = next;
          sSet("srijan.tree", state.tree);
          window.dispatchEvent(new CustomEvent("noel:treechange"));
        },
        isMotionOn: () => state.motionOn,
        onCleanup: (fn) => state.cleanup.push(fn),
        onTipShow: showTip,
        onTipHide: hideTip,
      });
    }
  };

  // Let the hero & countdown paint first on mobile before mounting heavy below-the-fold widgets
  const hashTarget = window.location.hash;
  if (hashTarget === "#card-section" || hashTarget === "#share-panel" || hashTarget === "#tree-section") {
    mountBelowFold();
  } else {
    let timer = 0;
    const raf = window.requestAnimationFrame(() => {
      timer = window.setTimeout(mountBelowFold, 0);
    });
    state.cleanup.push(() => {
      window.cancelAnimationFrame(raf);
      if (timer) window.clearTimeout(timer);
    });
  }

  setupObservers();
}

// Boot
initChrome();
initTrail();
renderApp();
