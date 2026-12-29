/** The weekly challenges. Questions and answers stay on the server. */
export const TRACKS = {
  maths: { name: "Maths", line: "Number, algebra and shape" },
  science: { name: "Science", line: "Physics, chemistry and biology" },
  english: { name: "English", line: "Grammar, words and meaning" },
  social: { name: "Social Studies", line: "Ghana, people and places" },
  computing: { name: "Computing", line: "Computers, data and safety online" },
  technical: { name: "Technical skills", line: "Workshop, tools and safety" },
} as const;
export type Track = keyof typeof TRACKS;
export const TRACK_IDS = Object.keys(TRACKS) as Track[];
export const isTrack = (v: unknown): v is Track => TRACK_IDS.includes(v as Track);
