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
function encodeTreeOrnaments(orns: TreeOrnament[]): string {
  return orns
    .slice(0, 20)
    .map((o) => {
      const idx = Math.max(0, ORN_CODE_LIST.indexOf(o.type));
      return `${o.row}.${o.col}.${idx}`;
    })
    .join(",");
}
function decodeTreeOrnaments(raw: string | undefined): TreeOrnament[] | null {
  if (!raw) return null;
  const parts = raw.split(",").filter(Boolean);
  const out: TreeOrnament[] = [];
  parts.forEach((p, i) => {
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
  return out.length > 0 ? out : null;
}

const initialPaletteKey = (() => {
  const saved = sGet<PaletteKey>("srijan.palette", "raster");
  return saved in PALETTES ? saved : "raster";
})();

const state = {
  palette: initialPaletteKey as PaletteKey,
  motionOn: sGet<boolean | null>("srijan.motion", null) ?? !prefersReduce,
  snowOn: sGet<boolean>("srijan.snow", !prefersReduce),
  lightsOn: sGet<boolean>("srijan.lights", true),
  countdownTarget: sGet<"xmas" | "ny">("srijan.cdtarget", "xmas"),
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
    if (saved && Array.isArray(saved.pixels) && saved.pixels.length === (saved.gridSize || 16) ** 2) {
      return Object.assign(base, saved);
    }
    return Object.assign(base, saved, {
      gridSize: base.gridSize,
      pixels: base.pixels,
    });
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
  }
}

hydrateFromShareUrl();

const getPal = () => PALETTES[state.palette];
const getDisplayName = () => sanitizeHeroName(state.card.toName || "SRIJAN", "SRIJAN");

function buildShareUrl(): string {
  const qs = encodeShareQuery({
    to: state.card.toName,
    from: state.card.fromName,
    msg: state.card.message,
    pal: state.palette,
    light: state.tree.lightMode,
    top: state.tree.topper,
    treeTheme: state.tree.theme,
    orn: encodeTreeOrnaments(state.tree.ornaments),
  });
  return `${window.location.origin}${window.location.pathname}${qs ? "?" + qs : ""}`;
}

function applyPalette(key: PaletteKey): void {
  state.palette = key;
  sSet("srijan.palette", key);
  const p = PALETTES[key];
  const root = document.documentElement.style;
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

// Subtle festive pixel trail on desktop
function initTrail(): void {
  if (!window.matchMedia || !window.matchMedia("(pointer: fine)").matches) return;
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

  window.addEventListener(
    "pointermove",
    (e) => {
      if (!state.motionOn || document.documentElement.classList.contains("menu-open")) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const surf = el?.closest?.("[data-surface]")?.getAttribute("data-surface") || "sodium";
      if (surf === "ink") return;
      const gx = Math.floor(e.clientX / 16);
      const gy = Math.floor(e.clientY / 16);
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
    },
    { passive: true }
  );
}

function setMotionState(on: boolean): void {
  state.motionOn = on;
  sSet("srijan.motion", on);
  document.documentElement.classList.toggle("motion-on", on);
  const label = on ? "(Motion: on)" : "(Motion: off)";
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
  footer.innerHTML = `
    <div class="grid">
      <div class="col-full">
        ${svgBitmapText("SRIJAN", 10, p.sodium, { fluid: true, bold: true, className: "footer-logo-svg", ariaHidden: true })}
      </div>
    </div>
    <div class="grid footer-cols">
      <div class="footer-block">
        <p class="t-micro footer-block-head">(Wishes)</p>
        <p class="t-small">Merry Christmas 2026<br>Happy New Year 2027<br>Warmth, peace &amp; light<br>Shared by Srijan</p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">(Sections)</p>
        <ul class="footer-nav-list">
          ${NAV_ITEMS.map((n) => `<li><a class="btn-text t-small u-anim" href="${esc(n.href)}">(${esc(n.label)})</a></li>`).join("")}
        </ul>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">(Open Source)</p>
        <p class="t-small">Static Vite app ready for GitHub &amp; Vercel. Photos are converted to pixel art locally in your browser — nothing is uploaded to any server.</p>
      </div>
      <div class="footer-block">
        <p class="t-micro footer-block-head">(Share &amp; Remix)</p>
        <p class="t-small">Customize the recipient name, upload a photo, decorate your tree, export a crisp JPG, and send the link so friends can make their own.</p>
      </div>
    </div>
    <div class="grid footer-bottom">
      <p class="footer-honesty t-small">Merry Christmas 2026 &amp; Happy New Year 2027 — Built by Srijan · Deployed on Vercel · Source on GitHub.</p>
      <p class="footer-ver t-micro">2026 → 2027</p>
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
    (n) => `<a class="nav-link t-micro u-anim" href="${esc(n.href)}">(${esc(n.label)})</a>`
  ).join("");
  document.getElementById("menu-nav")!.innerHTML = NAV_ITEMS.map(
    (n) => `<a class="t-h1" href="${esc(n.href)}">${esc(n.label)}</a>`
  ).join("");

  const menuCardBtn = document.getElementById("menu-card-btn") as HTMLAnchorElement | null;
  if (menuCardBtn) menuCardBtn.setAttribute("href", "#card-section");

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

  const render = () => {
    const isNy = state.countdownTarget === "ny";
    const xmas = getChristmasStatus(new Date());
    const ny = getNewYearStatus(new Date());
    const targetMs = isNy ? ny.targetMs : xmas.targetMs;
    const cd = getCountdown(targetMs, Date.now());
    const ch = cdCellH();
    const p = getPal();

    headingEl.textContent = isNy
      ? `(Happy New Year ${ny.targetYear} in)`
      : `(Christmas Day ${xmas.targetYear} in)`;

    const parts = [
      { val: String(cd.days).padStart(2, "0"), label: "days" },
      { val: String(cd.hours).padStart(2, "0"), label: "hours" },
      { val: String(cd.minutes).padStart(2, "0"), label: "mins" },
      { val: String(cd.seconds).padStart(2, "0"), label: "secs" },
    ];

    wrap.innerHTML = `
      <div class="hero-cd-row">
        ${parts
          .map(
            (pt, i) => `
          <div class="cd-pair">
            <div class="cd-group">
              ${svgBitmapText(pt.val, ch, p.ink, { ariaHidden: true, bold: true })}
              <span class="t-micro cd-group-label">${pt.label}</span>
            </div>
            ${i < 3 ? `<div class="cd-colon" style="margin:0 ${Math.max(2, Math.floor(ch * 0.4))}px;">${svgBitmapText(":", ch, p.ink, { ariaHidden: true, bold: true })}</div>` : ""}
          </div>`
          )
          .join("")}
      </div>
      ${cd.isArrived ? `<p class="t-small countdown-celebrate">${isNy ? `Happy New Year ${ny.targetYear}!` : "Merry Christmas!"} Wishing you peace, warmth &amp; joy.</p>` : ""}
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
              <a class="btn-text t-micro u-anim" href="#card-section">(Make &amp; reshare your own ↓)</a>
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
          <figcaption class="hero-caption t-micro" id="hero-cycle-caption">(For ${esc(heroLabel)} · click to morph)</figcaption>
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
          <span class="t-micro" id="hero-cd-heading">(Christmas Day 2026 in)</span>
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

    <!-- SECTION 2: PHOTO-TO-PIXEL WISH CARD & SHARE JPG + LINK (TOP) -->
    <section class="sec" id="card-section" data-surface="paper">
      <div class="grid">
        <p class="col-1-3 t-micro">(Wish card &amp; pixel converter)</p>
        <div class="col-5-12">
          <h2 class="t-h2">Upload your photo, turn it into pixel art, and share the card.</h2>
          <p class="t-body" style="margin-top:10px;">Set who it’s <strong>From</strong> and <strong>To</strong> (the big pixel name at the top updates instantly!), convert any photo up to <strong>64×64</strong> pixel art in your festive theme, and send a crisp JPG card with a remixable link.</p>
        </div>
      </div>
      <div class="grid">
        <div class="col-full" id="home-card-mount"></div>
      </div>
    </section>

    <!-- SECTION 3: INTERACTIVE PIXEL CHRISTMAS TREE -->
    <section class="sec" id="tree-section" data-surface="ink">
      <div class="grid">
        <p class="col-1-3 t-micro">(Christmas tree)</p>
        <div class="col-5-12">
          <h2 class="t-h2 t-paper">Decorate the pixel tree.</h2>
          <p class="t-body" style="margin-top:10px;">Hang ornaments with wishes, switch the fairy lights &amp; topper, unwrap the five gifts below, or play a music box carol. Your tree joins your wish card automatically!</p>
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
      getBg: () => getPal().sodium,
      getInk: () => getPal().ink,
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

  // Interactive Christmas tree
  mountChristmasTree(main.querySelector("#home-tree-mount") as HTMLElement, {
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

  // Photo-to-Pixel Wish Card Maker + Share JPG + Link
  const fromToTag = main.querySelector("#hero-from-to-tag") as HTMLElement;
  const wishHeadline = main.querySelector("#hero-wish-headline") as HTMLElement;
  mountCardSection(main.querySelector("#home-card-mount") as HTMLElement, {
    getState: () => state.card,
    saveState: (next) => {
      state.card = next;
      sSet("srijan.card", state.card);
    },
    getPalette: getPal,
    getTree: () => state.tree,
    onRecipientChange: (name) => {
      const trimmed = name.trim();
      fromToTag.textContent = trimmed
        ? `TO: ${trimmed.toUpperCase()} · 25.12.26 / 01.01.27`
        : `BY ${(state.card.fromName || "SRIJAN").toUpperCase()} · 25.12.26 / 01.01.27`;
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

  setupObservers();
}

// Boot
initChrome();
initTrail();
renderApp();
