const keys = "https://apikeys.googleapis.com/v2/";
const service = "generativelanguage.googleapis.com";

async function google(token: string, url: string, init: RequestInit = {}) {
  const res = await fetch(url, {
    ...init,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error("Google Cloud request failed");
  return res.json();
}

export async function projects(token: string) {
  const result = await google(
    token,
    "https://cloudresourcemanager.googleapis.com/v3/projects:search?query=state%3AACTIVE&pageSize=100",
  );
  return (result.projects || []).map((p: { name: string; projectId: string }) => ({
    number: p.name.split("/")[1],
    id: p.projectId,
  }));
}

export async function eligible(token: string, number: string) {
  if (!/^\d+$/.test(number)) return false;
  const [billing, api] = await Promise.all([
    google(token, "https://cloudbilling.googleapis.com/v1/projects/" + number + "/billingInfo"),
    google(token, "https://serviceusage.googleapis.com/v1/projects/" + number + "/services/" + service),
  ]);
  return billing.billingEnabled === false && !billing.billingAccountName && api.state === "ENABLED";
}

export async function provision(token: string, number: string, model: string, save: (key: string) => Promise<boolean>) {
  if (!(await eligible(token, number))) return false;
  const parent = "projects/" + number + "/locations/global/keys";
  let op = await google(token, keys + parent, {
    method: "POST",
    body: JSON.stringify({ displayName: "Educlass seven-day trial", restrictions: { apiTargets: [{ service }] } }),
  });
  for (let i = 0; !op.done && i < 16; i++) {
    if (!/^operations\/[\w.-]+$/.test(op.name)) throw new Error("Invalid operation");
    await new Promise((resolve) => setTimeout(resolve, 800));
    op = await google(token, keys + op.name);
  }
  const name = op.response?.name;
  if (!name?.startsWith(parent + "/")) throw new Error("Key creation incomplete");
  let saved = false;
  try {
    const key = op.response.keyString || (await google(token, keys + name + "/keyString")).keyString;
    if (!key) return false;
    for (let i = 0; i < 4; i++) {
      const check = await fetch(
        "https://" + service + "/v1beta/models/" + encodeURIComponent(model.replace(/^models\//, "")),
        {
          headers: { "x-goog-api-key": key },
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(5000),
        },
      );
      if (check.ok) {
        saved = await save(key);
        return saved;
      }
      if (check.status === 404) break;
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    return false;
  } finally {
    if (!saved) await google(token, keys + name, { method: "DELETE" }).catch(() => {});
  }
}

export interface CloudProject {
  number: string;
  id: string;
}

/**
 * Lists the user's active Google Cloud projects and automatically provisions a Gemini-only key
 * when there is a single project or a single eligible project (billing off + Gemini API enabled).
 * Falls back to returning the candidate projects for selection when multiple projects are eligible.
 */
export async function autoProvision(
  token: string,
  model: string,
  save: (key: string) => Promise<boolean>,
): Promise<{ provisioned: true; project: CloudProject; projects: CloudProject[] } | { provisioned: false; projects: CloudProject[]; reason?: string }> {
  const list: CloudProject[] = await projects(token);
  if (!list.length) return { provisioned: false, projects: [] };

  if (list.length === 1) {
    const ok = await provision(token, list[0].number, model, save);
    if (ok) return { provisioned: true, project: list[0], projects: list };
    return {
      provisioned: false,
      projects: list,
      reason: "Your Google Cloud project needs billing off and the Gemini API enabled before Educlass can create a key.",
    };
  }

  const checked = await Promise.all(
    list.slice(0, 10).map(async (p) => ((await eligible(token, p.number).catch(() => false)) ? p : null)),
  );
  const ready = checked.filter((p): p is CloudProject => p !== null);

  if (ready.length === 1) {
    const ok = await provision(token, ready[0].number, model, save);
    if (ok) return { provisioned: true, project: ready[0], projects: list };
    return {
      provisioned: false,
      projects: ready,
      reason: "Could not verify a Gemini key in your project. Check key permissions and model access.",
    };
  }

  return { provisioned: false, projects: ready.length > 1 ? ready : list };
}
