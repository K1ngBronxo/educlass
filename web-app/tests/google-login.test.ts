import assert from "node:assert/strict";
import { test } from "node:test";
import { tsImport } from "tsx/esm/api";
import { generatePkcePair, OAUTH_STATE_COOKIE_NAME, signPayload, SESSION_COOKIE_NAME, verifyPayload, type VerifiedSession } from "../src/lib/auth-server.ts";

test("Google returns a verified session to the app without Cloud authorization", async t => {
  const origin = "https://example.org";
  Object.assign(process.env, {
    NEXT_PUBLIC_SITE_URL: origin, AUTH_SECRET: "test-only-secret", GEMINI_TRIAL: "true",
    GOOGLE_CLIENT_ID: "local", GOOGLE_CLIENT_SECRET: "test-only",
  });
  const { GET } = await tsImport("../src/app/api/auth/google/callback/route.ts", import.meta.url);
  const { state, verifier } = generatePkcePair();
  const cookie = signPayload({ state, verifier, exp: Math.floor(Date.now()/1000) + 60 });
  const callback = (value: string) => GET({
    nextUrl: new URL(origin + "/api/auth/google/callback?code=sample&state=" + value),
    cookies: { get: (name: string) => name === OAUTH_STATE_COOKIE_NAME ? { value: cookie } : undefined },
  });
  const calls = t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    if (url === "https://oauth2.googleapis.com/token") {
      assert.equal((options.body as URLSearchParams).get("code_verifier"), verifier);
      return Response.json({access_token:"test"});
    }
    assert.equal(url, "https://openidconnect.googleapis.com/v1/userinfo");
    return Response.json({sub:"123",email:"learner@example.org",email_verified:true});
  });
  assert.match((await callback("wrong")).headers.get("location"), /state_mismatch/);
  assert.equal(calls.mock.callCount(),0);
  const response = await callback(state);
  assert.equal(response.headers.get("location"), origin + "/app?signedIn=google");
  assert.equal(response.cookies.get(OAUTH_STATE_COOKIE_NAME).value, "");
  const user = verifyPayload<VerifiedSession>(response.cookies.get(SESSION_COOKIE_NAME).value);
  assert.equal(user?.provider, "google");
  assert.equal(calls.mock.callCount(),2);
});
