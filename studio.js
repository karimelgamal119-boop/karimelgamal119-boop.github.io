'use strict';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>new Date().toLocaleDateString('en-CA');
const dlg=$('#dlg');
function modal(html){dlg.querySelector('section').innerHTML=html;if(!dlg.open)dlg.showModal()}
$('#close').onclick=()=>dlg.close();
let spokenEpoch=0;
function speak(text){
 const epoch=++spokenEpoch;window.speechSynthesis?.cancel();stopBasic();
 const fallback=()=>{if(epoch===spokenEpoch)basicVoice(text,1,()=>{},()=>epoch===spokenEpoch).catch(e=>vmsg(explainError(e)))};
 if(!window.speechSynthesis||!voices().length){fallback();return}
 const line=new SpeechSynthesisUtterance(text);line.lang='en-GB';line.onerror=fallback;speechSynthesis.speak(line)
}
let s;
try{s=JSON.parse(localStorage.getItem('rts-v1')||'{}')}catch{s={}}
if(!s||typeof s!=='object')s={};s.words??=[];s.drafts??={};
function persist(){
 try{localStorage.setItem('rts-v1',JSON.stringify(s))}
 catch{$('#storage-alert').textContent='Browser storage is full or unavailable. This session’s changes could not be saved.'}
}
startStudio();
