import {
  CARD_PRESETS,
  ORNAMENT_TYPES,
  type ThemePalette,
} from "../data/christmasData";
import { trackEvent } from "../lib/analytics";
import { esc, layoutGlyphLines } from "../lib/bitmap";
import { isTreeFoliageCell, isTreeTrunkCell } from "../lib/christmas";
import { pixelateRgbaToTheme, sanitizeHeroName } from "../lib/pixelate";
import type { TreeState } from "./tree";

export type CardColorMode = "theme" | "festive" | "full";

export interface CardState {
  gridSize: number; // 16 | 24 | 32 | 64
  pixels: string[]; // gridSize * gridSize hex strings
  presetId: string | null;
  hasPhoto: boolean;
  colorMode: CardColorMode;
  dither: boolean;
  contrast: number;
  toName: string;
  fromName: string;
  message: string;
  includeTree: boolean;
}

const DEFAULT_PRESET_HEX_MAP = (p: ThemePalette): Record<string, string> => ({
  "0": p.ink,
  "1": p.paper,
  "2": p.sodium,
  "3": p.blue,
  "4": p.pink,
  "5": p.green,
  "6": p.lavender,
  "7": p.coral,
  "8": p.gold,
});

export function presetToPixels(presetId: string, p: ThemePalette, size = 16): string[] {
  const preset = CARD_PRESETS.find((pr) => pr.id === presetId) || CARD_PRESETS[0];
  const map = DEFAULT_PRESET_HEX_MAP(p);
  const out: string[] = [];
  for (let r = 0; r < size; r++) {
    const sr = Math.min(15, Math.floor((r / size) * 16));
    for (let c = 0; c < size; c++) {
      const sc = Math.min(15, Math.floor((c / size) * 16));
      const ch = preset.rows[sr]?.[sc] || "1";
      out.push((map[ch] || p.paper).toUpperCase());
    }
  }
  return out;
}

export function defaultCardState(p: ThemePalette): CardState {
  return {
    gridSize: 16,
    pixels: presetToPixels("tree", p, 16),
    presetId: "tree",
    hasPhoto: false,
    colorMode: "theme",
    dither: true,
    contrast: 1.15,
    toName: "",
    fromName: "Srijan",
    message: "Wishing you a Merry Christmas & a bright Happy New Year 2027!",
    includeTree: true,
  };
}

function getQuantizePalette(p: ThemePalette, mode: CardColorMode): string[] {
  if (mode === "festive") {
    // Active theme palette + natural warm portrait & winter tones so selfies look crisp and festive
    return Array.from(
      new Set([
        p.ink,
        p.paper,
        p.sodium,
        p.coral,
        p.green,
        p.gold,
        p.blue,
        p.pink,
        "#145334",
        "#F3D2B3",
        "#D99B72",
        "#8D5524",
        "#4B2E1E",
      ])
    );
  }
  // Strict theme palette
  return Array.from(
    new Set([p.ink, p.paper, p.sodium, p.coral, p.green, p.gold, p.blue, p.pink, p.lavender, p.mint])
  );
}

function drawMiniTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tree: TreeState
): void {
  const cellW = w / 32;
  const cellH = h / 38;
  const bgMap = { pine: "#070B09", frosted: "#091118", midnight: "#0C0714" };
  const snowMap = { pine: "#FFFFFF", frosted: "#E8F4FF", midnight: "#F3ACF0" };
  const folMap: Record<TreeState["theme"], [string, string, string]> = {
    pine: ["#145334", "#1E8E5A", "#2AB071"],
    frosted: ["#1E4E5F", "#2D7A8A", "#C7E9F1"],
    midnight: ["#183C3E", "#2370E8", "#22C98A"],
  };
  const pal = folMap[tree.theme] || folMap.pine;

  ctx.fillStyle = bgMap[tree.theme] || "#070B09";
  ctx.fillRect(x, y, w, h);

  // Snow floor
  ctx.fillStyle = snowMap[tree.theme] || "#FFFFFF";
  ctx.fillRect(x, y + 35 * cellH, w, 3 * cellH);

  // Foliage & trunk
  for (let r = 0; r < 36; r++) {
    for (let c = 0; c < 32; c++) {
      if (isTreeFoliageCell(r, c, 36, 32)) {
        const edge = !isTreeFoliageCell(r, c - 1, 36, 32) || !isTreeFoliageCell(r, c + 1, 36, 32);
        ctx.fillStyle = edge ? pal[2] : (r + c) % 4 === 0 ? pal[0] : pal[1];
        ctx.fillRect(x + c * cellW, y + r * cellH, cellW + 0.5, cellH + 0.5);
      } else if (isTreeTrunkCell(r, c)) {
        ctx.fillStyle = "#5C3A21";
        ctx.fillRect(x + c * cellW, y + r * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
  }

  // Topper
  ctx.fillStyle = tree.topper === "snowflake" ? "#D6EAFF" : "#F5B700";
  ctx.fillRect(x + 14 * cellW, y + 1 * cellH, 4 * cellW, 2 * cellH);
  ctx.fillRect(x + 15 * cellW, y + 0 * cellH, 2 * cellW, 3.5 * cellH);

  // Ornaments
  for (const o of tree.ornaments) {
    const meta = ORNAMENT_TYPES.find((t) => t.id === o.type) || ORNAMENT_TYPES[0];
    ctx.fillStyle = meta.color;
    ctx.fillRect(x + o.col * cellW, y + o.row * cellH, cellW * 1.15, cellH * 1.15);
  }
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = cur + " " + words[i];
    if (ctx.measureText(test).width <= maxW) {
      cur = test;
    } else {
      lines.push(cur);
      cur = words[i];
      if (lines.length === maxLines - 1) {
        const rest = [cur, ...words.slice(i + 1)].join(" ");
        let trimmed = rest;
        while (ctx.measureText(trimmed).width > maxW && trimmed.length > 3) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed === rest ? rest : trimmed.trimEnd() + "…");
        return lines;
      }
    }
  }
  lines.push(cur);
  return lines;
}

/**
 * Renders the full festive wish card directly to a Canvas (used for both live preview and 1080×1440 JPG export).
 */
export function renderWishCardCanvas(
  canvas: HTMLCanvasElement,
  st: CardState,
  p: ThemePalette,
  tree: TreeState,
  exportScale = 2
): void {
  const W = 540 * exportScale;
  const H = 720 * exportScale;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.save();
  ctx.scale(exportScale, exportScale);

  // Outer card background
  ctx.fillStyle = p.sodium;
  ctx.fillRect(0, 0, 540, 720);

  // Crisp top festive header bar
  ctx.fillStyle = p.ink;
  ctx.fillRect(0, 0, 540, 76);

  // Pixel fairy lights strip along bottom of header bar
  const bulbCols = [p.coral, p.gold, p.mint, p.blue, p.pink];
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = bulbCols[i % bulbCols.length];
    ctx.fillRect(10 + i * 30, 68, 12, 8);
  }

  // Bitmap wordmark in header (chunky bold matching hero)
  const heroWord = sanitizeHeroName(st.toName || "SRIJAN", "SRIJAN").slice(0, 10);
  const wordLayout = layoutGlyphLines([heroWord], 1, true);
  const wordCell = Math.min(3.2, 230 / Math.max(1, wordLayout.cols * 1.15));
  ctx.fillStyle = p.sodium;
  for (const c of wordLayout.cells) {
    ctx.fillRect(24 + c.x * wordCell * 1.15, 18 + c.y * wordCell, wordCell * 1.15 + 0.35, wordCell + 0.35);
  }

  // Right header tag
  ctx.fillStyle = p.paper;
  ctx.font = '600 13px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = "right";
  ctx.fillText("XMAS 2026 · NY 2027", 516, 40);

  // Greeting banner line
  ctx.textAlign = "left";
  ctx.fillStyle = p.ink;
  ctx.font = '700 12px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText("MERRY CHRISTMAS & HAPPY NEW YEAR 2027", 28, 108);

  // Pixel art image frame (centered square)
  const artSize = 356;
  const artX = (540 - artSize) / 2;
  const artY = 124;

  // Hard Swiss offset shadow
  ctx.fillStyle = p.ink;
  ctx.fillRect(artX + 6, artY + 6, artSize, artSize);
  ctx.fillStyle = p.paper;
  ctx.fillRect(artX, artY, artSize, artSize);

  const n = st.gridSize;
  const off = document.createElement("canvas");
  off.width = n;
  off.height = n;
  const offCtx = off.getContext("2d");
  if (offCtx) {
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        offCtx.fillStyle = st.pixels[r * n + c] || p.paper;
        offCtx.fillRect(c, r, 1, 1);
      }
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(off, artX + 8, artY + 8, artSize - 16, artSize - 16);
    ctx.restore();
  }
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(artX, artY, artSize, artSize);

  // Recipient / Wish / Sender area
  const hasTree = st.includeTree;
  const textMaxW = hasTree ? 344 : 484;
  const tx = 28;

  const toText = st.toName.trim() ? `Dear ${st.toName.trim()},` : "Dear Friend,";
  ctx.fillStyle = p.ink;
  ctx.font = '700 32px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(toText.slice(0, 20), tx, 534);

  const msg = st.message.trim() || "Wishing you a Merry Christmas & a bright Happy New Year 2027!";
  ctx.font = '500 18px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  const lines = wrapLines(ctx, msg, textMaxW, 3);
  lines.forEach((ln, idx) => {
    ctx.fillText(ln, tx, 568 + idx * 24);
  });

  // Sender line
  const fromText = st.fromName.trim() ? `— From ${st.fromName.trim()}` : "— From Srijan";
  ctx.font = '700 16px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(fromText.slice(0, 26), tx, 650);

  // Mini decorated Christmas tree stamp on the right
  if (hasTree) {
    const tw = 114;
    const th = 136;
    const treeX = 512 - tw;
    const treeY = 510;
    ctx.fillStyle = p.ink;
    ctx.fillRect(treeX + 4, treeY + 4, tw, th);
    drawMiniTree(ctx, treeX, treeY, tw, th, tree);
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(treeX, treeY, tw, th);
  }

  // Bottom festive color block strip
  const stripCols = [p.coral, p.green, p.gold, p.blue, p.pink, p.mint];
  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = stripCols[i % stripCols.length];
    ctx.fillRect(i * 30, 680, 30, 40);
  }
  ctx.fillStyle = "rgba(10,10,10,0.72)";
  ctx.fillRect(0, 690, 540, 22);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '600 11px "Inter Tight", "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("MERRY CHRISTMAS & HAPPY NEW YEAR  ·  2026 – 2027", 270, 705);

  ctx.restore();
}

export function mountCardSection(
  container: HTMLElement,
  opts: {
    getState: () => CardState;
    saveState: (next: CardState) => void;
    getPalette: () => ThemePalette;
    getTree: () => TreeState;
    onRecipientChange: (name: string) => void;
    buildShareUrl: () => string;
    onCleanup: (fn: () => void) => void;
  }
): void {
  const initSt = opts.getState();
  let uploadedImage: HTMLImageElement | null = null;
  let history: string[][] = [];
  let tool: "none" | "pen" | "erase" = "none";
  let mirror = false;
  let painting = false;
  let currentColor = opts.getPalette().coral.toUpperCase();

  container.innerHTML = `
    <div class="card-maker-shell">
      <div class="grid card-layout" style="padding-inline:0;">
        <!-- LEFT: Photo-to-Pixel converter + Editor -->
        <div class="card-editor-col">
          <div class="upload-dropzone" id="photo-dropzone">
            <label for="photo-upload-input" class="visually-hidden">Upload a photo to turn into pixel art</label>
            <input type="file" id="photo-upload-input" accept="image/*" class="visually-hidden" aria-label="Upload a photo to turn into pixel art">
            <div class="upload-drop-inner">
              <div>
                <p class="t-small" style="font-weight:700;">Turn a photo into pixel art</p>
                <p class="t-micro" style="margin-top:4px;opacity:0.85;">Drop in a selfie, pet, or holiday photo. Everything stays on your device.</p>
              </div>
              <button type="button" class="btn-primary btn-sm t-small" id="photo-upload-btn"><span>Upload Photo</span></button>
            </div>
          </div>

          <div class="converter-controls">
            <div class="conv-row">
              <span class="t-micro">Grid</span>
              <div class="seg-group" id="card-grid-group">
                ${[16, 24, 32, 64]
                  .map(
                    (s) =>
                      `<button type="button" class="chip-toggle t-micro" data-grid="${s}" aria-pressed="${initSt.gridSize === s ? "true" : "false"}">${s}×${s}</button>`
                  )
                  .join("")}
              </div>
            </div>
            <div class="conv-row">
              <span class="t-micro">Style</span>
              <div class="seg-group" id="card-mode-group">
                <button type="button" class="chip-toggle t-micro" data-cmode="theme" aria-pressed="${initSt.colorMode === "theme" ? "true" : "false"}">Theme</button>
                <button type="button" class="chip-toggle t-micro" data-cmode="festive" aria-pressed="${initSt.colorMode === "festive" ? "true" : "false"}">Festive</button>
                <button type="button" class="chip-toggle t-micro" data-cmode="full" aria-pressed="${initSt.colorMode === "full" ? "true" : "false"}">Full</button>
              </div>
            </div>
            <button type="button" class="chip-toggle t-micro" id="card-dither-btn" aria-pressed="${initSt.dither ? "true" : "false"}">Dither: ${initSt.dither ? "on" : "off"}</button>
            <label class="contrast-ctl t-micro">
              <span>Contrast</span>
              <input type="range" id="card-contrast-range" min="0.8" max="1.6" step="0.05" value="${initSt.contrast}">
            </label>
          </div>

          <div class="badge-tools" id="card-presets" style="margin-top:12px;">
            <span class="t-micro" style="align-self:center;margin-right:4px;">Samples:</span>
            ${CARD_PRESETS.map(
              (pr) => `<button type="button" class="chip-toggle t-micro" data-preset="${esc(pr.id)}">${esc(pr.label)}</button>`
            ).join("")}
          </div>

          <canvas class="badge-editor-canvas" id="card-editor-canvas" tabindex="0" role="img" aria-label="Pixel art editor canvas. Select Pen or Erase to draw."></canvas>

          <div class="palette-group" role="radiogroup" aria-label="Paint colors" id="card-swatches"></div>
          <div class="badge-tools" id="card-tools">
            <button type="button" class="chip-toggle t-micro" data-tool="none" aria-pressed="true">None</button>
            <button type="button" class="chip-toggle t-micro" data-tool="pen" aria-pressed="false">Pen</button>
            <button type="button" class="chip-toggle t-micro" data-tool="erase" aria-pressed="false">Erase</button>
            <button type="button" class="chip-toggle t-micro" data-tool="mirror" aria-pressed="false">Mirror</button>
            <button type="button" class="chip-toggle t-micro" id="card-undo">Undo</button>
            <button type="button" class="chip-toggle t-micro" id="card-clear">Clear</button>
          </div>
          <p class="t-micro" id="photo-status" style="margin-top:8px;opacity:0.85;"></p>
        </div>

        <!-- RIGHT: Live JPG Wish Card + From/To -->
        <div class="card-preview-col">
          <div class="card-fields-grid">
            <div class="field-group">
              <label class="t-micro" for="card-to-input">To</label>
              <input class="text-input" type="text" id="card-to-input" maxlength="20" value="${esc(initSt.toName)}" placeholder="e.g. Maya">
            </div>
            <div class="field-group">
              <label class="t-micro" for="card-from-input">From</label>
              <input class="text-input" type="text" id="card-from-input" maxlength="20" value="${esc(initSt.fromName)}" placeholder="Your name">
            </div>
          </div>
          <div class="field-group" style="margin-top:12px;">
            <label class="t-micro" for="card-msg-input">Message</label>
            <input class="text-input" type="text" id="card-msg-input" maxlength="80" value="${esc(initSt.message)}" placeholder="Merry Christmas & Happy New Year 2027!">
          </div>
          <div style="margin-top:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <button type="button" class="chip-toggle t-micro" id="card-include-tree-btn" aria-pressed="${initSt.includeTree ? "true" : "false"}">Include my tree: ${initSt.includeTree ? "on" : "off"}</button>
            <span class="t-micro" style="opacity:0.8;">Exports at 1080 × 1440 JPG.</span>
          </div>

          <div class="card-jpg-frame">
            <canvas class="card-jpg-preview" id="card-jpg-preview" aria-label="Live wish card JPG preview"></canvas>
          </div>
        </div>
      </div>

      <!-- SHARE BAR BELOW CARD -->
      <div class="share-panel" id="share-panel">
        <div class="share-panel-copy">
          <p class="t-micro eyebrow-label">Share your card</p>
          <h3 class="t-h2" style="margin-top:6px;">Send the card and link.</h3>
          <p class="t-small" style="margin-top:8px;opacity:0.88;">
            Share your JPG card with a short link showing who sent it, so anyone can make and send their own.
          </p>
        </div>
        <div class="share-actions-row">
          <button type="button" class="btn-primary t-small" id="share-jpg-link-btn"><span>Share JPG + Link</span></button>
          <button type="button" class="chip-toggle t-small" id="download-jpg-btn">Download JPG</button>
          <button type="button" class="chip-toggle t-small" id="copy-share-link-btn">Copy Share Link</button>
        </div>
        <p class="t-micro inline-toast" id="share-toast" aria-live="polite"></p>
      </div>
    </div>
  `;

  const editorCanvas = container.querySelector("#card-editor-canvas") as HTMLCanvasElement;
  const previewCanvas = container.querySelector("#card-jpg-preview") as HTMLCanvasElement;
  const fileInput = container.querySelector("#photo-upload-input") as HTMLInputElement;
  const dropzone = container.querySelector("#photo-dropzone") as HTMLElement;
  const swatchesWrap = container.querySelector("#card-swatches") as HTMLElement;
  const toInput = container.querySelector("#card-to-input") as HTMLInputElement;
  const fromInput = container.querySelector("#card-from-input") as HTMLInputElement;
  const msgInput = container.querySelector("#card-msg-input") as HTMLInputElement;
  const photoStatus = container.querySelector("#photo-status") as HTMLElement;
  const shareToast = container.querySelector("#share-toast") as HTMLElement;

  const renderSwatches = () => {
    const p = opts.getPalette();
    const list = [
      { name: "ink", hex: p.ink },
      { name: "paper", hex: p.paper },
      { name: "theme", hex: p.sodium },
      { name: "red", hex: p.coral },
      { name: "green", hex: p.green },
      { name: "gold", hex: p.gold },
      { name: "blue", hex: p.blue },
      { name: "pink", hex: p.pink },
      { name: "lavender", hex: p.lavender },
      { name: "mint", hex: p.mint },
    ];
    swatchesWrap.innerHTML = list
      .map(
        (sw) =>
          `<button type="button" class="palette-swatch" role="radio" aria-checked="${sw.hex.toUpperCase() === currentColor.toUpperCase() ? "true" : "false"}" aria-label="${esc(sw.name)}" data-hex="${sw.hex.toUpperCase()}" style="background-color:${sw.hex};"></button>`
      )
      .join("");
  };

  let previewRaf = 0;
  let editorCssSize = 420;

  const drawEditor = () => {
    const st = opts.getState();
    const n = st.gridSize;
    const rect = editorCanvas.getBoundingClientRect();
    const cssSize = Math.max(240, Math.min(rect.width || 420, 520));
    editorCssSize = cssSize;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    editorCanvas.width = Math.round(cssSize * dpr);
    editorCanvas.height = Math.round(cssSize * dpr);
    const ctx = editorCanvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const p = opts.getPalette();
    const cell = cssSize / n;

    // Fast seamless offscreen blit so 64×64 renders crisply with zero seam artifacts
    const off = document.createElement("canvas");
    off.width = n;
    off.height = n;
    const offCtx = off.getContext("2d");
    if (offCtx) {
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          offCtx.fillStyle = st.pixels[r * n + c] || p.paper;
          offCtx.fillRect(c, r, 1, 1);
        }
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, cssSize, cssSize);
    }

    // Crisp hairline grid only at larger cell sizes (16/24/32); ultra-clean borderless view at 64×64
    if (cell >= 9) {
      ctx.strokeStyle = "rgba(10, 10, 10, 0.25)";
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let i = 1; i < n; i++) {
        const pos = Math.round(i * cell) + 0.5;
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, cssSize);
        ctx.moveTo(0, pos);
        ctx.lineTo(cssSize, pos);
      }
      ctx.stroke();
    }
  };

  const drawPreview = () => {
    renderWishCardCanvas(previewCanvas, opts.getState(), opts.getPalette(), opts.getTree(), 1);
  };

  const schedulePreview = () => {
    if (previewRaf) return;
    previewRaf = window.requestAnimationFrame(() => {
      previewRaf = 0;
      drawPreview();
    });
  };

  const reQuantizeUploadedImage = () => {
    if (!uploadedImage) return;
    const st = opts.getState();
    const size = st.gridSize;
    const off = document.createElement("canvas");
    off.width = size;
    off.height = size;
    const ctx = off.getContext("2d");
    if (!ctx) return;

    // Center square cover crop
    const iw = uploadedImage.naturalWidth || uploadedImage.width;
    const ih = uploadedImage.naturalHeight || uploadedImage.height;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(uploadedImage, sx, sy, side, side, 0, 0, size, size);

    const imgData = ctx.getImageData(0, 0, size, size).data;
    const pal = getQuantizePalette(opts.getPalette(), st.colorMode);
    const pixels = pixelateRgbaToTheme(imgData, size, size, pal, {
      dither: st.dither,
      contrast: st.contrast,
      trueColor: st.colorMode === "full",
    });

    opts.saveState({ ...st, pixels, presetId: null, hasPhoto: true });
    photoStatus.textContent = `Converted to ${size}×${size} ${st.colorMode === "full" ? "full-color" : st.colorMode + " palette"} pixel art.`;
    drawEditor();
    drawPreview();
  };

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      photoStatus.textContent = "Please choose an image file (JPG, PNG, WebP).";
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      uploadedImage = img;
      URL.revokeObjectURL(url);
      const st = opts.getState();
      // Default to 32x32 on first upload so portraits look crisp immediately (and 64x64 is 1 click away)
      const nextSize = st.hasPhoto ? st.gridSize : 32;
      opts.saveState({ ...st, gridSize: nextSize, hasPhoto: true, presetId: null });
      trackEvent("photo_upload", { grid_size: nextSize });
      container.querySelectorAll("[data-grid]").forEach((b) => {
        b.setAttribute("aria-pressed", Number((b as HTMLElement).dataset.grid) === nextSize ? "true" : "false");
      });
      reQuantizeUploadedImage();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      photoStatus.textContent = "Could not load that image. Try another file.";
    };
    img.src = url;
  };

  // Upload button & drag-and-drop
  container.querySelector("#photo-upload-btn")?.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const f = fileInput.files?.[0];
    if (f) loadImageFile(f);
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("is-dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-dragover");
    const f = e.dataTransfer?.files?.[0];
    if (f) loadImageFile(f);
  });

  // Grid size toggle
  container.querySelector("#card-grid-group")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-grid]") as HTMLElement | null;
    if (!btn) return;
    const nextSize = Number(btn.dataset.grid);
    const st = opts.getState();
    container.querySelectorAll("[data-grid]").forEach((b) => {
      b.setAttribute("aria-pressed", Number((b as HTMLElement).dataset.grid) === nextSize ? "true" : "false");
    });
    if (uploadedImage) {
      opts.saveState({ ...st, gridSize: nextSize });
      reQuantizeUploadedImage();
    } else if (st.presetId) {
      opts.saveState({
        ...st,
        gridSize: nextSize,
        pixels: presetToPixels(st.presetId, opts.getPalette(), nextSize),
      });
      drawEditor();
      drawPreview();
    } else {
      // Nearest-neighbor resample existing drawn pixels
      const resampled: string[] = [];
      for (let r = 0; r < nextSize; r++) {
        const sr = Math.min(st.gridSize - 1, Math.floor((r / nextSize) * st.gridSize));
        for (let c = 0; c < nextSize; c++) {
          const sc = Math.min(st.gridSize - 1, Math.floor((c / nextSize) * st.gridSize));
          resampled.push(st.pixels[sr * st.gridSize + sc] || opts.getPalette().paper);
        }
      }
      opts.saveState({ ...st, gridSize: nextSize, pixels: resampled });
      drawEditor();
      drawPreview();
    }
  });

  // Color mode toggle
  container.querySelector("#card-mode-group")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-cmode]") as HTMLElement | null;
    if (!btn) return;
    const mode = btn.dataset.cmode as CardColorMode;
    opts.saveState({ ...opts.getState(), colorMode: mode });
    container.querySelectorAll("[data-cmode]").forEach((b) => {
      b.setAttribute("aria-pressed", (b as HTMLElement).dataset.cmode === mode ? "true" : "false");
    });
    if (uploadedImage) reQuantizeUploadedImage();
  });

  // Dither & Contrast
  const ditherBtn = container.querySelector("#card-dither-btn") as HTMLButtonElement;
  ditherBtn.addEventListener("click", () => {
    const st = opts.getState();
    const next = !st.dither;
    opts.saveState({ ...st, dither: next });
    ditherBtn.textContent = `Dither: ${next ? "on" : "off"}`;
    ditherBtn.setAttribute("aria-pressed", next ? "true" : "false");
    if (uploadedImage) reQuantizeUploadedImage();
  });

  const contrastRange = container.querySelector("#card-contrast-range") as HTMLInputElement;
  contrastRange.addEventListener("input", () => {
    const st = opts.getState();
    opts.saveState({ ...st, contrast: Number(contrastRange.value) });
    if (uploadedImage) reQuantizeUploadedImage();
  });

  // Sample presets
  container.querySelector("#card-presets")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-preset]") as HTMLElement | null;
    if (!btn) return;
    const pid = btn.dataset.preset!;
    const st = opts.getState();
    uploadedImage = null;
    history.push([...st.pixels]);
    if (history.length > 12) history.shift();
    opts.saveState({
      ...st,
      presetId: pid,
      hasPhoto: false,
      pixels: presetToPixels(pid, opts.getPalette(), st.gridSize),
    });
    photoStatus.textContent = `Loaded "${pid}" pixel sample.`;
    drawEditor();
    drawPreview();
  });

  // O(1) incremental canvas painting so even 64×64 drags stay silky-smooth at 60fps
  const paintSingleCell = (r: number, c: number, col: string, n: number) => {
    const ctx = editorCanvas.getContext("2d");
    if (!ctx) return;
    const cell = editorCssSize / n;
    ctx.fillStyle = col;
    ctx.fillRect(c * cell, r * cell, Math.ceil(cell), Math.ceil(cell));
    if (cell >= 9) {
      ctx.strokeStyle = "rgba(10, 10, 10, 0.25)";
      ctx.lineWidth = 0.75;
      ctx.strokeRect(c * cell + 0.25, r * cell + 0.25, Math.max(1, cell - 0.5), Math.max(1, cell - 0.5));
    }
  };

  const paintAt = (e: PointerEvent) => {
    const st = opts.getState();
    const n = st.gridSize;
    const rect = editorCanvas.getBoundingClientRect();
    const c = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * n)));
    const r = Math.min(n - 1, Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * n)));
    const col = tool === "erase" ? opts.getPalette().paper.toUpperCase() : currentColor;
    const next = [...st.pixels];
    next[r * n + c] = col;
    paintSingleCell(r, c, col, n);
    if (mirror) {
      const mc = n - 1 - c;
      next[r * n + mc] = col;
      paintSingleCell(r, mc, col, n);
    }
    opts.saveState({ ...st, pixels: next, presetId: null });
    schedulePreview();
  };

  const syncToolUi = () => {
    editorCanvas.classList.toggle("is-drawing", tool !== "none");
    container.querySelectorAll("[data-tool]").forEach((b) => {
      const dt = (b as HTMLElement).dataset.tool;
      if (dt !== "mirror") b.setAttribute("aria-pressed", dt === tool ? "true" : "false");
    });
  };

  editorCanvas.addEventListener("pointerdown", (e) => {
    if (tool === "none") return;
    e.preventDefault();
    history.push([...opts.getState().pixels]);
    if (history.length > 12) history.shift();
    painting = true;
    paintAt(e);
  });
  editorCanvas.addEventListener("pointermove", (e) => {
    if (painting && tool !== "none") paintAt(e);
  });
  const stopPaint = () => { painting = false; };
  editorCanvas.addEventListener("pointerup", stopPaint);
  editorCanvas.addEventListener("pointercancel", stopPaint);
  editorCanvas.addEventListener("pointerleave", stopPaint);

  swatchesWrap.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-hex]") as HTMLElement | null;
    if (!btn) return;
    currentColor = btn.dataset.hex!;
    tool = "pen";
    syncToolUi();
    renderSwatches();
  });

  container.querySelector("#card-tools")?.addEventListener("click", (e) => {
    const btn = (e.target as Element).closest?.("[data-tool]") as HTMLElement | null;
    if (!btn) return;
    const t = btn.dataset.tool!;
    if (t === "mirror") {
      mirror = !mirror;
      btn.setAttribute("aria-pressed", mirror ? "true" : "false");
      return;
    }
    tool = t as "none" | "pen" | "erase";
    painting = false;
    syncToolUi();
  });

  container.querySelector("#card-undo")?.addEventListener("click", () => {
    const prev = history.pop();
    if (!prev) return;
    const st = opts.getState();
    const nextSize = Math.round(Math.sqrt(prev.length));
    opts.saveState({ ...st, pixels: prev, gridSize: nextSize || st.gridSize });
    drawEditor();
    drawPreview();
  });

  container.querySelector("#card-clear")?.addEventListener("click", () => {
    const st = opts.getState();
    history.push([...st.pixels]);
    uploadedImage = null;
    opts.saveState({
      ...st,
      presetId: null,
      hasPhoto: false,
      pixels: new Array(st.gridSize * st.gridSize).fill(opts.getPalette().paper.toUpperCase()),
    });
    drawEditor();
    drawPreview();
  });

  // Text inputs sync live card + hero name!
  toInput.addEventListener("input", () => {
    const st = opts.getState();
    opts.saveState({ ...st, toName: toInput.value });
    opts.onRecipientChange(toInput.value);
    drawPreview();
  });
  fromInput.addEventListener("input", () => {
    opts.saveState({ ...opts.getState(), fromName: fromInput.value });
    drawPreview();
  });
  msgInput.addEventListener("input", () => {
    opts.saveState({ ...opts.getState(), message: msgInput.value });
    drawPreview();
  });

  const treeBtn = container.querySelector("#card-include-tree-btn") as HTMLButtonElement;
  treeBtn.addEventListener("click", () => {
    const st = opts.getState();
    const next = !st.includeTree;
    opts.saveState({ ...st, includeTree: next });
    treeBtn.textContent = `Include my tree: ${next ? "on" : "off"}`;
    treeBtn.setAttribute("aria-pressed", next ? "true" : "false");
    drawPreview();
  });

  // High-res JPG generation helper
  const generateJpgBlob = (): Promise<{ blob: Blob; filename: string }> =>
    new Promise((resolve, reject) => {
      const exportCanvas = document.createElement("canvas");
      const st = opts.getState();
      renderWishCardCanvas(exportCanvas, st, opts.getPalette(), opts.getTree(), 2);
      const slug = sanitizeHeroName(st.toName || "SRIJAN", "SRIJAN").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const filename = `christmas-2027-card-${slug}.jpg`;
      exportCanvas.toBlob(
        (blob) => {
          if (blob) resolve({ blob, filename });
          else reject(new Error("Could not export JPEG"));
        },
        "image/jpeg",
        0.92
      );
    });

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  // Download JPG button
  container.querySelector("#download-jpg-btn")?.addEventListener("click", async () => {
    try {
      const { blob, filename } = await generateJpgBlob();
      triggerDownload(blob, filename);
      const st = opts.getState();
      trackEvent("download_jpg", {
        has_photo: st.hasPhoto,
        include_tree: st.includeTree,
        grid_size: st.gridSize,
        palette: opts.getPalette().key,
      });
      shareToast.textContent = `Saved ${filename}.`;
    } catch {
      shareToast.textContent = "Could not generate JPG. Try again.";
    }
  });

  // Copy link button
  container.querySelector("#copy-share-link-btn")?.addEventListener("click", async () => {
    const url = opts.buildShareUrl();
    try {
      window.history.replaceState(null, "", url);
    } catch {
      // ignore history errors
    }
    try {
      await navigator.clipboard.writeText(url);
      const st = opts.getState();
      trackEvent("copy_share_link", {
        has_photo: st.hasPhoto,
        include_tree: st.includeTree,
      });
      shareToast.textContent = "Link copied.";
    } catch {
      shareToast.textContent = `Share link: ${url}`;
    }
  });

  // Share JPG + Link button (Web Share API with file fallback!)
  container.querySelector("#share-jpg-link-btn")?.addEventListener("click", async () => {
    const st = opts.getState();
    const url = opts.buildShareUrl();
    try {
      window.history.replaceState(null, "", url);
    } catch {
      // ignore history errors
    }
    const to = st.toName.trim() || "Friend";
    const from = st.fromName.trim() || "Srijan";
    const text = `Merry Christmas & Happy New Year 2027, ${to}! From ${from}. Make your own card: ${url}`;
    try {
      const { blob, filename } = await generateJpgBlob();
      const file = new File([blob], filename, { type: "image/jpeg" });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Christmas Wish for ${to}`,
          text,
          files: [file],
        });
        trackEvent("share_jpg_link", {
          method: "native_share",
          has_photo: st.hasPhoto,
          include_tree: st.includeTree,
        });
        shareToast.textContent = "Card and link shared.";
        return;
      }
      // Desktop fallback: download JPG + copy link!
      triggerDownload(blob, filename);
      trackEvent("share_jpg_link", {
        method: "desktop_fallback",
        has_photo: st.hasPhoto,
        include_tree: st.includeTree,
      });
      try {
        await navigator.clipboard.writeText(url);
        shareToast.textContent = `Saved ${filename} and copied the link. Attach the image when sending.`;
      } catch {
        shareToast.textContent = `Saved ${filename}. Share this link: ${url}`;
      }
    } catch (err) {
      if ((err as Error)?.name === "AbortError") return;
      shareToast.textContent = "Could not open share sheet. Use Download JPG & Copy Share Link.";
    }
  });

  // Re-quantize photo OR re-tint preset automatically when global theme palette changes!
  const onPaletteChange = () => {
    renderSwatches();
    const st = opts.getState();
    if (uploadedImage && st.colorMode !== "full") {
      reQuantizeUploadedImage();
    } else if (st.presetId) {
      opts.saveState({
        ...st,
        pixels: presetToPixels(st.presetId, opts.getPalette(), st.gridSize),
      });
      drawEditor();
      drawPreview();
    } else {
      drawEditor();
      drawPreview();
    }
  };
  const onTreeChange = () => drawPreview();

  window.addEventListener("noel:palettechange", onPaletteChange);
  window.addEventListener("noel:treechange", onTreeChange);

  const ro = new ResizeObserver(drawEditor);
  ro.observe(editorCanvas);

  opts.onCleanup(() => {
    if (previewRaf) window.cancelAnimationFrame(previewRaf);
    ro.disconnect();
    window.removeEventListener("noel:palettechange", onPaletteChange);
    window.removeEventListener("noel:treechange", onTreeChange);
  });

  renderSwatches();
  drawEditor();
  drawPreview();
}
