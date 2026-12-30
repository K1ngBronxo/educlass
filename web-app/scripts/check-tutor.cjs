const fs = require("node:fs");
async function check(){
 const key=process.env.GEMINI_API_KEY?.trim();
 if(!key)return "unconfigured";
 const {GoogleGenAI}=require("@google/genai");
 const {newestFlash}=require("../src/lib/server/gemini-policy.ts");
 const ai=new GoogleGenAI({apiKey:key,apiVersion:"v1beta"});
 const list=await ai.models.list({config:{pageSize:1000,abortSignal:AbortSignal.timeout(8000)}});
 const all=[];
 for await (const item of list)all.push(item);
 const model=newestFlash(all);
 if(!model)return "missing";
 try{
   const result=await ai.interactions.create({api_version:"v1beta",model,store:false,stream:false,
     input:"What is the capital of Ghana? Answer in one word.",system_instruction:"You are a concise tutor for Ghanaian students.",
     generation_config:{thinking_level:"low",max_output_tokens:512}},{maxRetries:0,signal:AbortSignal.timeout(40000)});
   return /accra/i.test(result.output_text)?"answered":result.output_text?"has-text":"empty";
 }catch(e){
   return [Number(e.status)||"interrupted",/high demand|overload/i.test(e.message)?"capacity":/thinking/i.test(e.message)?"thinking":"other"].join("/");
 }
}
if(process.env.VERCEL_ENV==="production")check().catch(()=>"check-failed").then(result=>fs.writeFileSync("public/tutor-check-592a7c.txt",result));
