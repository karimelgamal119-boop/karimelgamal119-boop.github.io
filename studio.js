'use strict';
const $=selector=>document.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=()=>new Date().toLocaleDateString('en-CA');
const dlg=$('#dlg');
function modal(html){dlg.querySelector('section').innerHTML=html;dlg.showModal()}
$('#close').onclick=()=>dlg.close();
function speak(text){
 if(!window.speechSynthesis){vmsg('This browser does not support spoken playback.');return}
 speechSynthesis.cancel();
 const line=new SpeechSynthesisUtterance(text);
 line.lang='en-GB';speechSynthesis.speak(line)
}
let s;
try{s=JSON.parse(localStorage.getItem('rts-v1')||'{}')}catch{s={}}
s.words??=[];s.drafts??={};
function persist(){
 try{localStorage.setItem('rts-v1',JSON.stringify(s))}
 catch{$('#storage-alert').textContent='Browser storage is full or unavailable. This session’s changes could not be saved.'}
}
if(vd().id)$('#video-url').value='https://www.youtube.com/watch?v='+vd().id;
bindVideo();
