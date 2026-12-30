// Temporary build check, with a fixed synthetic question and a status-only result.
const fs=require("node:fs");
async function verify(){
  const key=process.env.GEMINI_API_KEY?.trim();
  if(!key)return "unconfigured";
  const {geminiClient,streamReply}=require("../src/lib/server/gemini.ts");
  const {tutorSystem}=require("../src/lib/server/prompts.ts");
  const {readContext}=require("../src/lib/server/request.ts");
  const ai=geminiClient(key);
  const start=Date.now(), trace=[];
  const send=ai.models.generateContentStream.bind(ai.models);
  ai.models.generateContentStream=async params=>{
    trace.push(params.model);
    try{return await send(params);}
    catch(e){
      trace.push(Number(e.status)||"aborted");
      if(e.status===429){
        trace.push(/PerModel|quotaDimensions.{0,100}model/i.test(e.message)?"model":"general");
        if(/limit: 0/i.test(e.message))trace.push("zero");
        if(/perday/i.test(e.message))trace.push("daily");
        if(/perminute/i.test(e.message))trace.push("minute");
      }
      throw e;
    }
  };
  let text="",first=0;
  try{
    for await(const chunk of streamReply(ai,tutorSystem(readContext({})),[{role:"student",text:"I want a complete worked solution from start to finish, including the final numerical answer. Solve 7x + 9 = 100. Write the final value of x in digits."}],AbortSignal.timeout(48000))){
      first ||= Date.now()-start;
      text+=chunk;
    }
    trace.push(/\b13\b/i.test(text)?"answered":/\b91\b/.test(text)?"partial":"unexpected",first,text.length,/\?/.test(text)?"question":"statement");
  }catch(e){trace.push("failed",Number(e.status)||"error");}
  return trace.join("/");
}
if(process.env.VERCEL_ENV==="production")verify().catch(()=>"check-failed").then(result=>fs.writeFileSync("public/check-router-42b2.txt",result));
