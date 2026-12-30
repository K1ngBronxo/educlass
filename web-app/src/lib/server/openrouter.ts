import { seal, unseal } from "./trial.ts";

const api = "https://openrouter.ai/api/v1";
const week = 7 * 86400000;
export type Pending = { state: string; verifier: string; exp: number };
export type Connection = { key: string; exp: number };

export function pack(context: string, value: Pending | Connection) {
  return seal(context, JSON.stringify(value));
}

export function unpack<T extends Pending | Connection>(
  context: string,
  cookie?: string,
): T | null {
  if (!cookie) return null;
  try {
    const data = JSON.parse(unseal(context, cookie));
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export function authorizationURL(
  callback: string,
  challenge: string,
  state: string,
) {
  return (
    "https://openrouter.ai/auth?" +
    new URLSearchParams({
      callback_url: callback,
      code_challenge: challenge,
      code_challenge_method: "S256",
      key_label: "EduClass Grok",
      state,
      limit: "1",
      expiration: "7-days",
    })
  );
}

const options = { cache: "no-store", redirect: "error" } as const;
export async function exchange(
  pending: Pending,
  params: URLSearchParams,
): Promise<Connection> {
  const code = params.get("code");
  if (
    !code ||
    params.has("error") ||
    pending.exp <= Date.now() ||
    params.get("state") !== pending.state
  )
    throw new Error("Invalid authorization");
  const response = await fetch(api + "/auth/keys", {
    ...options,
    method: "POST",
    signal: AbortSignal.timeout(10000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code,
      code_verifier: pending.verifier,
      code_challenge_method: "S256",
    }),
  });
  if (!response.ok) throw new Error("Exchange failed");
  const { key } = await response.json();
  if (typeof key !== "string" || !key || key.length > 512)
    throw new Error("Missing key");
  const check = await fetch(api + "/key", {
    ...options,
    headers: { Authorization: "Bearer " + key },
    signal: AbortSignal.timeout(8000),
  });
  if (!check.ok) throw new Error("Key rejected");
  const { data } = await check.json();
  const exp = Date.parse(data.expires_at);
  const now = Date.now();
  if (
    !(exp > now && exp <= now + week) ||
    typeof data.limit !== "number" ||
    !(data.limit > 0 && data.limit <= 1) ||
    data.limit_reset != null
  )
    throw new Error("Unsafe key settings");
  return { key, exp };
}

export async function askGrok(connection: Connection, question: string) {
  if (connection.exp <= Date.now()) return { status: 401 };
  const response = await fetch(api + "/chat/completions", {
    ...options,
    method: "POST",
    signal: AbortSignal.timeout(25000),
    headers: {
      Authorization: "Bearer " + connection.key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "~x-ai/grok-latest",
      max_tokens: 850,
      provider: { only: ["xai"], data_collection: "deny", zdr: true },
      messages: [
        {
          role: "system",
          content:
            "You are a study tutor. Explain the reasoning clearly in plain text. Guide learning rather than completing live exams.",
        },
        { role: "user", content: question },
      ],
    }),
  });
  if (!response.ok) return { status: response.status };
  const answer = (await response.json()).choices?.[0]?.message?.content;
  return typeof answer === "string" && answer.trim()
    ? { answer, status: 200 }
    : { status: 502 };
}
