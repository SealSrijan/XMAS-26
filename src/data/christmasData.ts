import type { GiftItem } from "../lib/christmas";

export type PaletteKey = "raster" | "nordic" | "crimson";

export interface ThemePalette {
  key: PaletteKey;
  label: string;
  sodium: string;
  ink: string;
  paper: string;
  blue: string;
  pink: string;
  green: string;
  lavender: string;
  coral: string;
  mint: string;
  gold: string;
}

export const PALETTES: Record<PaletteKey, ThemePalette> = {
  raster: {
    key: "raster",
    label: "Raster",
    sodium: "#F3ACF0",
    ink: "#0A0A0A",
    paper: "#FFFFFF",
    blue: "#2370E8",
    pink: "#D873B3",
    green: "#1E8E5A",
    lavender: "#A98BF7",
    coral: "#E53935",
    mint: "#22C98A",
    gold: "#F5B700",
  },
  nordic: {
    key: "nordic",
    label: "Nordic",
    sodium: "#DCEBE4",
    ink: "#0C1E17",
    paper: "#FFFFFF",
    blue: "#1D5FB8",
    pink: "#C93D4B",
    green: "#1B7A4A",
    lavender: "#6B86C4",
    coral: "#D9382E",
    mint: "#28B87E",
    gold: "#E8A600",
  },
  crimson: {
    key: "crimson",
    label: "Hearth",
    sodium: "#F6DFDA",
    ink: "#160909",
    paper: "#FFFFFF",
    blue: "#2364C7",
    pink: "#D4485E",
    green: "#1C7A4D",
    lavender: "#9B6EF3",
    coral: "#D62828",
    mint: "#22B883",
    gold: "#F0AE00",
  },
};

export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "#hero" },
  { label: "Card", href: "#card-section" },
  { label: "Tree", href: "#tree-section" },
  { label: "Share", href: "#share-panel" },
];

export interface PillarTrack {
  id: "wonder" | "warmth" | "kindness" | "tradition";
  label: string;
  bg: string;
  fg: string;
  chipBg: string;
  chipFg: string;
  motif: string;
  desc: string;
  bitmap: string[];
}

export const PILLARS: PillarTrack[] = [
  {
    id: "wonder",
    label: "Wonder",
    bg: "#E53935",
    fg: "#F5B700",
    chipBg: "#E53935",
    chipFg: "#FFFFFF",
    motif: "star",
    desc: "Fairy lights, first snow, midnight stars and quiet awe.",
    bitmap: [
      "000010000",
      "000010000",
      "000111000",
      "000111000",
      "101111101",
      "011111110",
      "111111111",
      "011111110",
      "101111101",
      "000111000",
      "000111000",
      "000010000",
      "000010000",
      "000000000",
      "000010000",
      "000000000",
      "000000000",
    ],
  },
  {
    id: "warmth",
    label: "Warmth",
    bg: "#2370E8",
    fg: "#22C98A",
    chipBg: "#2370E8",
    chipFg: "#FFFFFF",
    motif: "mug",
    desc: "Hot cocoa, wool scarves, kitchen spices and full tables.",
    bitmap: [
      "001010000",
      "010001000",
      "001010000",
      "000000000",
      "011111100",
      "011111110",
      "011111101",
      "011111101",
      "011111110",
      "011111100",
      "011111100",
      "001111000",
      "000000000",
      "111111110",
      "011111100",
      "000000000",
      "000000000",
    ],
  },
  {
    id: "kindness",
    label: "Kindness",
    bg: "#A98BF7",
    fg: "#E53935",
    chipBg: "#A98BF7",
    chipFg: "#0A0A0A",
    motif: "heart",
    desc: "Handwritten notes, open chairs, patience and generous cheer.",
    bitmap: [
      "000000000",
      "000000000",
      "000000000",
      "000000000",
      "011000110",
      "111101111",
      "111111111",
      "111111111",
      "111111111",
      "011111110",
      "001111100",
      "000111000",
      "000010000",
      "000000000",
      "000000000",
      "000000000",
      "000000000",
    ],
  },
  {
    id: "tradition",
    label: "Tradition",
    bg: "#1E8E5A",
    fg: "#F5B700",
    chipBg: "#1E8E5A",
    chipFg: "#FFFFFF",
    motif: "pine",
    desc: "Evergreen boughs, favorite carols, family recipes and midnight bells.",
    bitmap: [
      "000020000",
      "000222000",
      "000020000",
      "000010000",
      "000111000",
      "001111100",
      "000111000",
      "001111100",
      "011111110",
      "001111100",
      "011111110",
      "111111111",
      "011111110",
      "111111111",
      "000111000",
      "000111000",
      "000111000",
    ],
  },
];

export interface HolidayDay {
  id: "d24" | "d25" | "d26";
  label: string;
  shortLabel: string;
  num: string;
  theme: string;
  note: string;
}

export const HOLIDAY_DAYS: HolidayDay[] = [
  { id: "d24", label: "December 24", shortLabel: "Dec 24", num: "24", theme: "Expectation", note: "Lights on 16.00" },
  { id: "d25", label: "December 25", shortLabel: "Dec 25", num: "25", theme: "Celebration", note: "Tree lit all day" },
  { id: "d26", label: "December 26", shortLabel: "Dec 26", num: "26", theme: "Rest", note: "Slow morning" },
];

export interface CastMember {
  id: string;
  name: string;
  role: string;
  home: string;
  pillar: PillarTrack["id"];
  bio: string;
  wish: string;
  pal: [string, string, string, string, string?]; // bg, primary, dark, highlight, optional fur/skin
  spriteKey: string;
}

export const CAST_MEMBERS: CastMember[] = [
  {
    id: "santa",
    name: "Santa Claus",
    role: "Chief gift courier",
    home: "North Pole Workshop",
    pillar: "kindness",
    bio: "Runs a one-night global delivery window with zero spreadsheets and a remarkably reliable navigation team. Drinks oat milk and always reads the handwritten notes first.",
    wish: "May your house be loud with laughter and your stockings stay wonderfully uneven.",
    pal: ["#1E8E5A", "#E53935", "#0A0A0A", "#FFFFFF"],
    spriteKey: "santa",
  },
  {
    id: "mrs-claus",
    name: "Mrs. Claus",
    role: "Head baker & keeper",
    home: "Cinnamon Cottage",
    pillar: "warmth",
    bio: "Coordinates the cookie calendar, keeps the stove warm for returning reindeer handlers, and maintains the definitive archive of wool mitten patterns since 1842.",
    wish: "Take an extra five minutes by the fire. The dishes can wait until Boxing Day.",
    pal: ["#2370E8", "#F5B700", "#0A0A0A", "#FFFFFF", "#F6D2B8"],
    spriteKey: "mrs-claus",
  },
  {
    id: "rudolph",
    name: "Rudolph",
    role: "Fog navigation lead",
    home: "Reindeer Barn 01",
    pillar: "wonder",
    bio: "Turned an awkward glowing trait into an indispensable safety system. Prefers crisp northern headwinds, sliced carrots, and clear runways.",
    wish: "May the thing that makes you different light the way forward all next year.",
    pal: ["#A98BF7", "#E53935", "#0A0A0A", "#FFFFFF", "#8D5524"],
    spriteKey: "rudolph",
  },
  {
    id: "frosty",
    name: "Frosty",
    role: "Snowfall specialist",
    home: "Pinecrest Meadow",
    pillar: "wonder",
    bio: "Arrives precisely when the first generous storm settles and leaves without complaint in March. Owns one silk hat, two coal eyes, and an undefeated smile.",
    wish: "Stay playful when the weather turns cold. Build something temporary and joyful.",
    pal: ["#2370E8", "#D873B3", "#0A0A0A", "#FFFFFF"],
    spriteKey: "frosty",
  },
  {
    id: "gingerbread",
    name: "Gingerbread",
    role: "Spiced ambassador",
    home: "Bakery Tray B",
    pillar: "tradition",
    bio: "Crisp on the edges, soft at the center, decorated exclusively with royal icing buttons. Has politely declined every race offer since Tuesday.",
    wish: "May your kitchen smell like cardamom, orange peel, and people you missed.",
    pal: ["#F5B700", "#B45309", "#0A0A0A", "#FFFFFF"],
    spriteKey: "gingerbread",
  },
  {
    id: "tinker",
    name: "Elf Tinker",
    role: "Toy & pixel artisan",
    home: "Bench 16",
    pillar: "tradition",
    bio: "Builds wooden trains by morning and 16×16 holiday greeting cards by night. Insists that ribbon tension is an underrated craft discipline.",
    wish: "Make one small gift by hand this season—it outlasts the biggest box.",
    pal: ["#22C98A", "#1E8E5A", "#0A0A0A", "#FFFFFF"],
    spriteKey: "elf",
  },
  {
    id: "snow-owl",
    name: "Snow Owl",
    role: "Midnight watch",
    home: "Whispering Spruce",
    pillar: "wonder",
    bio: "Keeps silent company over snow-covered roofs on Christmas Eve. Collects stray wishes carried upward by chimney smoke.",
    wish: "May your longest winter nights be peaceful, deep, and softly lit.",
    pal: ["#A98BF7", "#2370E8", "#0A0A0A", "#FFFFFF"],
    spriteKey: "owl",
  },
  {
    id: "nutcracker",
    name: "Nutcracker",
    role: "Parlour guardian",
    home: "Mantelpiece East",
    pillar: "tradition",
    bio: "Dressed in ceremonial crimson and brass, standing patiently beside the cedar garland. Surprisingly fond of Tchaikovsky and quiet mornings.",
    wish: "Stand tall beside the ones you love and crack open a fresh bowl of walnuts.",
    pal: ["#D873B3", "#E53935", "#0A0A0A", "#FFFFFF", "#F5D0B5"],
    spriteKey: "nutcracker",
  },
  {
    id: "polar-bear",
    name: "Polar Bear",
    role: "Cozy scarf critic",
    home: "Northern Drift",
    pillar: "warmth",
    bio: "Reviews knitted scarves on a strict five-flake softness scale. Strongly advocates for afternoon naps beneath chunky blankets.",
    wish: "May you always have warm socks, good company, and zero alarms tomorrow.",
    pal: ["#1E8E5A", "#2370E8", "#0A0A0A", "#FFFFFF"],
    spriteKey: "bear",
  },
  {
    id: "winter-fox",
    name: "Winter Fox",
    role: "Lantern finder",
    home: "Birch Hollow",
    pillar: "kindness",
    bio: "Follows faint candlelight through fresh snowdrifts and leaves pine cones on doorsteps as a quiet thank-you.",
    wish: "Follow the bright windows. Warmth is usually closer than it looks.",
    pal: ["#F5B700", "#E53935", "#0A0A0A", "#FFFFFF"],
    spriteKey: "fox",
  },
];

// Generate crisp 32x32 pixel portraits procedurally for each Christmas character
export function buildPortraitRows(spriteKey: string): string[] {
  const g: string[][] = Array.from({ length: 32 }, () => Array(32).fill("0"));
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && x < 32 && y >= 0 && y < 32) g[y][x] = c;
  };
  const rect = (x0: number, y0: number, w: number, h: number, c: string) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, c);
  };
  const circle = (cx: number, cy: number, r: number, c: string) => {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, c);
      }
    }
  };

  if (spriteKey === "santa") {
    // Red coat
    rect(6, 22, 20, 10, "1");
    rect(14, 22, 4, 10, "3");
    rect(6, 27, 20, 2, "2");
    rect(14, 27, 4, 2, "3");
    // Face
    circle(16, 15, 7, "3");
    // Fluffy beard
    rect(9, 16, 14, 7, "3");
    rect(11, 22, 10, 3, "3");
    rect(13, 24, 6, 2, "3");
    // Eyes & nose
    rect(13, 13, 2, 2, "2");
    rect(17, 13, 2, 2, "2");
    rect(15, 15, 2, 2, "1");
    // Hat
    rect(9, 8, 14, 3, "1");
    rect(11, 5, 10, 3, "1");
    rect(14, 3, 6, 3, "1");
    rect(8, 10, 16, 2, "3");
    rect(20, 5, 3, 3, "3");
  } else if (spriteKey === "mrs-claus") {
    // Dress & collar
    rect(7, 23, 18, 9, "1");
    rect(11, 22, 10, 3, "3");
    rect(15, 25, 2, 2, "2");
    // Silver hair bun + hair silhouette
    circle(16, 6, 4, "3");
    circle(16, 15, 8, "3");
    // Warm light face
    circle(16, 16, 6, "4");
    // Hair fringe across forehead
    rect(10, 10, 12, 3, "3");
    rect(9, 12, 2, 4, "3");
    rect(21, 12, 2, 4, "3");
    // Rosy cheeks
    rect(11, 17, 2, 1, "1");
    rect(19, 17, 2, 1, "1");
    // Glasses & eyes
    rect(11, 14, 4, 3, "2");
    rect(17, 14, 4, 3, "2");
    rect(12, 15, 2, 1, "3");
    rect(18, 15, 2, 1, "3");
    rect(15, 15, 2, 1, "2");
    // Smile
    rect(14, 19, 4, 1, "2");
    // Holly pin
    rect(20, 7, 2, 2, "1");
  } else if (spriteKey === "rudolph") {
    // Antlers (dark ink)
    rect(7, 4, 2, 8, "2"); rect(5, 6, 2, 2, "2"); rect(9, 7, 2, 2, "2");
    rect(23, 4, 2, 8, "2"); rect(25, 6, 2, 2, "2"); rect(21, 7, 2, 2, "2");
    // Ears (warm brown fur)
    rect(7, 12, 4, 3, "4"); rect(21, 12, 4, 3, "4");
    // Body (warm brown) & red scarf
    rect(9, 23, 14, 9, "4");
    rect(8, 22, 16, 3, "1");
    rect(19, 24, 3, 6, "1");
    // Head (warm brown fur)
    circle(16, 16, 7, "4");
    // Light snout muzzle
    rect(12, 17, 8, 5, "3");
    // Eyes
    rect(12, 13, 2, 2, "3"); rect(13, 13, 1, 2, "2");
    rect(18, 13, 2, 2, "3"); rect(19, 13, 1, 2, "2");
    // Glowing red nose
    circle(16, 18, 2, "1");
    set(15, 17, "3");
  } else if (spriteKey === "frosty") {
    // Hat
    rect(10, 3, 12, 6, "2");
    rect(7, 9, 18, 2, "2");
    rect(10, 7, 12, 2, "1");
    // Head & body snowballs
    circle(16, 15, 6, "3");
    circle(16, 27, 8, "3");
    // Scarf
    rect(10, 20, 12, 3, "1");
    rect(18, 22, 3, 6, "1");
    // Eyes & coal buttons
    rect(13, 13, 2, 2, "2");
    rect(17, 13, 2, 2, "2");
    rect(15, 25, 2, 2, "2");
    rect(15, 29, 2, 2, "2");
    // Carrot nose
    rect(16, 15, 5, 2, "1");
  } else if (spriteKey === "gingerbread") {
    // Cookie body
    circle(16, 11, 6, "1");
    rect(6, 18, 20, 4, "1");
    rect(11, 17, 10, 11, "1");
    rect(10, 26, 4, 5, "1");
    rect(18, 26, 4, 5, "1");
    // Icing waves
    rect(12, 7, 8, 1, "3");
    rect(7, 19, 2, 2, "3"); rect(23, 19, 2, 2, "3");
    // Eyes & smile
    rect(13, 10, 2, 2, "2"); rect(17, 10, 2, 2, "2");
    rect(13, 14, 6, 1, "3");
    // Bowtie & buttons
    rect(13, 18, 6, 2, "3");
    rect(15, 22, 2, 2, "3");
    rect(15, 25, 2, 2, "2");
  } else if (spriteKey === "elf") {
    // Pointy ears
    rect(7, 14, 3, 2, "3"); rect(22, 14, 3, 2, "3");
    // Pointed hat
    rect(8, 9, 16, 3, "1");
    rect(11, 6, 10, 3, "1");
    rect(14, 3, 5, 3, "1");
    rect(18, 2, 3, 3, "3");
    rect(8, 11, 16, 2, "3");
    // Face
    circle(16, 16, 6, "3");
    rect(13, 15, 2, 2, "2"); rect(17, 15, 2, 2, "2");
    rect(14, 19, 4, 1, "2");
    // Tunic & collar
    rect(8, 23, 16, 9, "1");
    rect(9, 22, 14, 2, "3");
    rect(15, 24, 2, 6, "2");
    rect(15, 25, 2, 2, "3");
  } else if (spriteKey === "owl") {
    // Body
    circle(16, 21, 9, "3");
    // Head & ear tufts
    circle(16, 12, 7, "3");
    rect(9, 5, 3, 4, "2"); rect(20, 5, 3, 4, "2");
    // Eyes
    circle(13, 12, 2, "2"); set(13, 11, "3");
    circle(19, 12, 2, "2"); set(19, 11, "3");
    // Beak
    rect(15, 14, 2, 2, "1");
    // Wing scallops
    rect(9, 21, 14, 1, "1");
    rect(11, 24, 10, 1, "1");
    rect(12, 27, 8, 1, "2");
  } else if (spriteKey === "nutcracker") {
    // Tall shako hat
    rect(10, 3, 12, 8, "2");
    rect(11, 5, 10, 2, "3");
    rect(14, 3, 4, 2, "1");
    rect(9, 10, 14, 2, "1");
    // Face
    rect(11, 12, 10, 9, "4");
    // Eyes & mustache
    rect(13, 14, 2, 2, "2"); rect(17, 14, 2, 2, "2");
    rect(11, 17, 10, 2, "2");
    rect(14, 19, 4, 2, "2");
    // Jacket
    rect(8, 22, 16, 10, "1");
    rect(14, 22, 4, 10, "3");
    rect(11, 24, 2, 2, "2"); rect(19, 24, 2, 2, "2");
    rect(8, 28, 16, 2, "2");
  } else if (spriteKey === "bear") {
    // Ears
    circle(10, 8, 3, "3"); circle(22, 8, 3, "3");
    set(10, 8, "2"); set(22, 8, "2");
    // Body & scarf
    circle(16, 28, 9, "3");
    rect(8, 21, 16, 4, "1");
    rect(10, 24, 3, 6, "1");
    // Head
    circle(16, 15, 8, "3");
    // Snout outline & nose
    rect(13, 15, 6, 4, "3");
    rect(15, 15, 2, 2, "2");
    rect(14, 18, 4, 1, "2");
    // Eyes
    rect(12, 12, 2, 2, "2"); rect(18, 12, 2, 2, "2");
  } else {
    // Winter fox
    rect(8, 5, 4, 6, "1"); rect(9, 6, 2, 3, "3");
    rect(20, 5, 4, 6, "1"); rect(21, 6, 2, 3, "3");
    // Head
    circle(16, 15, 8, "1");
    rect(10, 17, 12, 6, "3");
    rect(14, 12, 4, 5, "1");
    // Eyes & nose
    rect(12, 13, 2, 2, "2"); rect(18, 13, 2, 2, "2");
    rect(15, 18, 2, 2, "2");
    // Body & scarf
    rect(9, 24, 14, 8, "1");
    rect(12, 24, 8, 8, "3");
    rect(8, 22, 16, 3, "2");
  }

  return g.map((r) => r.join(""));
}

export interface HolidayMoment {
  id: string;
  day: HolidayDay["id"];
  start: string;
  end: string;
  place: string;
  type: "Tradition" | "Carol" | "Recipe" | "Wish";
  pillar: PillarTrack["id"];
  cast: string[];
  title: string;
  notes: string;
}

export const MOMENTS: HolidayMoment[] = [
  { id: "m01", day: "d24", start: "09:30", end: "10:15", place: "Kitchen", type: "Recipe", pillar: "warmth", cast: ["mrs-claus"], title: "First batch of gingerbread", notes: "Molasses, ground ginger, cloves, and a pinch of black pepper. Chill the dough an hour so every star keeps sharp pixel edges in the oven." },
  { id: "m02", day: "d24", start: "11:00", end: "11:45", place: "Living Room", type: "Tradition", pillar: "tradition", cast: ["tinker"], title: "Hang the final ornaments", notes: "Put the handmade ones on the branches you walk past most often. Leave a tiny empty bough for next year's memory." },
  { id: "m03", day: "d24", start: "14:00", end: "14:45", place: "Porch", type: "Wish", pillar: "kindness", cast: ["winter-fox"], title: "Drop off neighbor treats", notes: "A tin of cookies, a handwritten card, and two minutes on the doorstep. Small warmth travels furthest in December." },
  { id: "m04", day: "d24", start: "16:30", end: "17:15", place: "Tree Corner", type: "Tradition", pillar: "wonder", cast: ["rudolph"], title: "Switch on the fairy lights", notes: "Turn off the ceiling lamp, press the switch, and wait three quiet seconds while the room turns pine and gold." },
  { id: "m05", day: "d24", start: "18:00", end: "19:30", place: "Dining Table", type: "Recipe", pillar: "warmth", cast: ["polar-bear", "mrs-claus"], title: "Christmas Eve cocoa & soup", notes: "Simple bread, spiced cider, dark hot chocolate topped with crushed peppermint, and no rushing between courses." },
  { id: "m06", day: "d24", start: "20:00", end: "20:45", place: "Living Room", type: "Carol", pillar: "wonder", cast: ["snow-owl"], title: "Silent Night by candlelight", notes: "Silent night, holy night, all is calm, all is bright. Hum the verse once slowly before heading to bed." },
  { id: "m07", day: "d24", start: "22:30", end: "23:15", place: "Fireplace", type: "Tradition", pillar: "kindness", cast: ["santa", "rudolph"], title: "Set out milk & carrots", notes: "One plate by the tree, one carrot for the reindeer, and the stockings lined straight along the mantel." },
  { id: "m08", day: "d25", start: "07:30", end: "08:30", place: "Tree Corner", type: "Tradition", pillar: "wonder", cast: ["santa", "tinker"], title: "Morning lights & stockings", notes: "Oranges in the toes, crinkled tissue paper, and slippers on before the kettle even finishes boiling." },
  { id: "m09", day: "d25", start: "09:00", end: "10:00", place: "Kitchen", type: "Recipe", pillar: "warmth", cast: ["gingerbread", "mrs-claus"], title: "Cinnamon roll breakfast", notes: "Warm glaze drizzled over swirling brioche while the morning sun catches the frosting on the windowpane." },
  { id: "m10", day: "d25", start: "10:30", end: "11:15", place: "Living Room", type: "Carol", pillar: "tradition", cast: ["nutcracker"], title: "We Wish You a Merry Christmas", notes: "Ring a small bell on the chorus. Extra points for enthusiastic figgy-pudding harmonies." },
  { id: "m11", day: "d25", start: "12:00", end: "12:45", place: "Porch", type: "Wish", pillar: "kindness", cast: ["santa", "winter-fox"], title: "Call someone far away", notes: "Send a voice note, share the personalized wish link from this site, and hear how their morning started." },
  { id: "m12", day: "d25", start: "13:30", end: "15:00", place: "Dining Table", type: "Recipe", pillar: "warmth", cast: ["mrs-claus", "gingerbread"], title: "The long holiday feast", notes: "Second helpings encouraged. Nobody leaves the table until the last story from this year has been told." },
  { id: "m13", day: "d25", start: "16:00", end: "16:45", place: "Garden", type: "Tradition", pillar: "wonder", cast: ["frosty", "polar-bear"], title: "Twilight winter walk", notes: "Count the lit windows down the block and let the cold air reset you for the evening." },
  { id: "m14", day: "d25", start: "19:30", end: "20:15", place: "Living Room", type: "Carol", pillar: "wonder", cast: ["rudolph", "frosty"], title: "Jingle Bells sing-along", notes: "Tap the rhythm with mugs or spoons. Try the music box chime studio on the Tree page." },
  { id: "m15", day: "d26", start: "09:30", end: "10:30", place: "Kitchen", type: "Recipe", pillar: "warmth", cast: ["mrs-claus"], title: "Leftover toast & strong tea", notes: "Everything tastes better the morning after with zero schedule and extra butter." },
  { id: "m16", day: "d26", start: "11:00", end: "12:00", place: "Living Room", type: "Wish", pillar: "kindness", cast: ["tinker", "nutcracker"], title: "Write thank-you cards", notes: "Jot three genuine lines while the memory is warm. Download a custom pixel card from the Card page." },
  { id: "m17", day: "d26", start: "14:00", end: "15:00", place: "Garden", type: "Tradition", pillar: "tradition", cast: ["snow-owl", "winter-fox"], title: "Save a quiet hour outside", notes: "Watch the fading December light and notice one thing you want to carry into the new year." },
  { id: "m18", day: "d26", start: "17:00", end: "18:00", place: "Tree Corner", type: "Wish", pillar: "warmth", cast: ["polar-bear", "santa"], title: "Blanket fort & final glow", notes: "One last evening beneath the lit pine branches before the countdown begins again for next December." },
];

export interface AdventSurprise {
  day: number;
  icon: "star" | "tree" | "heart" | "gift" | "snow" | "bell";
  title: string;
  wish: string;
}

export const ADVENT_DOORS: AdventSurprise[] = [
  { day: 1, icon: "star", title: "First light", wish: "Start December slowly. Light one candle before dinner." },
  { day: 2, icon: "snow", title: "Cold air", wish: "Step outside and take five unhurried breaths." },
  { day: 3, icon: "heart", title: "Small note", wish: "Text a friend one specific thing you appreciate about them." },
  { day: 4, icon: "bell", title: "Favorite song", wish: "Put on the carol that instantly feels like home." },
  { day: 5, icon: "gift", title: "Hidden kindness", wish: "Pay for the coffee or leave a generous tip today." },
  { day: 6, icon: "tree", title: "Evergreen", wish: "Bring a sprig of pine or cedar indoors." },
  { day: 7, icon: "star", title: "Paper star", wish: "Fold one simple star and tape it in a window." },
  { day: 8, icon: "heart", title: "Warm mug", wish: "Make tea or cocoa and drink it without checking your phone." },
  { day: 9, icon: "snow", title: "Quiet walk", wish: "Take the long route past the brightest street." },
  { day: 10, icon: "bell", title: "Memory keep", wish: "Write down one tiny good moment from this year." },
  { day: 11, icon: "gift", title: "Clear a corner", wish: "Set aside one coat or book to pass on to someone else." },
  { day: 12, icon: "tree", title: "Halfway mark", wish: "Twelve days down, twelve to go. Check the tree lights." },
  { day: 13, icon: "star", title: "Lucia glow", wish: "Brighten the darkest week with something citrus-scented." },
  { day: 14, icon: "heart", title: "Voice message", wish: "Call someone whose voice you haven't heard in a month." },
  { day: 15, icon: "snow", title: "Frost pattern", wish: "Look closely at the edges of leaves on a cold morning." },
  { day: 16, icon: "bell", title: "Bake something", wish: "Cinnamon toast counts. Fill the kitchen with spice." },
  { day: 17, icon: "gift", title: "Wrap with care", wish: "Reuse brown paper, twine, and a sprig of green." },
  { day: 18, icon: "tree", title: "Branch check", wish: "Hang a new ornament on the interactive tree." },
  { day: 19, icon: "star", title: "Early dark", wish: "Treat sunset at four as permission to rest earlier." },
  { day: 20, icon: "heart", title: "Open seat", wish: "Save space at the table for one unexpected story." },
  { day: 21, icon: "snow", title: "Winter solstice", wish: "Tonight is the longest night—every day grows brighter from here." },
  { day: 22, icon: "bell", title: "No hurry", wish: "Pick one item off your to-do list and cheerfully skip it." },
  { day: 23, icon: "gift", title: "Final ribbon", wish: "Write the card before the gift. Words stay longer." },
  { day: 24, icon: "tree", title: "Christmas Eve", wish: "Switch on every twinkling light. Tonight is magic." },
  { day: 25, icon: "star", title: "Merry Christmas!", wish: "Wishing you peace, deep warmth, and joy all through the coming year." },
];

export const UNDER_TREE_GIFTS = [
  { id: "g1", label: "Box 01", color: "#E53935", ribbon: "#F5B700", wish: "May every room you enter this winter feel warm and unhurried." },
  { id: "g2", label: "Box 02", color: "#2370E8", ribbon: "#FFFFFF", wish: "Here is to good sleep, second cups of coffee, and small wins." },
  { id: "g3", label: "Box 03", color: "#F5B700", ribbon: "#E53935", wish: "May you laugh so hard this holiday that the ornaments shake." },
  { id: "g4", label: "Box 04", color: "#A98BF7", ribbon: "#FFFFFF", wish: "Wishing you gentle endings to this year and bold beginnings in the next." },
  { id: "g5", label: "Box 05", color: "#22C98A", ribbon: "#0A0A0A", wish: "May someone surprise you with unexpected kindness before New Year's." },
];

export const DEFAULT_GIFTS: GiftItem[] = [
  { id: "gift-1", title: "Knit wool scarf", recipient: "Maya", budget: 45, category: "Warmth", status: "wrapped" },
  { id: "gift-2", title: "Brass star ornament", recipient: "Daniel", budget: 24, category: "Wonder", status: "bought" },
  { id: "gift-3", title: "Handwritten recipe book", recipient: "Mom", budget: 32, category: "Tradition", status: "wrapped" },
  { id: "gift-4", title: "Spiced hot cocoa tin", recipient: "Neighbors", budget: 18, category: "Kindness", status: "idea" },
];

export const WISH_TONES: Record<
  "heartfelt" | "short" | "playful",
  { label: string; headline: (to: string) => string; p1: string; p2: (from: string) => string }
> = {
  heartfelt: {
    label: "Heartfelt",
    headline: (to) =>
      to
        ? `Dear ${to}, wishing you a quiet, glowing Christmas full of warmth, light, and the people who make home feel easy.`
        : "Wishing you a quiet, glowing Christmas full of warmth, light, and the people who make home feel easy.",
    p1: "May the year behind you settle gently like fresh snow, keeping the good stories close and letting the rest thaw away. May your table be generous, your nights deeply restful, and your tree bright enough to chase off any winter gloom.",
    p2: (from) =>
      from
        ? `Wherever December finds you, save a warm mug and a peaceful hour for yourself. With all my warmest wishes — ${from}.`
        : "Wherever December finds you, save a warm mug and a peaceful hour for yourself. Merry Christmas and a bright new year ahead.",
  },
  short: {
    label: "Short",
    headline: (to) =>
      to
        ? `Merry Christmas, ${to}. Wishing you bright lights, warm days, and a joyful new year.`
        : "Merry Christmas. Wishing you bright lights, warm days, and a joyful new year.",
    p1: "Peace for the quiet hours, laughter around the table, and a little extra magic tucked under the tree.",
    p2: (from) =>
      from
        ? `Warmest cheers to you and yours — ${from}.`
        : "Warmest cheers to you and yours this holiday season.",
  },
  playful: {
    label: "Playful",
    headline: (to) =>
      to
        ? `Ho, ho, hello ${to}! May your cookies stay crisp, your lights stay untangled, and your presents be suspiciously great.`
        : "May your cookies stay crisp, your lights stay untangled, and your presents be suspiciously great.",
    p1: "Consider this official permission to wear wool socks all week, eat gingerbread for breakfast, and press every single button on the Christmas tree below until it sparkles.",
    p2: (from) =>
      from
        ? `Sent straight from the North Pole pixel department — ${from}.`
        : "Sent straight from the North Pole pixel department. Merry everything!",
  },
};

// 16x16 Christmas Sprite Presets for the Card Maker (palette indices: 0=ink,1=paper,2=sodium,3=blue,4=pink,5=green,6=lavender,7=red,8=gold)
export const CARD_PRESETS: Array<{ id: string; label: string; rows: string[] }> = [
  {
    id: "tree",
    label: "Tree",
    rows: [
      "1111111881111111",
      "1111118888111111",
      "1111111881111111",
      "1111111551111111",
      "1111115555111111",
      "1111157555511111",
      "1111555585551111",
      "1111155555511111",
      "1111553555551111",
      "1115555557555111",
      "1155855555555511",
      "1111555755581111",
      "1155555555555511",
      "1111111001111111",
      "1111111001111111",
      "1111110000111111",
    ],
  },
  {
    id: "gift",
    label: "Gift",
    rows: [
      "1111111111111111",
      "1111881111881111",
      "1118888118888111",
      "1111888888881111",
      "1177777887777711",
      "1177777887777711",
      "1177777887777711",
      "1117777887777111",
      "1118888888888111",
      "1117777887777111",
      "1117777887777111",
      "1117777887777111",
      "1117777887777111",
      "1117777887777111",
      "1111111111111111",
      "1111111111111111",
    ],
  },
  {
    id: "snowman",
    label: "Snowman",
    rows: [
      "1111110000111111",
      "1111110000111111",
      "1111117777111111",
      "1111000000001111",
      "1111112222111111",
      "1111120220211111",
      "1111122888211111",
      "1111112222111111",
      "1111777777771111",
      "1111122022711111",
      "1111222222711111",
      "1111222022211111",
      "1111222222211111",
      "1111222022211111",
      "1111122222111111",
      "1111111111111111",
    ],
  },
  {
    id: "star",
    label: "Star",
    rows: [
      "1111111881111111",
      "1111111881111111",
      "1111118888111111",
      "1111118888111111",
      "1111188888811111",
      "1888888888888881",
      "1188888888888811",
      "1118888888888111",
      "1111888888881111",
      "1111888888881111",
      "1118888118888111",
      "1118881111888111",
      "1188811111188811",
      "1188111111118811",
      "1111111111111111",
      "1111111111111111",
    ],
  },
  {
    id: "heart",
    label: "Heart",
    rows: [
      "1111111111111111",
      "1111111111111111",
      "1117771111777111",
      "1177777117777711",
      "1777177777777771",
      "1771777777777771",
      "1777777777777771",
      "1777777777777771",
      "1177777777777711",
      "1117777777777111",
      "1111777777771111",
      "1111177777711111",
      "1111117777111111",
      "1111111771111111",
      "1111111111111111",
      "1111111111111111",
    ],
  },
  {
    id: "wreath",
    label: "Wreath",
    rows: [
      "1111155555511111",
      "1115555555555111",
      "1155755555555511",
      "1155551111558511",
      "1555511111155551",
      "1558111111115551",
      "1555111111115551",
      "1555111111117551",
      "1555111111115551",
      "1555511111155551",
      "1155551111555511",
      "1155857777555511",
      "1115577777755111",
      "1111177117711111",
      "1111771111771111",
      "1111111111111111",
    ],
  },
];

export const ORNAMENT_TYPES = [
  { id: "bauble-red", label: "Red bauble", color: "#E53935", accent: "#FFFFFF" },
  { id: "bauble-gold", label: "Gold bauble", color: "#F5B700", accent: "#FFF6CC" },
  { id: "bauble-blue", label: "Ice bauble", color: "#2370E8", accent: "#D6EAFF" },
  { id: "bauble-pink", label: "Berry bauble", color: "#F3ACF0", accent: "#FFFFFF" },
  { id: "candy", label: "Candy cane", color: "#FFFFFF", accent: "#E53935" },
  { id: "bell", label: "Jingle bell", color: "#F5B700", accent: "#0A0A0A" },
  { id: "heart", label: "Heart", color: "#FF5A8A", accent: "#FFFFFF" },
  { id: "snow", label: "Snowflake", color: "#FFFFFF", accent: "#88CCFF" },
] as const;

export type OrnamentTypeId = (typeof ORNAMENT_TYPES)[number]["id"];

export interface TreeOrnament {
  id: string;
  row: number;
  col: number;
  type: OrnamentTypeId;
  note: string;
}

export const DEFAULT_ORNAMENTS: TreeOrnament[] = [
  { id: "o1", row: 7, col: 15, type: "bauble-gold", note: "Warm mornings" },
  { id: "o2", row: 11, col: 12, type: "bauble-red", note: "Good health" },
  { id: "o3", row: 12, col: 19, type: "snow", note: "First snowfall" },
  { id: "o4", row: 15, col: 14, type: "bell", note: "Peace & quiet" },
  { id: "o5", row: 18, col: 11, type: "candy", note: "Sweet memories" },
  { id: "o6", row: 19, col: 20, type: "bauble-blue", note: "Clear skies" },
  { id: "o7", row: 21, col: 15, type: "heart", note: "Kindness always" },
  { id: "o8", row: 24, col: 9, type: "bauble-pink", note: "Laughter with friends" },
  { id: "o9", row: 25, col: 22, type: "bauble-gold", note: "Bold new year" },
  { id: "o10", row: 27, col: 13, type: "bauble-red", note: "Full table" },
  { id: "o11", row: 28, col: 18, type: "snow", note: "Cozy nights" },
];
