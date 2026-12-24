// Pure client-side image-to-pixel-art quantization, dithering & hero-name layout helpers

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbColor {
  const clean = hex.trim().replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

export function colorDistanceSq(a: RgbColor, b: RgbColor): number {
  // Perceptually weighted RGB distance so skin/foliage/gold match more naturally
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const rMean = (a.r + b.r) / 2;
  return (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db;
}

export function findNearestPaletteColor(rgb: RgbColor, paletteHex: string[]): RgbColor & { hex: string } {
  const parsed = paletteHex.map((hex) => ({ hex: hex.toUpperCase(), ...hexToRgb(hex) }));
  if (parsed.length === 0) return { r: 0, g: 0, b: 0, hex: "#000000" };
  let best = parsed[0];
  let bestDist = Infinity;
  for (const c of parsed) {
    const d = colorDistanceSq(rgb, c);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export interface PixelateOptions {
  dither?: boolean;
  contrast?: number; // 0.8 to 1.6
  brightness?: number; // -40 to 40
  trueColor?: boolean;
}

/**
 * Converts a width × height RGBA pixel buffer (from a downsampled canvas)
 * into an array of width * height hex strings snapped to `paletteHex`
 * (or raw clamped colors when `trueColor` is true).
 */
export function pixelateRgbaToTheme(
  rgba: Uint8ClampedArray | number[],
  width: number,
  height: number,
  paletteHex: string[],
  options: PixelateOptions = {}
): string[] {
  const dither = options.dither ?? true;
  const contrast = options.contrast ?? 1.12;
  const brightness = options.brightness ?? 0;
  const trueColor = options.trueColor ?? false;

  const buf = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const a = (rgba[i * 4 + 3] ?? 255) / 255;
    // Composite semi-transparent pixels against white paper background
    const sr = rgba[i * 4] * a + 255 * (1 - a);
    const sg = rgba[i * 4 + 1] * a + 255 * (1 - a);
    const sb = rgba[i * 4 + 2] * a + 255 * (1 - a);

    buf[i * 3] = Math.max(0, Math.min(255, (sr - 128) * contrast + 128 + brightness));
    buf[i * 3 + 1] = Math.max(0, Math.min(255, (sg - 128) * contrast + 128 + brightness));
    buf[i * 3 + 2] = Math.max(0, Math.min(255, (sb - 128) * contrast + 128 + brightness));
  }

  const out: string[] = new Array(width * height);
  const parsedPal = paletteHex.map((hex) => ({ hex: hex.toUpperCase(), ...hexToRgb(hex) }));

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const r = Math.max(0, Math.min(255, buf[idx * 3]));
      const g = Math.max(0, Math.min(255, buf[idx * 3 + 1]));
      const b = Math.max(0, Math.min(255, buf[idx * 3 + 2]));

      if (trueColor || parsedPal.length === 0) {
        // Subtle 5-bit posterization so even "Full Color" reads crisp & pixelated
        const qr = Math.round(r / 16) * 16;
        const qg = Math.round(g / 16) * 16;
        const qb = Math.round(b / 16) * 16;
        out[idx] = rgbToHex(qr, qg, qb);
        continue;
      }

      let best = parsedPal[0];
      let bestDist = Infinity;
      const cur = { r, g, b };
      for (const c of parsedPal) {
        const d = colorDistanceSq(cur, c);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      out[idx] = best.hex;

      if (dither) {
        const er = (r - best.r) * 0.72;
        const eg = (g - best.g) * 0.72;
        const eb = (b - best.b) * 0.72;

        const spread = (nx: number, ny: number, weight: number) => {
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
          const nIdx = (ny * width + nx) * 3;
          buf[nIdx] += er * weight;
          buf[nIdx + 1] += eg * weight;
          buf[nIdx + 2] += eb * weight;
        };

        spread(x + 1, y, 7 / 16);
        spread(x - 1, y + 1, 3 / 16);
        spread(x, y + 1, 5 / 16);
        spread(x + 1, y + 1, 1 / 16);
      }
    }
  }

  return out;
}

export function sanitizeHeroName(raw: string, fallback = "SRIJAN"): string {
  const cleaned = (raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9\s/-]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 14);
  return cleaned || fallback;
}

/**
 * Formats a display name so it fits crisply inside a single mobile phone screen.
 * Short names (<= 8 chars, including "SRIJAN") stay on one full horizontal line!
 */
export function splitHeroNameForMobile(rawName: string): string[] {
  const clean = sanitizeHeroName(rawName, "SRIJAN");
  if (clean.length <= 8) return [clean];
  const spaceIdx = clean.indexOf(" ");
  if (spaceIdx > 0 && spaceIdx < clean.length - 1) {
    return [clean.slice(0, spaceIdx), clean.slice(spaceIdx + 1)];
  }
  const mid = Math.ceil(clean.length / 2);
  return [clean.slice(0, mid), clean.slice(mid)];
}
