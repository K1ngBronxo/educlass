/**
 * A cartoon face is a short code, one letter or digit per part, so the same face
 * can be drawn anywhere from a few bytes. The server checks which parts are earned.
 */
export const PARTS = {
  skin: ["Deep", "Rich", "Warm brown", "Brown", "Chestnut", "Tan", "Golden", "Light"],
  hair: [
    "Low cut", "Short afro", "Big afro", "Twists", "Cornrows", "Box braids", "Braided bun", "Bantu knots",
    "Locs", "Two puffs", "High top", "No hair", "Headwrap", "Hijab",
  ],
  tint: ["Black", "Soft black", "Dark brown", "Auburn", "Honey", "Grey"],
  eyes: ["Bright", "Round", "Smiling", "Lashes", "Calm"],
  brows: ["Soft", "Straight", "Raised", "Thick"],
  nose: ["Round", "Wide", "Small"],
  mouth: ["Smile", "Big smile", "Grin", "Calm", "Cheeky"],
  mark: ["None", "Freckles", "Dimples", "Beauty spot", "Short beard", "Moustache"],
  glasses: ["None", "Round", "Square", "Bold", "Half frame"],
  outfit: ["White shirt and tie", "Checked uniform", "Blazer", "Polo", "House jersey", "Lab coat", "Workshop overalls", "Kente trim", "Graduation gown"],
  extra: ["None", "Stud earrings", "Hoops", "Headphones", "School cap", "Beads", "Pencil", "Graduation cap"],
  back: ["Sand", "Sky", "Mint", "Rose", "Lilac", "Clay", "Slate", "Sunrise"],
  frame: ["None", "Line", "Leaves", "Beads", "Kente", "Star", "Crown"],
} as const;
export type Part = keyof typeof PARTS;
export type Look = Record<Part, number>;
export const PART_IDS = Object.keys(PARTS) as Part[];

export interface Earned {
  /** Practice questions answered */
  answers: number;
  /** Weekly challenges finished */
  challenges: number;
}
type Need = Partial<Earned>;
export const LOCKS: Partial<Record<Part, Record<number, Need>>> = {
  outfit: { 5: { answers: 30 }, 6: { answers: 30 }, 7: { answers: 100 }, 8: { answers: 300 } },
  extra: { 5: { challenges: 1 }, 6: { answers: 20 }, 7: { answers: 300 } },
  back: { 7: { answers: 50 } },
  frame: { 1: { answers: 10 }, 2: { answers: 60 }, 3: { challenges: 1 }, 4: { challenges: 4 }, 5: { answers: 200 }, 6: { challenges: 12 } },
};

export const isEarned = (part: Part, value: number, earned: Earned) => {
  const need = LOCKS[part]?.[value];
  return !need || (earned.answers >= (need.answers ?? 0) && earned.challenges >= (need.challenges ?? 0));
};
export function howToEarn(part: Part, value: number): string {
  const need = LOCKS[part]?.[value];
  if (!need) return "";
  if (need.answers) return `Answer ${need.answers} practice questions`;
  return need.challenges === 1 ? "Finish a weekly challenge" : `Finish ${need.challenges} weekly challenges`;
}

export const writeLook = (look: Look) => PART_IDS.map((p) => look[p].toString(36)).join("");

/** Any text gives a face: a real code gives that one, anything else gives a steady face of its own. */
export function readLook(code: string | undefined, seed = ""): Look {
  if (code?.length === PART_IDS.length) {
    const look = {} as Look;
    let good = true;
    PART_IDS.forEach((p, i) => {
      const n = parseInt(code[i], 36);
      if (!(n >= 0 && n < PARTS[p].length)) good = false;
      look[p] = n;
    });
    if (good) return look;
  }
  let hash = 2166136261;
  for (const c of seed || "educlass") hash = Math.imul(hash ^ c.charCodeAt(0), 16777619) >>> 0;
  const pick = (n: number) => {
    hash = Math.imul(hash ^ (hash >>> 15), 2246822519) >>> 0;
    return (hash >>> 8) % n;
  };
  return {
    skin: pick(6), hair: pick(11), tint: pick(3), eyes: pick(3), brows: pick(3), nose: pick(3), mouth: pick(3),
    mark: 0, glasses: pick(4) ? 0 : 1, outfit: pick(5), extra: 0, back: pick(7), frame: 0,
  };
}

/** Puts back the plain choice for anything this person has not earned yet. */
export function onlyEarned(look: Look, earned: Earned): Look {
  const out = { ...look };
  for (const p of PART_IDS) if (!isEarned(p, out[p], earned)) out[p] = 0;
  return out;
}
