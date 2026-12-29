import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** Off unless someone asks for it: while it is on, the shared tutor keys are ignored and every student needs a Google Cloud project. */
export const bridge = process.env.GEMINI_TRIAL === "true";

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

export function trialStatus(row: { expires: number; ciphertext: string } | null) {
  if (!row) return "new";
  if (row.expires <= Date.now()) return "expired";
  return row.ciphertext ? "active" : "ended";
}
