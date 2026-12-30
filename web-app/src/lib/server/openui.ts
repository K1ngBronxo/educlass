import "server-only";
import { generateSystemPrompt, type LibrarySpec } from "@openuidev/lang-core";
import library from "@/lib/openui.spec.json";
import { promptOptions } from "@/lib/prompt-options";

const LAYOUT = generateSystemPrompt({ library: library as LibrarySpec, promptOptions });

export const visualInstructions = (system: string) => `${LAYOUT}\n\n${system}`;
