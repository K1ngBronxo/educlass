import { GEMINI_MODEL } from "./gemini-policy.ts";

type Model = { name?: string; supportedActions?: string[] };
type Sample = { latency?: number; retryAt: number; updated: number };
export type Task = "quick" | "deep" | "photo" | "json";

// Use Google's own generation-capable catalogue. Ignore previews and specialist
// image, audio and live models. Keep the newest member of each family first.
export function flashChoices(models: Model[]) {
  const names = new Set<string>();
  for (const model of models) {
    const name = model.name?.replace(/^models\//, "");
    if (
      name &&
      /^gemini-\d+(?:\.\d+)?-flash(?:-lite)?(?:-\d{3})?$/.test(name) &&
      model.supportedActions?.includes("generateContent")
    )
      names.add(name);
  }
  const ordered = [...names].sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
  const full = ordered.filter((n) => !n.includes("-lite"));
  const lite = ordered.filter((n) => n.includes("-lite"));
  // Alternate families so the final text fallback can use a second fast model
  // rather than two consecutive full models with similar capacity constraints.
  const routes: string[] = [];
  for (let i = 0; i < Math.max(full.length, lite.length); i++) {
    if (full[i]) routes.push(full[i]);
    if (lite[i]) routes.push(lite[i]);
  }
  return routes;
}

// Per credential, in-memory only. Cache metadata, never prompts, replies or keys.
export class FlashRouter {
  private names: string[] = [];
  private refreshAt = 0;
  private pending?: Promise<void>;
  private health = new Map<string, Sample>();

  async candidates(list: (signal: AbortSignal) => Promise<Model[]>, task: Task) {
    if (Date.now() >= this.refreshAt) {
      if (!this.pending) {
        const timeout = AbortSignal.timeout(1500);
        this.pending = list(timeout)
          .then((models) => {
            const names = flashChoices(models);
            if (names.length) this.names = names;
            this.refreshAt = Date.now() + (names.length ? 300_000 : 15_000);
          })
          .catch(() => {
            this.refreshAt = Date.now() + 15_000;
          })
          .finally(() => {
            this.pending = undefined;
          });
      }
      await this.pending;
    }
    const now = Date.now();
    const choices = this.names.length ? [...this.names] : [GEMINI_MODEL, "gemini-flash-lite-latest"];
    const lite = choices.findIndex((name) => name.includes("-lite"));
    if (task === "quick" || task === "deep") {
      if (lite > 0) choices.unshift(...choices.splice(lite, 1));
      const nextLite = choices.findIndex((name, i) => i > 1 && name.includes("-lite"));
      if (nextLite > 2) choices.splice(2, 0, ...choices.splice(nextLite, 1));
    }
    const score = (model: string) => {
      const sample = this.health.get(task + ":" + model);
      const cooling = (sample?.retryAt ?? 0) > now;
      const valid = sample && now - sample.updated < 180_000;
      const latency = valid && sample.latency !== undefined ? sample.latency : task === "quick" ? 1800 : 5000;
      const preference = choices.indexOf(model) * (task === "quick" ? 180 : 600);
      return (cooling ? 100_000 : 0) + latency + preference;
    };
    return [...choices].sort((a, b) => score(a) - score(b));
  }

  record(task: Task, name: string, latency: number | null) {
    const key = task + ":" + name;
    const now = Date.now();
    const prior = this.health.get(key);
    if (latency === null) {
      this.health.set(key, { updated: now, retryAt: now + 60_000 });
    } else {
      const last = prior?.latency;
      this.health.set(key, {
        latency: last === undefined ? latency : last * 0.6 + latency * 0.4,
        updated: now,
        retryAt: 0,
      });
    }
  }
}
