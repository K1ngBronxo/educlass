import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** The owner account is excluded from the forced allow/trial flow and uses the shared GEMINI_API_KEY. */
export const TRIAL_EXEMPT_EMAIL = "brianbronxo000@gmail.com";

export type TrialState = "off" | "exempt" | "google_required" | "new" | "active" | "expired" | "ended";

/** Dynamic check so tests and runtime both reflect GEMINI_TRIAL without stale module caching. */
export const isBridgeOn = () => process.env.GEMINI_TRIAL === "true";

/** Off unless someone asks for it: while it is on, the shared tutor keys are ignored (except for the exempt owner) and every student needs a Google Cloud project. */
export const bridge = isBridgeOn();

/**
 * Only the verified Google sign-in for the owner account is excluded from the forced allow/trial flow.
 * Email-form sign-ins are unverified, so they never qualify.
 */
export function isTrialExempt(session: { email?: string; provider?: string } | null | undefined): boolean {
  if (!session) return false;
  return session.provider === "google" && session.email?.trim().toLowerCase() === TRIAL_EXEMPT_EMAIL;
}

function key() {
  const hex = process.env.TRIAL_SECRET || "";
  if (!/^[a-f0-9]{64}$/i.test(hex)) throw new Error("Invalid trial secret");
  return Buffer.from(hex, "hex");
}

export function seal(context: string, value: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  cipher.setAAD(Buffer.from(context));
  return Buffer.concat([iv, cipher.update(value), cipher.final(), cipher.getAuthTag()]).toString("base64url");
}

export function unseal(context: string, value: string) {
  const data = Buffer.from(value, "base64url");
  const cipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([cipher.update(data.subarray(12, -16)), cipher.final()]).toString();
}

export function trialStatus(row: { expires: number; ciphertext: string } | null): "new" | "active" | "expired" | "ended" {
  if (!row) return "new";
  if (row.expires <= Date.now()) return "expired";
  return row.ciphertext ? "active" : "ended";
}

export const requiresTrialConsent = (status: TrialState) => status === "new" || status === "google_required";

export const isTrialUnlocked = (status: TrialState) => status === "off" || status === "exempt" || status === "active";
