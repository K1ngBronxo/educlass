import { GEMINI_MODEL, newestFlash } from "./gemini-policy.ts";

const keys = "https://apikeys.googleapis.com/v2/";
const service = "generativelanguage.googleapis.com";

const API_LABELS: Record<string, string> = {
  "cloudresourcemanager.googleapis.com": "Cloud Resource Manager API",
  "cloudbilling.googleapis.com": "Cloud Billing API",
  "serviceusage.googleapis.com": "Service Usage API",
  "apikeys.googleapis.com": "API Keys API",
  "generativelanguage.googleapis.com": "Generative Language (Gemini) API",
};

export class CloudError extends Error {
  readonly step: string;
  readonly status: number;
  readonly reason: string;
  readonly api: string;

  constructor(message: string, step: string, status: number, reason = "", api = "") {
    super(message);
    this.step = step;
    this.status = status;
    this.reason = reason;
    this.api = api;
  }
}

function labelFor(api: string) {
  return API_LABELS[api] ? `${API_LABELS[api]} (${api})` : api || "Google Cloud API";
}

function inferApi(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

async function google(token: string, url: string, init: RequestInit = {}, step = "Google Cloud request") {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    });
  } catch (err) {
    const name = (err as Error)?.name || "";
    if (name === "TimeoutError" || name === "AbortError") {
      throw new CloudError("Google Cloud took too long to respond while " + step + ". Please tap Allow again.", step, 504, "TIMEOUT", inferApi(url));
    }
    throw new CloudError("Could not reach Google Cloud while " + step + ". Please try again.", step, 502, "NETWORK", inferApi(url));
  }
  if (res.ok) return res.json();

  const body = (await res.json().catch(() => null)) as {
    error?: {
      status?: string;
      message?: string;
      details?: Array<{ reason?: string; metadata?: { service?: string } }>;
    };
  } | null;
  const errInfo = body?.error?.details?.find((d) => d.reason);
  const reason = errInfo?.reason || body?.error?.status || "";
  const api = errInfo?.metadata?.service || inferApi(url);
  const rawMessage = body?.error?.message || "";
  console.error("Trial Google Cloud error:", { step, status: res.status, reason, api, rawMessage: rawMessage.slice(0, 240) });

  if (res.status === 401) {
    throw new CloudError("Google approval expired. Tap Allow again.", step, 401, reason, api);
  }
  if (
    reason === "SERVICE_DISABLED" ||
    reason === "ACCESS_TOKEN_SCOPE_INSUFFICIENT" ||
    /has not been used in project|is disabled/i.test(rawMessage)
  ) {
    if (reason === "ACCESS_TOKEN_SCOPE_INSUFFICIENT") {
      throw new CloudError(
        "Google Cloud permission was not granted. Tap Allow and check the Cloud permission box on Google's screen.",
        step,
        403,
        reason,
        api,
      );
    }
    throw new CloudError(
      `${labelFor(api)} is disabled. Enable it in Google Cloud Console on the OAuth project (and your project) and try again.`,
      step,
      403,
      "SERVICE_DISABLED",
      api,
    );
  }
  if (res.status === 403) {
    throw new CloudError(
      `Google Cloud denied permission while ${step}. Make sure ${labelFor(api)} is enabled and you own the project.`,
      step,
      403,
      reason,
      api,
    );
  }
  throw new CloudError(`Google Cloud failed while ${step} (HTTP ${res.status}). Please try again.`, step, res.status, reason, api);
}

export async function projects(token: string) {
  const result = await google(
    token,
    "https://cloudresourcemanager.googleapis.com/v3/projects:search?query=state%3AACTIVE&pageSize=100",
    {},
    "listing your Google Cloud projects",
  );
  return (result.projects || []).map((p: { name: string; projectId: string }) => ({
    number: p.name.split("/")[1],
    id: p.projectId,
  }));
}

export async function eligible(token: string, number: string) {
  if (!/^\d+$/.test(number)) return false;
  const [billing, api] = await Promise.all([
    google(token, "https://cloudbilling.googleapis.com/v1/projects/" + number + "/billingInfo", {}, "checking project billing"),
    google(token, "https://serviceusage.googleapis.com/v1/projects/" + number + "/services/" + service, {}, "checking Gemini API status"),
  ]);
  // Proto3 REST responses omit billingEnabled when false, so accept false or omitted when project metadata is present.
  const billingOff =
    (billing.billingEnabled === false || (billing.billingEnabled === undefined && Boolean(billing.name || billing.projectId))) &&
    !billing.billingAccountName;
  return billingOff && api.state === "ENABLED";
}

export async function provision(token: string, number: string, model: string, save: (key: string) => Promise<boolean>) {
  if (!(await eligible(token, number))) return false;
  const parent = "projects/" + number + "/locations/global/keys";
  let op = await google(
    token,
    keys + parent,
    {
      method: "POST",
      body: JSON.stringify({ displayName: "Educlass seven-day trial", restrictions: { apiTargets: [{ service }] } }),
    },
    "creating a Gemini-only API key",
  );
  for (let i = 0; !op.done && i < 16; i++) {
    if (!/^operations\/[\w.-]+$/.test(op.name)) throw new Error("Invalid operation");
    await new Promise((resolve) => setTimeout(resolve, 800));
    op = await google(token, keys + op.name, {}, "waiting for API key creation");
  }
  const name = op.response?.name;
  if (!name?.startsWith(parent + "/")) throw new Error("Key creation incomplete");
  let saved = false;
  try {
    const key = op.response.keyString || (await google(token, keys + name + "/keyString", {}, "reading the new API key")).keyString;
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
      if (check.status === 404) {
        if (model !== GEMINI_MODEL) break;
        const options = {
          headers: { "x-goog-api-key": key },
          cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
        } as const;
        const base = "https://" + service + "/v1beta/models";
        const list = await fetch(base + "?pageSize=1000", options);
        if (!list.ok) break;
        const resolved = newestFlash((await list.json()).models ?? []);
        if (!resolved || !(await fetch(base + "/" + resolved, options)).ok) break;
        saved = await save(key);
        return saved;
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    return false;
  } finally {
    if (!saved) await google(token, keys + name, { method: "DELETE" }, "rolling back unused API key").catch(() => {});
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

  let disabledErr: CloudError | null = null;
  const checked = await Promise.all(
    list.slice(0, 10).map(async (p) => {
      try {
        return (await eligible(token, p.number)) ? p : null;
      } catch (err) {
        if (err instanceof CloudError && err.reason === "SERVICE_DISABLED" && !disabledErr) {
          disabledErr = err;
        }
        return null;
      }
    }),
  );
  const ready = checked.filter((p): p is CloudProject => p !== null);
  if (!ready.length && disabledErr) throw disabledErr;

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
