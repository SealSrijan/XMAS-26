import {
  DEFAULT_ORNAMENTS,
  ORNAMENT_TYPES,
  UNDER_TREE_GIFTS,
  type OrnamentTypeId,
  type TreeOrnament,
} from "../data/christmasData";
import { esc, hashStr, svgPixelIcon } from "../lib/bitmap";
import { musicBox } from "../lib/chimes";
import { isTreeFoliageCell, isTreeTrunkCell } from "../lib/christmas";

export type LightMode = "twinkle" | "chase" | "warm" | "steady" | "off";
export type TopperType = "star" | "snowflake" | "angel";
export type TreeTheme = "pine" | "frosted" | "midnight";

export interface TreeState {
  ornaments: TreeOrnament[];
  lightMode: LightMode;
  topper: TopperType;
  theme: TreeTheme;
  openedGifts: string[];
  soundOn: boolean;
}

const TREE_PALETTES: Record<
  TreeTheme,
  { bg: string; snow: string; foliage: [string, string, string]; trunk: [string, string]; garland: string }
> = {
  pine: {
    bg: "#070B09",
    snow: "#FFFFFF",
    foliage: ["#145334", "#1E8E5A", "#2AB071"],
    trunk: ["#5C3A21", "#3D2616"],
    garland: "#0F3D26",
  },
  frosted: {
    bg: "#091118",
    snow: "#E8F4FF",
    foliage: ["#1E4E5F", "#2D7A8A", "#C7E9F1"],
    trunk: ["#4B3C32", "#322720"],
    garland: "#173C49",
  },
  midnight: {
    bg: "#0C0714",
    snow: "#F3ACF0",
    foliage: ["#183C3E", "#2370E8", "#22C98A"],
    trunk: ["#442937", "#2B1923"],
    garland: "#13293D",
  },
};

const LIGHT_COORDS: Array<[number, number]> = [
  [8, 13], [8, 16], [8, 18],
  [12, 11], [12, 14], [12, 17], [12, 20],
  [16, 9], [16, 12], [16, 15], [16, 18], [16, 22],
  [20, 8], [20, 11], [20, 14], [20, 17], [20, 20], [20, 23],
  [24, 7], [24, 10], [24, 13], [24, 16], [24, 19], [24, 22], [24, 24],
  [28, 6], [28, 9], [28, 12], [28, 15], [28, 18], [28, 21], [28, 25],
];

const LIGHT_COLORS = ["#FF4D4D", "#F5B700", "#22C98A", "#5BA8FF", "#F3ACF0"];

function drawTopperPixels(topper: TopperType, phase: number): string {
  const glow = phase % 2 === 0 ? "#FFE270" : "#F5B700";
  const core = "#FFFFFF";
  if (topper === "snowflake") {
    const pts: Array<[number, number, string]> = [
      [15, 0, "#D6EAFF"], [16, 0, "#D6EAFF"],
      [13, 1, "#88CCFF"], [15, 1, "#FFFFFF"], [16, 1, "#FFFFFF"], [18, 1, "#88CCFF"],
      [14, 2, "#88CCFF"], [15, 2, "#D6EAFF"], [16, 2, "#D6EAFF"], [17, 2, "#88CCFF"],
      [15, 3, glow], [16, 3, glow],
    ];
    return pts.map(([c, r, f]) => `<rect x="${c * 10}" y="${r * 10}" width="10" height="10" fill="${f}"/>`).join("");
  }
  if (topper === "angel") {
    const pts: Array<[number, number, string]> = [
      [15, 0, glow], [16, 0, glow],
      [14, 1, "#FFFFFF"], [15, 1, "#FFE8CC"], [16, 1, "#FFE8CC"], [17, 1, "#FFFFFF"],
      [12, 2, "#D6EAFF"], [13, 2, "#FFFFFF"], [14, 2, "#FFFFFF"], [15, 2, "#FFFFFF"],
      [16, 2, "#FFFFFF"], [17, 2, "#FFFFFF"], [18, 2, "#FFFFFF"], [19, 2, "#D6EAFF"],
      [14, 3, glow], [15, 3, "#FFFFFF"], [16, 3, "#FFFFFF"], [17, 3, glow],
    ];
    return pts.map(([c, r, f]) => `<rect x="${c * 10}" y="${r * 10}" width="10" height="10" fill="${f}"/>`).join("");
  }
  // Classic crisp glowing pixel star
  const pts: Array<[number, number, string]> = [
    [15, 0, glow], [16, 0, glow],
    [14, 1, glow], [15, 1, core], [16, 1, core], [17, 1, glow],
    [12, 2, glow], [13, 2, glow], [14, 2, core], [15, 2, core], [16, 2, core], [17, 2, core], [18, 2, glow], [19, 2, glow],
    [14, 3, glow], [15, 3, glow], [16, 3, glow], [17, 3, glow],
  ];
  return pts.map(([c, r, f]) => `<rect x="${c * 10}" y="${r * 10}" width="10" height="10" fill="${f}"/>`).join("");
}

function drawOrnamentPixels(orn: TreeOrnament): string {
  const x = orn.col * 10;
  const y = orn.row * 10;
  const meta = ORNAMENT_TYPES.find((o) => o.id === orn.type) || ORNAMENT_TYPES[0];

  if (orn.type === "candy") {
    return `<g data-orn-id="${esc(orn.id)}" class="tree-orn-hit">
      <rect x="${x}" y="${y}" width="10" height="10" fill="#FFFFFF"/>
      <rect x="${x}" y="${y + 2}" width="10" height="2" fill="#E53935"/>
      <rect x="${x}" y="${y + 6}" width="10" height="2" fill="#E53935"/>
      <rect x="${x + 2}" y="${y - 2}" width="6" height="2" fill="#E53935"/>
    </g>`;
  }
  if (orn.type === "bell") {
    return `<g data-orn-id="${esc(orn.id)}" class="tree-orn-hit">
      <rect x="${x + 2}" y="${y}" width="6" height="2" fill="#F5B700"/>
      <rect x="${x + 1}" y="${y + 2}" width="8" height="6" fill="#F5B700"/>
      <rect x="${x}" y="${y + 7}" width="10" height="2" fill="#D99B00"/>
      <rect x="${x + 4}" y="${y + 9}" width="2" height="2" fill="#FFFFFF"/>
    </g>`;
  }
  if (orn.type === "heart") {
    return `<g data-orn-id="${esc(orn.id)}" class="tree-orn-hit">
      <rect x="${x + 1}" y="${y + 1}" width="3" height="3" fill="${meta.color}"/>
      <rect x="${x + 6}" y="${y + 1}" width="3" height="3" fill="${meta.color}"/>
      <rect x="${x}" y="${y + 3}" width="10" height="3" fill="${meta.color}"/>
      <rect x="${x + 2}" y="${y + 6}" width="6" height="2" fill="${meta.color}"/>
      <rect x="${x + 4}" y="${y + 8}" width="2" height="2" fill="${meta.color}"/>
    </g>`;
  }
  if (orn.type === "snow") {
    return `<g data-orn-id="${esc(orn.id)}" class="tree-orn-hit">
      <rect x="${x + 4}" y="${y}" width="2" height="10" fill="#FFFFFF"/>
      <rect x="${x}" y="${y + 4}" width="10" height="2" fill="#FFFFFF"/>
      <rect x="${x + 2}" y="${y + 2}" width="6" height="6" fill="#88CCFF"/>
      <rect x="${x + 4}" y="${y + 4}" width="2" height="2" fill="#FFFFFF"/>
    </g>`;
  }
  return `<g data-orn-id="${esc(orn.id)}" class="tree-orn-hit">
    <rect x="${x + 3}" y="${y - 2}" width="4" height="2" fill="#F5B700"/>
    <rect x="${x + 1}" y="${y}" width="8" height="2" fill="${meta.color}"/>
    <rect x="${x}" y="${y + 2}" width="10" height="6" fill="${meta.color}"/>
    <rect x="${x + 1}" y="${y + 8}" width="8" height="2" fill="${meta.color}"/>
    <rect x="${x + 2}" y="${y + 2}" width="2" height="2" fill="${meta.accent}"/>
  </g>`;
}

export function mountChristmasTree(
  container: HTMLElement,
  opts: {
    getState: () => TreeState;
    saveState: (next: TreeState) => void;
    isMotionOn: () => boolean;
    onCleanup: (fn: () => void) => void;
    onTipShow: (rect: DOMRect, text: string, immediate?: boolean) => void;
    onTipHide: () => void;
    compact?: boolean;
  }
): void {
  let selectedOrnType: OrnamentTypeId = "bauble-red";
  let noteDraft = "";
  let phase = 0;
  let activeGiftWish: string | null = null;
  let activeOrnId: string | null = null;
  let playingSong: string | null = musicBox.getCurrent();

  container.innerHTML = `
    <div class="grid tree-sec-inner" style="padding-inline:0;">
      <div class="tree-stage-col">
        <div class="tree-frame">
          <svg
            class="tree-svg"
            id="interactive-tree-svg"
            data-testid="christmas-tree-svg"
            viewBox="0 0 320 390"
            shape-rendering="crispEdges"
            role="img"
            aria-label="Interactive pixel Christmas tree. Click branches to hang ornaments, right-click an ornament to remove it."
          ></svg>
          <div class="tree-gifts-row" id="tree-gifts-row"></div>
          <div id="tree-wish-slot" aria-live="polite"></div>
        </div>
        <p class="t-micro t-sodium" style="margin-top:10px;" id="tree-stats-line"></p>
      </div>

      <div class="tree-panel-col">
        <div class="tree-control-block" style="border-top:0; padding-top:0;">
          <span class="t-micro tree-control-label">01 · Pick an ornament</span>
          <div class="ornament-picker" id="tree-orn-picker">
            ${ORNAMENT_TYPES.map(
              (o) => `
              <button type="button" class="orn-btn" data-orn-type="${esc(o.id)}" aria-pressed="${o.id === selectedOrnType ? "true" : "false"}">
                <span class="orn-swatch" style="background-color:${o.color};"></span>
                <span>${esc(o.label)}</span>
              </button>`
            ).join("")}
          </div>
          <div class="field-group" style="margin-top:12px;">
            <label class="t-micro" for="tree-note-input">Wish note (optional)</label>
            <input class="text-input" id="tree-note-input" type="text" maxlength="48" placeholder="e.g. Safe travels home">
          </div>
        </div>

        <div class="tree-control-block">
          <span class="t-micro tree-control-label">02 · Lights, topper &amp; tree</span>
          <div class="seg-group" id="tree-light-modes">
            ${(["twinkle", "chase", "warm", "steady", "off"] as LightMode[])
              .map(
                (m) =>
                  `<button type="button" class="chip-toggle t-micro" data-light="${m}" aria-pressed="false">${m[0].toUpperCase() + m.slice(1)}</button>`
              )
              .join("")}
          </div>
          <div class="seg-group" id="tree-toppers" style="margin-top:8px;">
            ${(["star", "snowflake", "angel"] as TopperType[])
              .map(
                (t) =>
                  `<button type="button" class="chip-toggle t-micro" data-topper="${t}" aria-pressed="false">Topper: ${t[0].toUpperCase() + t.slice(1)}</button>`
              )
              .join("")}
          </div>
          <div class="seg-group" id="tree-themes" style="margin-top:8px;">
            ${(["pine", "frosted", "midnight"] as TreeTheme[])
              .map(
                (th) =>
                  `<button type="button" class="chip-toggle t-micro" data-theme="${th}" aria-pressed="false">${th[0].toUpperCase() + th.slice(1)}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="tree-control-block">
          <span class="t-micro tree-control-label">03 · Music box</span>
          <div class="tree-music-row" id="tree-music-row">
            ${musicBox
              .getSongs()
              .map(
                (s) =>
                  `<button type="button" class="chip-toggle t-micro" data-song="${esc(s.key)}" aria-pressed="false">${esc(s.label)}</button>`
              )
              .join("")}
            <button type="button" class="chip-toggle t-micro" id="tree-sound-toggle" aria-pressed="true">Chimes: on</button>
          </div>
        </div>

        <div class="tree-control-block">
          <span class="t-micro tree-control-label">04 · Actions</span>
          <div class="tree-actions-row">
            <button type="button" class="btn-primary btn-sm t-micro" id="tree-auto-btn"><span>Auto-decorate</span></button>
            <button type="button" class="chip-toggle t-micro" id="tree-reset-btn">Default set</button>
            <button type="button" class="chip-toggle t-micro" id="tree-clear-btn">Clear ornaments</button>
            <button type="button" class="chip-toggle t-micro" id="tree-download-btn">Download SVG</button>
          </div>
        </div>

        <div class="tree-control-block">
          <span class="t-micro tree-control-label">05 · Branch wishes</span>
          <div class="tree-notes-list" id="tree-notes-list"></div>
        </div>
      </div>
    </div>
  `;

  const svgEl = container.querySelector("#interactive-tree-svg") as SVGSVGElement;
  const giftsRow = container.querySelector("#tree-gifts-row") as HTMLElement;
  const wishSlot = container.querySelector("#tree-wish-slot") as HTMLElement;
  const statsLine = container.querySelector("#tree-stats-line") as HTMLElement;
  const notesList = container.querySelector("#tree-notes-list") as HTMLElement;
  const noteInput = container.querySelector("#tree-note-input") as HTMLInputElement;
  const soundToggleBtn = container.querySelector("#tree-sound-toggle") as HTMLButtonElement;

  const renderSvg = () => {
    const st = opts.getState();
    const pal = TREE_PALETTES[st.theme] || TREE_PALETTES.pine;
    let out = `<rect x="0" y="0" width="320" height="390" fill="${pal.bg}"/>`;

    // Crisp background pixel stars
    for (let i = 0; i < 24; i++) {
      const h = hashStr("bgstar-" + i);
      const sx = (h % 31) * 10;
      const sy = ((h >> 5) % 24) * 10;
      if (sy >= 30 && Math.abs(sx - 155) < 40) continue;
      const bright = (phase + i) % 5 === 0 ? "#FFFFFF" : "#3A4942";
      out += `<rect x="${sx + 4}" y="${sy + 4}" width="2" height="2" fill="${bright}"/>`;
    }

    // Snow floor mound
    out += `<rect x="0" y="360" width="320" height="30" fill="${pal.snow}"/>`;
    for (let c = 0; c < 32; c++) {
      if ((c + 1) % 3 === 0 || (c > 8 && c < 23)) {
        out += `<rect x="${c * 10}" y="350" width="10" height="10" fill="${pal.snow}"/>`;
      }
    }

    // Foliage pixels
    for (let r = 0; r < 36; r++) {
      for (let c = 0; c < 32; c++) {
        if (isTreeFoliageCell(r, c, 36, 32)) {
          const edge = !isTreeFoliageCell(r, c - 1, 36, 32) || !isTreeFoliageCell(r, c + 1, 36, 32);
          const shadeIdx = edge ? 2 : (r + c) % 4 === 0 ? 0 : 1;
          out += `<rect x="${c * 10}" y="${r * 10}" width="10" height="10" fill="${pal.foliage[shadeIdx]}"/>`;
        } else if (isTreeTrunkCell(r, c)) {
          const tc = c === 14 || c === 17 ? pal.trunk[1] : pal.trunk[0];
          out += `<rect x="${c * 10}" y="${r * 10}" width="10" height="10" fill="${tc}"/>`;
        }
      }
    }

    // Subtle garland wire & fairy lights
    for (let i = 0; i < LIGHT_COORDS.length; i++) {
      const [lr, lc] = LIGHT_COORDS[i];
      let fill = "#28352E";
      let size = 4;
      if (st.lightMode === "steady") {
        fill = LIGHT_COLORS[i % LIGHT_COLORS.length];
        size = 6;
      } else if (st.lightMode === "warm") {
        fill = (phase + i) % 3 === 0 ? "#FFFFFF" : "#FFD966";
        size = (phase + i) % 3 === 0 ? 7 : 6;
      } else if (st.lightMode === "chase") {
        const lit = (i + phase) % 4 === 0;
        fill = lit ? LIGHT_COLORS[i % LIGHT_COLORS.length] : "#4B554F";
        size = lit ? 8 : 4;
      } else if (st.lightMode === "twinkle") {
        const lit = (hashStr(i + "-" + phase) % 3) !== 0;
        fill = lit ? LIGHT_COLORS[i % LIGHT_COLORS.length] : "#35403A";
        size = lit ? 7 : 4;
      }
      const off = (10 - size) / 2;
      out += `<rect x="${lc * 10 + off}" y="${lr * 10 + off}" width="${size}" height="${size}" fill="${fill}"/>`;
    }

    // Star/Snowflake/Angel Topper
    out += drawTopperPixels(st.topper, phase);

    // User ornaments
    for (const orn of st.ornaments) {
      out += drawOrnamentPixels(orn);
    }

    // Mini wrapped pixel gifts drawn right at the base of the trunk
    const baseGiftPositions = [
      { x: 52, w: 32, h: 24, c: "#E53935", r: "#F5B700" },
      { x: 92, w: 28, h: 18, c: "#2370E8", r: "#FFFFFF" },
      { x: 196, w: 30, h: 22, c: "#F5B700", r: "#E53935" },
      { x: 234, w: 36, h: 26, c: "#A98BF7", r: "#FFFFFF" },
    ];
    for (const g of baseGiftPositions) {
      const gy = 360 - g.h;
      out += `<rect x="${g.x}" y="${gy}" width="${g.w}" height="${g.h}" fill="${g.c}"/>`;
      out += `<rect x="${g.x + Math.floor(g.w / 2) - 2}" y="${gy}" width="4" height="${g.h}" fill="${g.r}"/>`;
      out += `<rect x="${g.x}" y="${gy + Math.floor(g.h / 2) - 2}" width="${g.w}" height="4" fill="${g.r}"/>`;
    }

    svgEl.innerHTML = out;
    statsLine.textContent = `${st.ornaments.length} ornaments hung · ${st.openedGifts.length}/${UNDER_TREE_GIFTS.length} gifts unwrapped · lights: ${st.lightMode}`;
  };

  const renderControls = () => {
    const st = opts.getState();
    container.querySelectorAll("[data-light]").forEach((btn) => {
      btn.setAttribute("aria-pressed", (btn as HTMLElement).dataset.light === st.lightMode ? "true" : "false");
    });
    container.querySelectorAll("[data-topper]").forEach((btn) => {
      btn.setAttribute("aria-pressed", (btn as HTMLElement).dataset.topper === st.topper ? "true" : "false");
    });
    container.querySelectorAll("[data-theme]").forEach((btn) => {
      btn.setAttribute("aria-pressed", (btn as HTMLElement).dataset.theme === st.theme ? "true" : "false");
    });
    container.querySelectorAll("[data-song]").forEach((btn) => {
      btn.setAttribute("aria-pressed", (btn as HTMLElement).dataset.song === playingSong ? "true" : "false");
    });
    soundToggleBtn.textContent = st.soundOn ? "Chimes: on" : "Chimes: off";
    soundToggleBtn.setAttribute("aria-pressed", st.soundOn ? "true" : "false");

    giftsRow.innerHTML = UNDER_TREE_GIFTS.map((g) => {
      const opened = st.openedGifts.includes(g.id);
      return `<button type="button" class="tree-gift-btn${opened ? " is-opened" : ""}" data-gift-id="${esc(g.id)}" aria-label="${opened ? "Re-read wish from " + g.label : "Unwrap " + g.label}">
        <span style="color:${opened ? "#F5B700" : g.color};">${svgPixelIcon(opened ? "star" : "gift", 16)}</span>
        <span class="t-micro">${opened ? "Opened" : esc(g.label)}</span>
      </button>`;
    }).join("");

    if (activeGiftWish) {
      wishSlot.innerHTML = `<div class="tree-wish-banner t-small">
        <strong>From under the tree:</strong> ${esc(activeGiftWish)}
      </div>`;
    } else if (activeOrnId) {
      const orn = st.ornaments.find((o) => o.id === activeOrnId);
      if (orn) {
        wishSlot.innerHTML = `<div class="tree-wish-banner t-small" style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
          <span><strong>Branch wish:</strong> ${esc(orn.note || "No note attached")}</span>
          <button type="button" class="chip-toggle t-micro" id="tree-remove-active-orn" style="border-color:#FFFFFF;color:#FFFFFF;">Remove</button>
        </div>`;
        wishSlot.querySelector("#tree-remove-active-orn")?.addEventListener("click", () => {
          const cur = opts.getState();
          opts.saveState({ ...cur, ornaments: cur.ornaments.filter((o) => o.id !== orn.id) });
          activeOrnId = null;
          renderAll();
        });
      } else {
        wishSlot.innerHTML = "";
      }
    } else {
      wishSlot.innerHTML = "";
    }

    if (st.ornaments.length === 0) {
      notesList.innerHTML = `<p class="t-micro">No ornaments hung yet. Click any green branch or press Auto-decorate.</p>`;
    } else {
      notesList.innerHTML = st.ornaments
        .slice(-12)
        .reverse()
        .map((o) => {
          const meta = ORNAMENT_TYPES.find((t) => t.id === o.type) || ORNAMENT_TYPES[0];
          return `<div class="tree-note-row t-micro">
            <span><strong style="color:${meta.color};">■</strong> ${esc(o.note || meta.label)}</span>
            <button type="button" class="btn-text t-micro" data-del-orn="${esc(o.id)}" aria-label="Remove ornament ${esc(o.note || meta.label)}">Remove</button>
          </div>`;
        })
        .join("");
    }
  };

  const renderAll = () => {
    renderSvg();
    renderControls();
  };

  // Click on tree SVG to add ornament or inspect/remove
  svgEl.addEventListener("click", (e) => {
    const target = e.target as Element;
    const hitOrn = target.closest?.(".tree-orn-hit") as Element | null;
    if (hitOrn) {
      const id = hitOrn.getAttribute("data-orn-id");
      if (id) {
        activeGiftWish = null;
        activeOrnId = id;
        if (opts.getState().soundOn) musicBox.chime(784, 0.25);
        renderControls();
        return;
      }
    }
    const rect = svgEl.getBoundingClientRect();
    const col = Math.min(31, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 32)));
    const row = Math.min(38, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * 39)));
    if (row <= 3) {
      // Clicking topper cycles topper & plays sparkle chord!
      const order: TopperType[] = ["star", "snowflake", "angel"];
      const cur = opts.getState();
      const nextTopper = order[(order.indexOf(cur.topper) + 1) % order.length];
      opts.saveState({ ...cur, topper: nextTopper });
      if (cur.soundOn) musicBox.playSparkleChord();
      renderAll();
      return;
    }
    if (!isTreeFoliageCell(row, col, 36, 32)) return;
    const cur = opts.getState();
    const existing = cur.ornaments.find((o) => o.row === row && o.col === col);
    if (existing) {
      activeGiftWish = null;
      activeOrnId = existing.id;
      renderControls();
      return;
    }
    const newOrn: TreeOrnament = {
      id: "orn-" + Date.now() + "-" + Math.floor(Math.random() * 999),
      row,
      col,
      type: selectedOrnType,
      note: noteDraft.trim().slice(0, 48),
    };
    activeGiftWish = null;
    activeOrnId = newOrn.id;
    opts.saveState({ ...cur, ornaments: [...cur.ornaments, newOrn] });
    if (cur.soundOn) musicBox.playOrnamentPop();
    noteInput.value = "";
    noteDraft = "";
    renderAll();
  });

  svgEl.addEventListener("contextmenu", (e) => {
    const hitOrn = (e.target as Element).closest?.(".tree-orn-hit");
    if (!hitOrn) return;
    e.preventDefault();
    const id = hitOrn.getAttribute("data-orn-id");
    if (!id) return;
    const cur = opts.getState();
    opts.saveState({ ...cur, ornaments: cur.ornaments.filter((o) => o.id !== id) });
    if (activeOrnId === id) activeOrnId = null;
    opts.onTipHide();
    renderAll();
  });

  svgEl.addEventListener("pointermove", (e) => {
    const hitOrn = (e.target as Element).closest?.(".tree-orn-hit");
    if (hitOrn) {
      const id = hitOrn.getAttribute("data-orn-id");
      const orn = opts.getState().ornaments.find((o) => o.id === id);
      if (orn) {
        opts.onTipShow(
          (hitOrn as Element).getBoundingClientRect(),
          `${orn.note || ORNAMENT_TYPES.find((t) => t.id === orn.type)?.label || "Ornament"} (right-click to remove)`,
          true
        );
        return;
      }
    }
    opts.onTipHide();
  });
  svgEl.addEventListener("pointerleave", () => opts.onTipHide());

  // Gifts click
  giftsRow.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-gift-id]") as HTMLElement | null;
    if (!btn) return;
    const gid = btn.dataset.giftId!;
    const gift = UNDER_TREE_GIFTS.find((g) => g.id === gid);
    if (!gift) return;
    const cur = opts.getState();
    const openedGifts = cur.openedGifts.includes(gid) ? cur.openedGifts : [...cur.openedGifts, gid];
    opts.saveState({ ...cur, openedGifts });
    activeOrnId = null;
    activeGiftWish = gift.wish;
    if (cur.soundOn) musicBox.playSparkleChord();
    renderAll();
  });

  // Ornament picker
  container.querySelector("#tree-orn-picker")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-orn-type]") as HTMLElement | null;
    if (!btn) return;
    selectedOrnType = btn.dataset.ornType as OrnamentTypeId;
    container.querySelectorAll("[data-orn-type]").forEach((b) => {
      b.setAttribute("aria-pressed", (b as HTMLElement).dataset.ornType === selectedOrnType ? "true" : "false");
    });
  });

  noteInput.addEventListener("input", () => {
    noteDraft = noteInput.value;
  });

  // Light modes, toppers, themes
  container.querySelector("#tree-light-modes")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-light]") as HTMLElement | null;
    if (!btn) return;
    opts.saveState({ ...opts.getState(), lightMode: btn.dataset.light as LightMode });
    renderAll();
  });
  container.querySelector("#tree-toppers")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-topper]") as HTMLElement | null;
    if (!btn) return;
    opts.saveState({ ...opts.getState(), topper: btn.dataset.topper as TopperType });
    if (opts.getState().soundOn) musicBox.chime(880, 0.3);
    renderAll();
  });
  container.querySelector("#tree-themes")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-theme]") as HTMLElement | null;
    if (!btn) return;
    opts.saveState({ ...opts.getState(), theme: btn.dataset.theme as TreeTheme });
    renderAll();
  });

  // Music controls
  container.querySelector("#tree-music-row")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-song]") as HTMLElement | null;
    if (!btn) return;
    const key = btn.dataset.song as "jingle" | "wish" | "silent";
    if (playingSong === key) {
      musicBox.stop();
      playingSong = null;
    } else {
      playingSong = key;
      musicBox.playSong(key, () => {
        playingSong = null;
        renderControls();
      });
    }
    renderControls();
  });
  soundToggleBtn.addEventListener("click", () => {
    const cur = opts.getState();
    opts.saveState({ ...cur, soundOn: !cur.soundOn });
    renderControls();
  });

  // Quick actions
  container.querySelector("#tree-auto-btn")?.addEventListener("click", () => {
    const notes = [
      "Health & peace", "Warm home", "Deep laughter", "New adventures",
      "Good books", "Bright mornings", "Kind friends", "Sweet cocoa",
      "First snow", "Cozy socks", "Safe travels", "Quiet rest",
    ];
    const picked: TreeOrnament[] = [];
    const seen = new Set<string>();
    const candidates: Array<[number, number]> = [];
    for (let r = 6; r <= 29; r++) {
      for (let c = 4; c <= 27; c++) {
        if (isTreeFoliageCell(r, c, 36, 32) && (r + c) % 2 === 0) {
          candidates.push([r, c]);
        }
      }
    }
    // Shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (let i = 0; i < Math.min(18, candidates.length); i++) {
      const [r, c] = candidates[i];
      const key = `${r},${c}`;
      if (seen.has(key)) continue;
      seen.add(key);
      picked.push({
        id: `auto-${Date.now()}-${i}`,
        row: r,
        col: c,
        type: ORNAMENT_TYPES[i % ORNAMENT_TYPES.length].id,
        note: notes[i % notes.length],
      });
    }
    const cur = opts.getState();
    opts.saveState({ ...cur, ornaments: picked, lightMode: cur.lightMode === "off" ? "twinkle" : cur.lightMode });
    if (cur.soundOn) musicBox.playSparkleChord();
    renderAll();
  });

  container.querySelector("#tree-reset-btn")?.addEventListener("click", () => {
    opts.saveState({ ...opts.getState(), ornaments: [...DEFAULT_ORNAMENTS] });
    activeOrnId = null;
    renderAll();
  });

  container.querySelector("#tree-clear-btn")?.addEventListener("click", () => {
    opts.saveState({ ...opts.getState(), ornaments: [] });
    activeOrnId = null;
    renderAll();
  });

  container.querySelector("#tree-download-btn")?.addEventListener("click", () => {
    const ser = new XMLSerializer();
    const clone = svgEl.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", "640");
    clone.setAttribute("height", "780");
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n` + ser.serializeToString(clone)], {
      type: "image/svg+xml;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "srijan-christmas-tree-2027.svg";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  notesList.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-del-orn]") as HTMLElement | null;
    if (!btn) return;
    const id = btn.dataset.delOrn!;
    const cur = opts.getState();
    opts.saveState({ ...cur, ornaments: cur.ornaments.filter((o) => o.id !== id) });
    if (activeOrnId === id) activeOrnId = null;
    renderAll();
  });

  renderAll();

  const timer = window.setInterval(() => {
    if (!opts.isMotionOn() || document.hidden) return;
    phase = (phase + 1) % 60;
    renderSvg();
  }, 520);

  opts.onCleanup(() => {
    window.clearInterval(timer);
    opts.onTipHide();
  });
}
