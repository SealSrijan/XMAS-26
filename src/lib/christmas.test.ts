import test from "node:test";
import assert from "node:assert/strict";
import {
  getChristmasStatus,
  getCountdown,
  isTreeFoliageCell,
  isTreeTrunkCell,
  hasScheduleClash,
  summarizeGifts,
  encodeWishQuery,
  decodeWishQuery,
  encodeShareQuery,
  decodeShareQuery,
  getNewYearStatus,
  isAdventDoorUnlocked,
  type GiftItem,
} from "./christmas";

test("getCountdown computes days, hours, minutes, and seconds accurately", () => {
  const target = Date.UTC(2026, 11, 25, 0, 0, 0);
  const now = target - ((2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000);
  const res = getCountdown(target, now);
  assert.equal(res.days, 2);
  assert.equal(res.hours, 3);
  assert.equal(res.minutes, 4);
  assert.equal(res.seconds, 5);
  assert.equal(res.isArrived, false);
});

test("getCountdown clamps at zero when target has passed", () => {
  const target = Date.UTC(2026, 11, 25, 0, 0, 0);
  const res = getCountdown(target, target + 5000);
  assert.equal(res.days, 0);
  assert.equal(res.hours, 0);
  assert.equal(res.minutes, 0);
  assert.equal(res.seconds, 0);
  assert.equal(res.isArrived, true);
});

test("getChristmasStatus identifies Christmas Eve, Christmas Day, and rolls to next year after Dec 25", () => {
  const eve = getChristmasStatus(new Date(2026, 11, 24, 10, 0, 0));
  assert.equal(eve.isChristmasEve, true);
  assert.equal(eve.isChristmasDay, false);
  assert.equal(eve.targetYear, 2026);

  const day = getChristmasStatus(new Date(2026, 11, 25, 9, 0, 0));
  assert.equal(day.isChristmasDay, true);
  assert.equal(day.targetYear, 2026);

  const after = getChristmasStatus(new Date(2026, 11, 26, 0, 1, 0));
  assert.equal(after.isChristmasDay, false);
  assert.equal(after.targetYear, 2027);
});

test("tree silhouette geometry covers canopy tiers and trunk cleanly", () => {
  assert.equal(isTreeFoliageCell(3, 15), true);
  assert.equal(isTreeFoliageCell(3, 0), false);
  assert.equal(isTreeFoliageCell(28, 8), true);
  assert.equal(isTreeFoliageCell(32, 15), false);
  assert.equal(isTreeTrunkCell(33, 15), true);
  assert.equal(isTreeTrunkCell(33, 5), false);
});

test("hasScheduleClash detects overlapping events on the same day only", () => {
  const events = [
    { id: "a", day: "d25", start: "10:00", end: "11:30" },
    { id: "b", day: "d25", start: "11:00", end: "12:00" },
    { id: "c", day: "d25", start: "11:30", end: "12:30" },
    { id: "d", day: "d24", start: "10:30", end: "11:30" },
  ];
  assert.equal(hasScheduleClash(events[0], ["a", "b"], events), true);
  assert.equal(hasScheduleClash(events[0], ["a", "c"], events), false);
  assert.equal(hasScheduleClash(events[0], ["a", "d"], events), false);
  assert.equal(hasScheduleClash(events[0], ["b"], events), false);
});

test("summarizeGifts tallies counts and remaining budget accurately", () => {
  const gifts: GiftItem[] = [
    { id: "1", title: "Wool scarf", recipient: "Maya", budget: 45, category: "Warmth", status: "wrapped" },
    { id: "2", title: "Star lamp", recipient: "Leo", budget: 30, category: "Wonder", status: "bought" },
    { id: "3", title: "Cookbook", recipient: "Sam", budget: 25, category: "Tradition", status: "idea" },
  ];
  const s = summarizeGifts(gifts);
  assert.equal(s.totalCount, 3);
  assert.equal(s.wrappedCount, 1);
  assert.equal(s.boughtCount, 1);
  assert.equal(s.ideaCount, 1);
  assert.equal(s.totalBudget, 100);
  assert.equal(s.remainingBudget, 25);
});

test("encodeWishQuery and decodeWishQuery round-trip cleanly", () => {
  const q = encodeWishQuery({ to: "Clara", from: "Daniel", tone: "playful" });
  const parsed = decodeWishQuery(q);
  assert.deepEqual(parsed, { to: "Clara", from: "Daniel", tone: "playful" });
  assert.equal(decodeWishQuery("tone=invalid").tone, "heartfelt");
});

test("isAdventDoorUnlocked respects current December date and preview toggle", () => {
  const dec24 = new Date(2026, 11, 24, 8, 0, 0);
  assert.equal(isAdventDoorUnlocked(1, dec24), true);
  assert.equal(isAdventDoorUnlocked(24, dec24), true);
  assert.equal(isAdventDoorUnlocked(25, dec24), false);
  assert.equal(isAdventDoorUnlocked(25, dec24, true), true);
  assert.equal(isAdventDoorUnlocked(10, new Date(2026, 6, 1)), false);
});

test("getNewYearStatus targets 2027 from Dec 24 2026 and handles Jan 1", () => {
  const dec24 = getNewYearStatus(new Date(2026, 11, 24, 12, 0, 0));
  assert.equal(dec24.targetYear, 2027);
  assert.equal(dec24.isNewYearDay, false);

  const jan1 = getNewYearStatus(new Date(2027, 0, 1, 9, 0, 0));
  assert.equal(jan1.targetYear, 2027);
  assert.equal(jan1.isNewYearDay, true);
});

test("encodeShareQuery and decodeShareQuery round-trip card and tree state", () => {
  const qs = encodeShareQuery({
    to: "Maya",
    from: "Srijan",
    msg: "Happy 2027!",
    pal: "nordic",
    light: "chase",
    top: "angel",
    treeTheme: "frosted",
    orn: "10.12.0,15.16.2",
  });
  const dec = decodeShareQuery(qs);
  assert.deepEqual(dec, {
    to: "Maya",
    from: "Srijan",
    msg: "Happy 2027!",
    pal: "nordic",
    light: "chase",
    top: "angel",
    treeTheme: "frosted",
    orn: "10.12.0,15.16.2",
  });
});

