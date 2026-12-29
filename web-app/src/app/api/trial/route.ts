import { NextRequest, NextResponse } from "next/server";
import {
  deriveDeterministicUid,
  generatePkcePair,
  getGoogleOAuthConfig,
  readVerifiedSession,
  signPayload,
  verifyPayload,
} from "@/lib/auth-server";
import { allow, changeTrial, dbReady, trial } from "@/lib/server/db";
import { bridge, seal, trialStatus, unseal } from "@/lib/server/trial";
import { projects, provision } from "@/lib/server/cloud";
import { model } from "@/lib/server/gemini";

export const maxDuration = 60;
const path = "/api/trial";
const options = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path,
  maxAge: 300,
};
const json = (data: object, status = 200) =>
  NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (message: string) => json({ error: message }, 400);
type State = { uid: string; verifier: string; state: string; exp: number };

async function handle(req: NextRequest) {
  const session = readVerifiedSession(req);
  if (!bridge || !session || session.provider !== "google") return json({}, 403);
  const { uid } = session;
  const cfg = getGoogleOAuthConfig(req);
  if (!dbReady || !cfg.configured || !process.env.NEXT_PUBLIC_SITE_URL || !process.env.AUTH_SECRET)
    return error("Trial setup is unavailable. Contact Educlass.");
  const redirect_uri = cfg.origin + path;
  const params = req.nextUrl.searchParams;
  if (req.method === "GET" && (params.has("code") || params.has("error"))) {
    const finish = (result: string) => {
      const res = NextResponse.redirect(cfg.origin + "/app/you?trial=" + result);
      res.cookies.set("trial_state", "", { ...options, maxAge: 0 });
      res.cookies.set("trial_access", "", { ...options, maxAge: 0 });
      return res;
    };
    const stored = verifyPayload<State>(req.cookies.get("trial_state")?.value);
    if (
      !stored ||
      stored.uid !== uid ||
      stored.exp <= Date.now() ||
      stored.state !== params.get("state") ||
      !params.get("code")
    )
      return finish("cancelled");
    try {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        body: new URLSearchParams({
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          redirect_uri,
          code: params.get("code")!,
          code_verifier: stored.verifier,
          grant_type: "authorization_code",
        }),
      });
      const { access_token } = await response.json();
      if (!access_token) return finish("cancelled");
      const user = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: "Bearer " + access_token },
        cache: "no-store",
      });
      const { sub } = await user.json();
      if (!sub || deriveDeterministicUid("google", sub) !== uid) return finish("account");
      const res = finish("select");
      res.cookies.set(
        "trial_access",
        seal("oauth:" + uid, JSON.stringify({ token: access_token, exp: Date.now() + 300000 })),
        options,
      );
      return res;
    } catch {
      return finish("cancelled");
    }
  }
  const row = await trial(uid);
  const status = trialStatus(row);
  if (req.method === "GET") return json({ status, expires: row?.expires });
  if (req.headers.get("origin") !== cfg.origin || req.headers.get("content-type") !== "application/json")
    return json({}, 403);
  const { action, number } = await req.json();
  if (action === "end") {
    await changeTrial(uid, "");
    return json({ status: "ended" });
  }
  if (row || !(await allow("trial:" + uid, 20, 600000)))
    return error("Refresh to check your trial or try again later.");
  if (action === "start") {
    seal(uid, "check");
    const { verifier, challenge, state } = generatePkcePair();
    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri,
      response_type: "code",
      scope: "openid https://www.googleapis.com/auth/cloud-platform",
      login_hint: session.email,
      prompt: "consent",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();
    const res = json({ url: url.href });
    res.cookies.set("trial_state", signPayload({ uid, verifier, state, exp: Date.now() + 300000 }), options);
    return res;
  }
  const cookie = req.cookies.get("trial_access")?.value;
  const grant = cookie && JSON.parse(unseal("oauth:" + uid, cookie));
  if (!grant || grant.exp <= Date.now()) return error("Approval expired. Connect Google again.");
  if (action === "list") return json({ projects: await projects(grant.token) });
  if (action !== "create" || typeof number !== "string" || !/^\d+$/.test(number)) return error("Choose a project.");
  const ok = await provision(grant.token, number, model(), (key) => changeTrial(uid, seal(uid, key)));
  if (!ok)
    return error("Choose a project with billing off and Gemini enabled. Check your key permissions and model access.");
  const res = json({ status: "active", expires: (await trial(uid))?.expires });
  res.cookies.set("trial_access", "", { ...options, maxAge: 0 });
  return res;
}

export async function GET(req: NextRequest) {
  try {
    return await handle(req);
  } catch {
    return error(
      "Google setup failed. Check Cloud permissions and remove any unused Educlass key in Google Cloud before retrying.",
    );
  }
}
export const POST = GET;
