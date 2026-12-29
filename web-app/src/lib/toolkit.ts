export const names = {
  calc: "Calculator",
  graph: "Graph plotter",
  lab: "Science lab",
  units: "Unit converter",
  board: "Whiteboard",
  map: "Mind map",
  pdf: "PDF studio",
  read: "Read aloud",
  timer: "Focus timer",
  sound: "Soundscapes",
};
export type Tool = keyof typeof names;
export const isTool = (id: string): id is Tool => Object.hasOwn(names, id);

// A2UI v0.9 custom catalog. Only one local component can be requested.
export function toolSurface(tool: Tool, seed = "") {
  const surfaceId = "study-" + tool;
  return [
    { version: "v0.9", createSurface: { surfaceId, catalogId: "urn:educlass:study:v1" } },
    {
      version: "v0.9",
      updateComponents: {
        surfaceId,
        components: [
          { id: "root", component: "StudyCard", tool, seed: seed.slice(0, tool === "read" ? 200000 : 4000) },
        ],
      },
    },
  ] as const;
}

export function pages(input: string, count: number) {
  if (!input.trim()) return Array.from({ length: count }, (_, i) => i);
  const selected = new Set<number>();
  for (const part of input.split(",")) {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) return null;
    const first = Number(match[1]),
      last = Number(match[2] ?? first);
    if (first < 1 || last < first || last > count) return null;
    for (let i = first; i <= last; i++) selected.add(i - 1);
  }
  return [...selected];
}

// The chat can also receive a complete two-message A2UI surface directly.
// Reject other catalogs, arbitrary components and cross-surface updates.
export function readSurface(text: string) {
  if (text.length > 30000 || !text.trimStart().startsWith("[")) return null;
  try {
    const messages = JSON.parse(text);
    if (!Array.isArray(messages) || messages.length !== 2) return null;
    const [first, second] = messages;
    const create = first?.createSurface,
      update = second?.updateComponents;
    if (
      first?.version !== "v0.9" ||
      second?.version !== "v0.9" ||
      create?.catalogId !== "urn:educlass:study:v1" ||
      typeof create.surfaceId !== "string" ||
      !create.surfaceId ||
      create.surfaceId !== update?.surfaceId ||
      !Array.isArray(update.components) ||
      update.components.length !== 1
    )
      return null;
    const card = update.components[0];
    if (
      card?.id !== "root" ||
      card.component !== "StudyCard" ||
      typeof card.tool !== "string" ||
      !isTool(card.tool) ||
      typeof card.seed !== "string"
    )
      return null;
    return toolSurface(card.tool, card.seed);
  } catch {
    return null;
  }
}
