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
