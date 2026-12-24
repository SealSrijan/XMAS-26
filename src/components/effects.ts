import { buildPortraitRows, type CastMember } from "../data/christmasData";
import { easeAssemble, easeMorph, hashStr, layoutGlyphLines, makeRng } from "../lib/bitmap";
import { sanitizeHeroName, splitHeroNameForMobile } from "../lib/pixelate";

export const createMotionLoop = () => {
  const subs = new Set<(now: number) => void>();
  let rafId = 0;

  const tick = (now: number) => {
    rafId = 0;
    if (document.visibilityState === "hidden" || subs.size === 0) return;
    for (const fn of Array.from(subs)) {
      try {
        fn(now);
      } catch {
        subs.delete(fn);
      }
    }
    if (subs.size > 0 && document.visibilityState !== "hidden") {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const ensure = () => {
    if (!rafId && subs.size > 0 && document.visibilityState !== "hidden") {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      ensure();
    }
  });

  return {
    add(fn: (now: number) => void) {
      subs.add(fn);
      ensure();
    },
    remove(fn: (now: number) => void) {
      subs.delete(fn);
      if (subs.size === 0 && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },
  };
};

export function initHeroParticleCanvas(
  canvas: HTMLCanvasElement,
  captionEl: HTMLElement,
  opts: {
    getDisplayName: () => string;
    getBg: () => string;
    getInk: () => string;
    getSparkles: () => string[];
    isMotionOn: () => boolean;
    motion: ReturnType<typeof createMotionLoop>;
    onCleanup: (fn: () => void) => void;
  }
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const getCycle = () => {
    const heroName = sanitizeHeroName(opts.getDisplayName(), "SRIJAN");
    return [
      {
        desktop: heroName,
        mobile: splitHeroNameForMobile(heroName),
        caption: `For ${heroName} · click to morph`,
      },
      {
        desktop: "25/12",
        mobile: ["25/12"],
        caption: "Merry Christmas 2026",
      },
      {
        desktop: "2027",
        mobile: ["2027"],
        caption: "Happy New Year 2027",
      },
      {
        desktop: "JOY!",
        mobile: ["JOY!"],
        caption: "Warmth, peace & light",
      },
    ];
  };

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let isMobile = window.innerWidth < 768;
  let cycleIdx = 0;
  let particles: Array<{
    sx: number; sy: number; tx: number; ty: number; x: number; y: number;
    vx: number; vy: number; delay: number; color: string; sparkle: boolean;
  }> = [];
  let morphStart = 0;
  let morphDuration = 950;
  let isAssembling = true;
  let holdTimer = 0;
  let inView = true;
  let running = false;
  let pointerX = -9999;
  let pointerY = -9999;

  const getTarget = (idx: number) => {
    const cycle = getCycle();
    const item = cycle[idx % cycle.length];
    const lines = isMobile ? item.mobile : [item.desktop];
    // Bold chunky 7x9 GLYPHS_BOLD (complete A–Z) restores the iconic poster punch
    const layout = layoutGlyphLines(lines, 2, true);
    const totalCols = Math.max(layout.cols, isMobile ? 24 : 36);
    const totalRows = Math.max(layout.rows, 9);
    const offsetX = (totalCols - layout.cols) / 2;
    const offsetY = (totalRows - layout.rows) / 2;
    const cells = layout.cells.map((c) => ({ x: c.x + offsetX, y: c.y + offsetY }));
    return {
      totalCols,
      totalRows,
      cells,
      caption: item.caption,
    };
  };

  const sizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    isMobile = window.innerWidth < 768;
    cssW = rect.width;
    cssH = rect.height;
    if (cssW <= 0 || cssH <= 0) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const buildParticles = (idx: number, assemble: boolean) => {
    const t = getTarget(idx);
    const rng = makeRng(hashStr("hero-srijan-" + idx + "-" + Date.now()));
    const sparkles = opts.getSparkles();
    const ink = opts.getInk();
    const next: typeof particles = [];

    if (assemble || particles.length === 0) {
      for (const tc of t.cells) {
        next.push({
          sx: assemble ? rng() * t.totalCols : tc.x,
          sy: assemble ? rng() * t.totalRows : tc.y,
          tx: tc.x, ty: tc.y, x: tc.x, y: tc.y,
          vx: 0, vy: 0,
          delay: assemble ? rng() * 280 : 0,
          color: ink,
          sparkle: rng() < 0.25,
        });
      }
      isAssembling = assemble;
      morphDuration = 980;
    } else {
      const count = Math.max(particles.length, t.cells.length);
      for (let i = 0; i < count; i++) {
        const src = particles[i % particles.length];
        const dst = t.cells[i % t.cells.length];
        const sparkle = rng() < 0.28;
        next.push({
          sx: src.x, sy: src.y, tx: dst.x, ty: dst.y, x: src.x, y: src.y,
          vx: 0, vy: 0,
          delay: (dst.x / t.totalCols) * 240,
          color: sparkle ? sparkles[Math.floor(rng() * sparkles.length)] : ink,
          sparkle,
        });
      }
      isAssembling = false;
      morphDuration = 760;
    }
    particles = next;
    morphStart = performance.now();
    captionEl.textContent = t.caption;
  };

  const computeCellFit = (t: ReturnType<typeof getTarget>) => {
    // Guarantees the entire name fits inside 100% width AND height of the canvas on mobile & desktop
    const cellW = cssW / t.totalCols;
    const cellH = Math.min(cellW * (isMobile ? 1.15 : 0.9), cssH / t.totalRows);
    const drawW = Math.min(cellW, cellH * 1.12);
    const xOff = Math.max(0, (cssW - t.totalCols * drawW) / 2);
    const yOff = Math.max(0, (cssH - t.totalRows * cellH) / 2);
    return { drawW, cellH, xOff, yOff };
  };

  const drawStatic = () => {
    sizeCanvas();
    if (cssW <= 0) return;
    const t = getTarget(cycleIdx);
    const { drawW, cellH, xOff, yOff } = computeCellFit(t);
    ctx.fillStyle = opts.getBg();
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.fillStyle = opts.getInk();
    for (const c of t.cells) {
      ctx.fillRect(xOff + c.x * drawW, yOff + c.y * cellH, drawW + 0.4, cellH + 0.4);
    }
    captionEl.textContent = t.caption;
  };

  const step = (now: number) => {
    if (!opts.isMotionOn()) {
      running = false;
      opts.motion.remove(step);
      drawStatic();
      return;
    }
    if (cssW <= 0) sizeCanvas();
    if (cssW <= 0) return;

    const t = getTarget(cycleIdx);
    const { drawW, cellH, xOff, yOff } = computeCellFit(t);
    const elapsed = now - morphStart;
    const easeFn = isAssembling ? easeAssemble : easeMorph;
    const repelRadius = drawW * 3.2;
    const ink = opts.getInk();

    ctx.fillStyle = opts.getBg();
    ctx.fillRect(0, 0, cssW, cssH);

    for (const p of particles) {
      const localT = Math.min(1, Math.max(0, (elapsed - p.delay) / morphDuration));
      const e = easeFn(localT);
      const baseX = p.sx + (p.tx - p.sx) * e;
      const baseY = p.sy + (p.ty - p.sy) * e;

      let targetDx = 0;
      let targetDy = 0;
      if (pointerX > -5000) {
        const px = xOff + (baseX + 0.5) * drawW;
        const py = yOff + (baseY + 0.5) * cellH;
        const dx = px - pointerX;
        const dy = py - pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < repelRadius) {
          const push = (1 - dist / repelRadius) * 1.5;
          targetDx = (dx / dist) * push;
          targetDy = (dy / dist) * push;
        }
      }
      if (localT >= 1 && pointerX < -5000) {
        p.vx = 0;
        p.vy = 0;
        p.x = p.tx;
        p.y = p.ty;
      } else {
        p.vx = (p.vx + (targetDx - (p.x - baseX)) * 0.14) * 0.78;
        p.vy = (p.vy + (targetDy - (p.y - baseY)) * 0.14) * 0.78;
        p.x = baseX + (p.x - baseX) + p.vx;
        p.y = baseY + (p.y - baseY) + p.vy;
      }

      ctx.fillStyle = p.sparkle && elapsed < 520 ? p.color : ink;
      ctx.fillRect(xOff + p.x * drawW, yOff + p.y * cellH, drawW + 0.35, cellH + 0.35);
    }
  };

  const scheduleNext = () => {
    window.clearTimeout(holdTimer);
    if (!opts.isMotionOn() || !inView) return;
    holdTimer = window.setTimeout(() => {
      if (!opts.isMotionOn() || !inView || document.hidden) return;
      cycleIdx = (cycleIdx + 1) % 4;
      buildParticles(cycleIdx, false);
      scheduleNext();
    }, 3400 + morphDuration);
  };

  const startLoop = () => {
    if (!opts.isMotionOn()) {
      drawStatic();
      return;
    }
    if (!running) {
      running = true;
      opts.motion.add(step);
    }
    scheduleNext();
  };

  const stopLoop = () => {
    window.clearTimeout(holdTimer);
    if (running) {
      running = false;
      opts.motion.remove(step);
    }
  };

  sizeCanvas();
  if (opts.isMotionOn()) {
    buildParticles(0, true);
    startLoop();
  } else {
    drawStatic();
  }

  canvas.addEventListener("click", () => {
    cycleIdx = (cycleIdx + 1) % 4;
    if (!opts.isMotionOn()) {
      drawStatic();
      return;
    }
    buildParticles(cycleIdx, false);
    scheduleNext();
  });

  if (window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      pointerX = e.clientX - r.left;
      pointerY = e.clientY - r.top;
    }, { passive: true });
    canvas.addEventListener("pointerleave", () => {
      pointerX = -9999;
      pointerY = -9999;
    });
  }

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      inView = entry.intersectionRatio >= 0.08;
      if (inView && opts.isMotionOn()) startLoop();
      else stopLoop();
    }
  }, { threshold: [0, 0.08] });
  io.observe(canvas);

  const ro = new ResizeObserver(() => {
    const wasMob = isMobile;
    sizeCanvas();
    if (!opts.isMotionOn()) drawStatic();
    else if (wasMob !== isMobile) buildParticles(cycleIdx, false);
  });
  ro.observe(canvas);

  const onRedraw = () => {
    if (opts.isMotionOn()) {
      buildParticles(cycleIdx, false);
      startLoop();
    } else {
      stopLoop();
      drawStatic();
    }
  };
  const onNameChange = () => {
    cycleIdx = 0;
    onRedraw();
  };
  window.addEventListener("noel:motionchange", onRedraw);
  window.addEventListener("noel:palettechange", onRedraw);
  window.addEventListener("noel:namechange", onNameChange);

  opts.onCleanup(() => {
    stopLoop();
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("noel:motionchange", onRedraw);
    window.removeEventListener("noel:palettechange", onRedraw);
    window.removeEventListener("noel:namechange", onNameChange);
  });
}

export function initPortraitCanvas(
  canvas: HTMLCanvasElement,
  member: CastMember,
  opts: {
    getCellBlock?: () => number;
    isMotionOn: () => boolean;
    onCleanup: (fn: () => void) => void;
  }
): { renderNow: () => void } {
  const ctx = canvas.getContext("2d");
  const rows = buildPortraitRows(member.spriteKey);
  const altPal = member.pal[4]
    ? [member.pal[1], member.pal[0], member.pal[2], member.pal[3], member.pal[4]]
    : [member.pal[1], member.pal[0], member.pal[2], member.pal[3]];
  let hovered = false;

  const draw = () => {
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const size = Math.max(64, Math.round(rect.width || 160));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const block = opts.getCellBlock ? opts.getCellBlock() : 1;
    const pal = hovered ? altPal : member.pal;
    const px = size / 32;

    for (let y = 0; y < 32; y += block) {
      for (let x = 0; x < 32; x += block) {
        const ch = rows[y]?.[x] || "0";
        ctx.fillStyle = pal[Number(ch)] || pal[0];
        ctx.fillRect(x * px, y * px, block * px + 0.4, block * px + 0.4);
      }
    }
  };

  draw();
  canvas.addEventListener("pointerenter", () => { hovered = true; draw(); });
  canvas.addEventListener("pointerleave", () => { hovered = false; draw(); });

  const ro = new ResizeObserver(draw);
  ro.observe(canvas);
  opts.onCleanup(() => ro.disconnect());
  return { renderNow: draw };
}

export function initSnowCanvas(
  canvas: HTMLCanvasElement,
  opts: {
    isActive: () => boolean;
    motion: ReturnType<typeof createMotionLoop>;
  }
): { sync: () => void } {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { sync: () => {} };

  interface Flake {
    x: number;
    y: number;
    size: number;
    speedY: number;
    driftX: number;
    alpha: number;
  }

  let w = window.innerWidth;
  let h = window.innerHeight;
  let flakes: Flake[] = [];
  let running = false;

  const size = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const seedFlakes = () => {
    const count = w < 640 ? 28 : 54;
    flakes = Array.from({ length: count }, (_, i) => {
      const r = makeRng(hashStr("snow-" + i));
      return {
        x: r() * w,
        y: r() * h,
        size: r() < 0.35 ? 6 : r() < 0.7 ? 4 : 3,
        speedY: 0.45 + r() * 0.9,
        driftX: (r() - 0.5) * 0.38,
        alpha: 0.28 + r() * 0.42,
      };
    });
  };

  const step = (now: number) => {
    if (!opts.isActive()) {
      ctx.clearRect(0, 0, w, h);
      running = false;
      opts.motion.remove(step);
      return;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#FFFFFF";
    const sway = Math.sin(now * 0.0006) * 0.28;
    for (const f of flakes) {
      f.y += f.speedY;
      f.x += f.driftX + sway;
      if (f.y > h + 8) {
        f.y = -8;
        f.x = Math.random() * w;
      }
      if (f.x > w + 8) f.x = -8;
      if (f.x < -8) f.x = w + 8;
      ctx.globalAlpha = f.alpha;
      ctx.fillRect(Math.round(f.x), Math.round(f.y), f.size, f.size);
    }
    ctx.globalAlpha = 1;
  };

  const sync = () => {
    if (opts.isActive()) {
      if (!running) {
        running = true;
        opts.motion.add(step);
      }
    } else {
      ctx.clearRect(0, 0, w, h);
      running = false;
      opts.motion.remove(step);
    }
  };

  size();
  seedFlakes();
  sync();
  window.addEventListener("resize", () => { size(); seedFlakes(); }, { passive: true });

  return { sync };
}
