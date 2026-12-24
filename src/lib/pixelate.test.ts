import assert from "node:assert/strict";
import { test } from "node:test";
import {
  findNearestPaletteColor,
  hexToRgb,
  pixelateRgbaToTheme,
  sanitizeHeroName,
  splitHeroNameForMobile,
} from "./pixelate.ts";

test("hexToRgb parses 6-digit and 3-digit hex codes", () => {
  assert.deepEqual(hexToRgb("#F3ACF0"), { r: 243, g: 172, b: 240 });
  assert.deepEqual(hexToRgb("#000"), { r: 0, g: 0, b: 0 });
  assert.deepEqual(hexToRgb("fff"), { r: 255, g: 255, b: 255 });
});

test("findNearestPaletteColor picks closest theme swatch", () => {
  const pal = ["#0A0A0A", "#FFFFFF", "#E53935", "#1E8E5A", "#2370E8"];
  assert.equal(findNearestPaletteColor({ r: 240, g: 30, b: 30 }, pal).hex, "#E53935");
  assert.equal(findNearestPaletteColor({ r: 20, g: 150, b: 80 }, pal).hex, "#1E8E5A");
  assert.equal(findNearestPaletteColor({ r: 10, g: 10, b: 12 }, pal).hex, "#0A0A0A");
});

test("pixelateRgbaToTheme maps every pixel strictly onto the provided palette", () => {
  const pal = ["#0A0A0A", "#FFFFFF", "#E53935", "#F5B700"];
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255,
    250, 200, 10, 255,
    5, 5, 5, 255,
    255, 255, 255, 255,
  ]);
  const out = pixelateRgbaToTheme(rgba, 2, 2, pal, { dither: false, contrast: 1 });
  assert.equal(out.length, 4);
  for (const hex of out) {
    assert.ok(pal.includes(hex), `unexpected color ${hex}`);
  }
  assert.equal(out[0], "#E53935");
  assert.equal(out[1], "#F5B700");
  assert.equal(out[2], "#0A0A0A");
  assert.equal(out[3], "#FFFFFF");
});

test("pixelateRgbaToTheme supports dithering and true-color modes", () => {
  const pal = ["#000000", "#FFFFFF"];
  const rgba = new Uint8ClampedArray(16 * 4);
  for (let i = 0; i < 16; i++) {
    rgba[i * 4] = 128;
    rgba[i * 4 + 1] = 128;
    rgba[i * 4 + 2] = 128;
    rgba[i * 4 + 3] = 255;
  }
  const dithered = pixelateRgbaToTheme(rgba, 4, 4, pal, { dither: true, contrast: 1 });
  assert.ok(dithered.includes("#000000") && dithered.includes("#FFFFFF"));

  const full = pixelateRgbaToTheme([123, 87, 210, 255], 1, 1, pal, { trueColor: true, contrast: 1 });
  assert.equal(full.length, 1);
  assert.match(full[0], /^#[0-9A-F]{6}$/);
});

test("sanitizeHeroName and splitHeroNameForMobile fit names cleanly on phone screens", () => {
  assert.equal(sanitizeHeroName(""), "SRIJAN");
  assert.equal(sanitizeHeroName("  Maya!  "), "MAYA");
  assert.deepEqual(splitHeroNameForMobile("SRIJAN"), ["SRIJAN"]);
  assert.deepEqual(splitHeroNameForMobile("ANANYA"), ["ANANYA"]);
  assert.deepEqual(splitHeroNameForMobile("ALEXANDER"), ["ALEXA", "NDER"]);
  assert.deepEqual(splitHeroNameForMobile("BEST FRIEND"), ["BEST", "FRIEND"]);
});
