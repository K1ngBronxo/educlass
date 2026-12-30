// Temporary production build smoke test. No callable endpoint or access to user data.
const fs = require("node:fs");
const trace=[];
async function check() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return "unconfigured";
  const {GoogleGenAI}=require("@google/genai");
  const {streamReply}=require("../src/lib/server/gemini.ts");
  const {tutorSystem}=require("../src/lib/server/prompts.ts");
  const {readContext}=require("../src/lib/server/request.ts");
  const ai=new GoogleGenAI({apiKey:key,apiVersion:"v1beta"});
  const system=tutorSystem(readContext({}));
  for(const method of ["generateContentStream","generateContent"]) {
    const original=ai.models[method].bind(ai.models);
    ai.models[method]=async params=>{
      trace.push(method==="generateContent"?"reply":"stream");
      try{return await original(params)}
      catch(e){
        const message=String(e.message);
        trace.push(Number(e.status)||"interrupted");
        if (/user location is not supported/i.test(message)) trace.push("unsupported");
        if (/high demand|overload/i.test(message)) trace.push("capacity");
        if (/perday/i.test(message)) trace.push("daily");
        if (/perminute/i.test(message)) trace.push("minute");
        if (/thinking/i.test(message)) trace.push("thinking");
        throw e;
      }
    };
  }
  let output="";
  try {
    for await(const chunk of streamReply(ai,system,[{role:"student",text:"What is the capital of Ghana? Please answer in one word."}],AbortSignal.timeout(50000))) output+=chunk;
    return /accra/i.test(output) ? "answered" : output.trim() ? "has-text" : "empty";
  } catch (err) {
    if (err.status===429) return /zero quota/i.test(err.message) ? "zero" : /daily quota/i.test(err.message) ? "daily" : "limited";
    if (err.status===503 && /model/i.test(err.message)) return "model";
    return [400,403,502,503,504].includes(err.status) ? String(err.status) : "failed";
  }
}
if (process.env.VERCEL_ENV==="production") {
  check().catch(()=>"check-failed").then(result=>fs.writeFileSync("public/tutor-check-592a7c.txt",[...trace,result].join("/")));
}
