import "server-only";
import type { VerifiedSession } from "@/lib/auth-server";

const owners = (process.env.OWNER_EMAILS ?? "").toLowerCase().split(/[\s,;]+/).filter(Boolean);

/**
 * The people who run EduClass, who check that a school is real. Only a Google sign-in counts:
 * Google has proved the address is theirs, while anyone can type any address into the email form.
 */
export const isOwner = (session: VerifiedSession | null): boolean =>
  session?.provider === "google" && owners.includes(session.email.toLowerCase());
