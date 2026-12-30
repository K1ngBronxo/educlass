// Temporary production build smoke test. Fixed synthetic prompt, public status codes only.
const fs = require("node:fs");
async function check() {
  const key=process.env.GEMINI_API_KEY?.trim();
  if (!key) return "unconfigured";
  const {newestFlash, GEMINI_MODEL}=require("../src/lib/server/gemini-policy.ts");
  const {tutorSystem}=require("../src/lib/server/prompts.ts");
  const {readContext}=require("../src/lib/server/request.ts");
  const system=tutorSystem(readContext({}));
  const base="https://generativelanguage.googleapis.com/v1beta/models";
  const headers={"x-goog-api-key":key,"Content-Type":"application/json"};
  let latest;
  async function test(model) {
    try {
      const r=await fetch(base+(model?"/"+model+":generateContent":"?pageSize=1000"),{
        headers,redirect:"error",signal:AbortSignal.timeout(model?25000:6000),
        method:model?"POST":"GET",
        body:model?JSON.stringify({contents:[{role:"user",parts:[{text:"What is the capital of Ghana? Answer in one word."}]}],
          systemInstruction:{parts:[{text:system}]},generationConfig:{maxOutputTokens:512,thinkingConfig:{thinkingLevel:"MINIMAL"}}}):undefined,
      });
      const data=await r.json();
      if (!r.ok) {
        const d=JSON.stringify(data.error);
        if (/limit["']?\s*[:=]\s*["']?0\b/i.test(d))return "zero";
        if (/API_KEY_INVALID|API key not valid/i.test(d))return "invalid";
        if (/thinking/i.test(d))return "thinking";
        if (/location/i.test(d))return "region";
        return String(r.status);
      }
      if (!model) { latest=newestFlash(data.models);return latest||"none"; }
      return data.candidates?.[0]?.content?.parts?.some(p=>/accra/i.test(p.text))?"answered":"empty";
    } catch(e){return e.name==="TimeoutError"?"timeout":"network"}
  }
  const [list,alias]=await Promise.all([test(),test(GEMINI_MODEL)]);
  const stable=latest && ["timeout","500","502","503","504","404","empty"].includes(alias) ? await test(latest):"skip";
  return [list,alias,stable].join("/");
}
if(process.env.VERCEL_ENV==="production")check().catch(()=>"check-failed").then(result=>fs.writeFileSync("public/tutor-check-592a7c.txt",result));
