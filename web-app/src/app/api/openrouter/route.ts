import { NextRequest, NextResponse } from "next/server";
import { generatePkcePair, readVerifiedSession } from "@/lib/auth-server";
import { allow, dbReady, pullRecords, stillOpen } from "@/lib/server/db";
import { requireStudent, errorResponse } from "@/lib/server/request";
import {
  askGrok,
  authorizationURL,
  exchange,
  pack,
  unpack,
  type Connection,
  type Pending,
} from "@/lib/server/openrouter";

export const maxDuration = 35;
const path = "/api/openrouter";
const cookies = {
  path,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
} as const;
const headers = {
  "Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
};
const json = (body: object, status = 200) =>
  NextResponse.json(body, { status, headers });
const fail = (error: string, status = 400) => json({ error }, status);

async function handle(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (session?.provider !== "google")
    return fail("Sign in with Google first.", 401);
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const scope = session.uid + ":" + (session.sid ?? session.iat);
  const pending = "or:pending:" + scope;
  const access = "or:access:" + scope;
  const connection = unpack<Connection>(
    access,
    req.cookies.get("or_connection")?.value,
  );
  const params = req.nextUrl.searchParams;
  if (req.method === "GET" && !params.size)
    return json({ expires: connection?.exp ?? null });
  if (!origin || !process.env.TRIAL_SECRET || !process.env.AUTH_SECRET)
    return fail("OpenRouter connections are unavailable.", 503);
  if (req.method === "GET") {
    const finish = (result: string) => {
      const res = NextResponse.redirect(origin + "/app/tutor?grok=" + result, {
        status: 303,
        headers,
      });
      res.cookies.set("or_pending", "", { ...cookies, maxAge: 0 });
      return res;
    };
    const saved = unpack<Pending>(
      pending,
      req.cookies.get("or_pending")?.value,
    );
    if (
      !saved ||
      !params.get("code") ||
      params.get("state") !== saved.state ||
      params.has("error") ||
      connection
    )
      return finish("cancelled");
    try {
      if (!(await stillOpen(session))) return finish("cancelled");
      const linked = await exchange(saved, params);
      const res = finish("connected");
      res.cookies.set("or_connection", pack(access, linked), {
        ...cookies,
        expires: new Date(linked.exp),
      });
      return res;
    } catch {
      return finish("failed");
    }
  }
  if (
    req.headers.get("origin") !== origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return fail("Invalid origin.", 403);
  const body = await req.json().catch(() => null);
  if (body?.action === "disconnect") {
    const res = json({ expires: null });
    for (const name of ["or_pending", "or_connection"])
      res.cookies.set(name, "", { ...cookies, maxAge: 0 });
    return res;
  }
  if (body?.action === "start") {
    if (body.adultConsent !== true || connection)
      return fail("Confirm eligibility before connecting.", 403);
    if (!(await stillOpen(session))) return fail("Sign in again.", 401);
    if (!(await allow("or:start:" + session.uid, 6, 600000)))
      return fail("Try again in ten minutes.", 429);
    // Check the synced age once at consent. Never forward the profile to OpenRouter.
    if (dbReady) {
      const [profile] = await pullRecords(session.uid, 0, "profile:me");
      if (!profile || profile.deleted) return fail("Sync your study profile before connecting.", 403);
      const age = JSON.parse(profile.data).age;
      if (age != null && (!Number.isInteger(age) || age < 18 || age > 100))
        return fail("OpenRouter is for adults only.", 403);
    }
    const { verifier, challenge, state } = generatePkcePair();
    const res = json({
      url: authorizationURL(origin + path, challenge, state),
    });
    res.cookies.set(
      "or_pending",
      pack(pending, { verifier, state, exp: Date.now() + 300000 }),
      { ...cookies, maxAge: 300 },
    );
    return res;
  }
  const question =
    typeof body?.question === "string" ? body.question.trim() : "";
  if (body?.action !== "askGrok" || !question || question.length > 2000)
    return fail("Enter a question up to 2,000 characters.");
  if (!connection) return fail("Reconnect OpenRouter before asking Grok.", 401);
  await requireStudent(req);
  const result = await askGrok(connection, question);
  if (result.answer) return json({ answer: result.answer });
  if (result.status === 401 || result.status === 403) {
    const res = fail(
      "OpenRouter denied access. Check your key and permissions.",
      403,
    );
    if (result.status === 401)
      res.cookies.set("or_connection", "", { ...cookies, maxAge: 0 });
    return res;
  }
  if (result.status === 402)
    return fail("Check your OpenRouter credit balance and key limit.", 402);
  if (result.status === 429)
    return fail("Grok is busy. Try again shortly.", 429);
  return fail("Grok couldn’t answer. Your question is still here.", 502);
}

async function route(req: NextRequest) {
  try {
    return await handle(req);
  } catch (err) {
    return errorResponse(err);
  }
}
export { route as GET, route as POST };
