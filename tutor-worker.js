'use strict';
let cpuPromise,enginePromise;
async function run(messages,progress){
 let output;
  if(!navigator.gpu||!await navigator.gpu.requestAdapter()){
   progress('Loading the CPU tutor. The first download can take several minutes…');
   if(!cpuPromise)cpuPromise=(async()=>{const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;return pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{dtype:'q4',device:'wasm'})})().catch(e=>{cpuPromise=null;throw e});
   const generator=await cpuPromise;progress('Generating on this device…');
   const result=await generator(messages,{max_new_tokens:750,do_sample:false,return_full_text:false});
   const generated=result[0].generated_text;output=typeof generated==='string'?generated:generated.at(-1).content;
  }else{
  if(!enginePromise){
   progress('Loading the on-device tutor…');
   enginePromise=(async()=>{const mlc=await import('https://esm.run/@mlc-ai/web-llm@0.2.79');const model=mlc.prebuiltAppConfig.model_list.find(x=>x.model_id.startsWith('Qwen2.5-1.5B-Instruct-q4f32_1-MLC'));if(!model)throw Error('The configured tutor model is unavailable.');return mlc.CreateMLCEngine(model.model_id,{initProgressCallback:p=>progress(p.text)})})().catch(e=>{enginePromise=null;throw e})
  }
  const engine=await enginePromise;progress('Reading the sentence…');
  const result=await engine.chat.completions.create({messages,temperature:.2,max_tokens:850});
  output=result.choices[0].message.content
  }
 return output
}
let previous=Promise.resolve();
self.onmessage=({data})=>{previous=previous.then(async()=>{
 try{const output=await run(data.messages,text=>self.postMessage({id:data.id,progress:text}));self.postMessage({id:data.id,output})}
 catch(error){self.postMessage({id:data.id,error:error.message||'Device tutor unavailable.'})}
})}
