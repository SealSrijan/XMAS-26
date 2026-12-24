export interface CountdownResult {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMs: number;
  isArrived: boolean;
}

export interface ChristmasDateStatus {
  targetYear: number;
  targetMs: number;
  eveMs: number;
  isChristmasDay: boolean;
  isChristmasEve: boolean;
  label: string;
}

export function getChristmasStatus(now: Date = new Date()): ChristmasDateStatus {
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();

  const isChristmasDay = month === 11 && date === 25;
  const isChristmasEve = month === 11 && date === 24;

  const targetYear = month === 11 && date > 25 ? year + 1 : year;
  const targetMs = new Date(targetYear, 11, 25, 0, 0, 0, 0).getTime();
  const eveMs = new Date(targetYear, 11, 24, 18, 0, 0, 0).getTime();

  const label = isChristmasDay
    ? "Merry Christmas!"
    : isChristmasEve
      ? "Christmas Eve — tonight is the night"
      : `Counting down to 25 December ${targetYear}`;

  return { targetYear, targetMs, eveMs, isChristmasDay, isChristmasEve, label };
}

export function getCountdown(targetMs: number, nowMs: number): CountdownResult {
  const diff = Math.max(0, targetMs - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    totalMs: diff,
    isArrived: diff === 0,
  };
}

export function isTreeFoliageCell(row: number, col: number, rows = 36, cols = 32): boolean {
  if (row < 3 || row > 30 || col < 0 || col >= cols) return false;
  const cx = (cols - 1) / 2;
  const dist = Math.abs(col - cx);

  // Tiered pine silhouette (4 graceful stacked tiers)
  if (row >= 3 && row <= 9) {
    const t = (row - 3) / 6;
    const halfW = 0.8 + t * 5.6;
    return dist <= halfW;
  }
  if (row >= 9 && row <= 16) {
    const t = (row - 9) / 7;
    const halfW = 3.2 + t * 6.5;
    return dist <= halfW;
  }
  if (row >= 16 && row <= 23) {
    const t = (row - 16) / 7;
    const halfW = 5.1 + t * 7.4;
    return dist <= halfW;
  }
  if (row >= 23 && row <= 30) {
    const t = (row - 23) / 7;
    const halfW = 6.9 + t * 7.6;
    return dist <= halfW;
  }
  return false;
}

export function isTreeTrunkCell(row: number, col: number): boolean {
  return row >= 31 && row <= 35 && col >= 14 && col <= 17;
}

export interface HolidayEventLite {
  id: string;
  day: string;
  start: string;
  end: string;
}

export function timeToMin(hhmm: string): number {
  const [h, m] = hhmm.split(":");
  return parseInt(h, 10) * 60 + parseInt(m, 10);
}

export function hasScheduleClash(
  target: HolidayEventLite,
  agendaIds: string[],
  allEvents: HolidayEventLite[]
): boolean {
  if (!agendaIds.includes(target.id)) return false;
  const sStart = timeToMin(target.start);
  const sEnd = timeToMin(target.end);
  return agendaIds.some((id) => {
    if (id === target.id) return false;
    const other = allEvents.find((e) => e.id === id);
    if (!other || other.day !== target.day) return false;
    return sStart < timeToMin(other.end) && timeToMin(other.start) < sEnd;
  });
}

export interface GiftItem {
  id: string;
  title: string;
  recipient: string;
  budget: number;
  category: "Warmth" | "Wonder" | "Kindness" | "Tradition";
  status: "idea" | "bought" | "wrapped";
}

export interface GiftSummary {
  totalCount: number;
  wrappedCount: number;
  boughtCount: number;
  ideaCount: number;
  totalBudget: number;
  remainingBudget: number;
}

export function summarizeGifts(gifts: GiftItem[]): GiftSummary {
  let wrappedCount = 0;
  let boughtCount = 0;
  let ideaCount = 0;
  let totalBudget = 0;
  let spentBudget = 0;

  for (const g of gifts) {
    const amt = Number.isFinite(g.budget) && g.budget > 0 ? g.budget : 0;
    totalBudget += amt;
    if (g.status === "wrapped") {
      wrappedCount++;
      spentBudget += amt;
    } else if (g.status === "bought") {
      boughtCount++;
      spentBudget += amt;
    } else {
      ideaCount++;
    }
  }

  return {
    totalCount: gifts.length,
    wrappedCount,
    boughtCount,
    ideaCount,
    totalBudget: Math.round(totalBudget * 100) / 100,
    remainingBudget: Math.round((totalBudget - spentBudget) * 100) / 100,
  };
}

export interface WishParams {
  to: string;
  from: string;
  tone: "heartfelt" | "short" | "playful";
}

export function encodeWishQuery(params: WishParams): string {
  const sp = new URLSearchParams();
  const to = params.to.trim().slice(0, 32);
  const from = params.from.trim().slice(0, 32);
  if (to) sp.set("to", to);
  if (from) sp.set("from", from);
  if (params.tone) sp.set("tone", params.tone);
  return sp.toString();
}

export function decodeWishQuery(search: string): WishParams {
  const sp = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const rawTone = sp.get("tone");
  const tone: WishParams["tone"] =
    rawTone === "short" || rawTone === "playful" || rawTone === "heartfelt"
      ? rawTone
      : "heartfelt";
  return {
    to: (sp.get("to") || "").slice(0, 32),
    from: (sp.get("from") || "").slice(0, 32),
    tone,
  };
}

export function isAdventDoorUnlocked(doorNumber: number, now: Date = new Date(), previewAll = false): boolean {
  if (previewAll) return true;
  if (doorNumber < 1 || doorNumber > 25) return false;
  if (now.getMonth() === 11) {
    return now.getDate() >= doorNumber;
  }
  // Outside December, keep all doors locked except preview
  return false;
}

export interface NewYearStatus {
  targetYear: number;
  targetMs: number;
  isNewYearDay: boolean;
  label: string;
}

export function getNewYearStatus(now: Date = new Date()): NewYearStatus {
  const year = now.getFullYear();
  const month = now.getMonth();
  const date = now.getDate();
  const isNewYearDay = month === 0 && date === 1;
  const targetYear = isNewYearDay ? year : year + 1;
  const targetMs = new Date(targetYear, 0, 1, 0, 0, 0, 0).getTime();
  const label = isNewYearDay
    ? `Happy New Year ${targetYear}!`
    : `Counting down to 1 January ${targetYear}`;
  return { targetYear, targetMs, isNewYearDay, label };
}

export interface SharePayload {
  to?: string;
  from?: string;
  msg?: string;
  pal?: string;
  light?: string;
  top?: string;
  treeTheme?: string;
  orn?: string; // compact "row.col.typeCode,..."
}

export function encodeShareQuery(payload: SharePayload): string {
  const sp = new URLSearchParams();
  if (payload.to?.trim()) sp.set("to", payload.to.trim().slice(0, 24));
  if (payload.from?.trim()) sp.set("from", payload.from.trim().slice(0, 24));
  if (payload.msg?.trim()) sp.set("msg", payload.msg.trim().slice(0, 80));
  if (payload.pal) sp.set("pal", payload.pal);
  if (payload.light) sp.set("light", payload.light);
  if (payload.top) sp.set("top", payload.top);
  if (payload.treeTheme) sp.set("tt", payload.treeTheme);
  if (payload.orn) sp.set("orn", payload.orn.slice(0, 420));
  return sp.toString();
}

export function decodeShareQuery(search: string): SharePayload {
  const sp = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  return {
    to: (sp.get("to") || "").slice(0, 24) || undefined,
    from: (sp.get("from") || "").slice(0, 24) || undefined,
    msg: (sp.get("msg") || "").slice(0, 80) || undefined,
    pal: sp.get("pal") || undefined,
    light: sp.get("light") || undefined,
    top: sp.get("top") || undefined,
    treeTheme: sp.get("tt") || undefined,
    orn: sp.get("orn") || undefined,
  };
}

