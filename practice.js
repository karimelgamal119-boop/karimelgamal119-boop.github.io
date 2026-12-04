'use strict';
const lab = $('#practice');
const panels = ['Speaking Lab','AI Conversation','Shadowing Lab','AI Reader','Writing Studio','Learning Progress','Connection'];
const slug = name => name.toLowerCase().replaceAll(' ','-');
$('#study-nav').innerHTML = [['YouTube Learning','youtube'],['Discover Vocabulary','discover'],['Vocabulary Bank','saved-video'],...panels.map(n=>[n,slug(n)])].map(([name,id])=>'<a href="#'+id+'">'+esc(name)+'</a>').join('');
const profile = s.drafts.practice ||= {level:'B1',sessions:[]};
const sessions = profile.sessions;
const serverOrigin = () => localStorage.getItem('rts-service')||'';
function practiceAIConfigured(){return Boolean(serverOrigin() && sessionStorage.getItem('rts-access'))}
async function privateAPI(route,body,method){
 const res=await fetch(serverOrigin()+route,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionStorage.getItem('rts-access')},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(125000),credentials:'omit',redirect:'error'});
 const data=await res.json();if(!res.ok)throw Error(typeof data.detail==='string'?data.detail:'Service unavailable ('+res.status+')');return data
}
function controls(items){return '<div class="tools">'+items.join('')+'</div>'}
function btn(id,label){return '<button type="button" id="'+id+'">'+label+'</button>'}
function choice(id,label,values){return '<label>'+label+'<select id="'+id+'">'+values.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select></label>'}
function field(id,label){return '<label>'+label+'<textarea rows="4" id="'+id+'"></textarea></label>'}
function section(name,html){return '<section class="lab-panel" id="'+slug(name)+'"><h2>'+name+'</h2>'+html+'</section>'}
function message(id,t){document.getElementById(id).textContent=t}
function listen(id,action){document.getElementById(id).onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await action()}catch(err){const p=b.closest('.lab-panel')?.querySelector('[role=status]');if(p)p.textContent=explainError(err)}finally{b.disabled=false}}}
const statusLine=id=>'<p role="status" id="'+id+'"></p>';
function saveSession(kind,details){const row={id:crypto.randomUUID(),date:new Date().toISOString(),kind,...details};sessions.push(row);persist();renderProgress();return row}
const recUI=id=>controls([btn(id+'-record','Record'),btn(id+'-pause','Pause / resume recording'),btn(id+'-stop','Stop recording')])+'<label>Upload audio<input type="file" accept="audio/*" id="'+id+'-file"></label><audio id="'+id+'-audio" controls></audio>'+controls([btn(id+'-decode','Transcribe on this device'),btn(id+'-remove','Clear recording')])+field(id+'-text','Recognized speech · editable');
lab.innerHTML=section(panels[0],recUI('speaking')+btn('assess','Analyze my speech')+statusLine('speech-note')+'<div id="speech-feedback"></div>')+
 section(panels[1],'<div id="conversation-ui"></div>'+statusLine('chat-note'))+
 section(panels[2],choice('shadow-source','Practice material',['Current YouTube lesson','Vocabulary examples','My text'])+field('shadow-input','My reading material')+btn('shadow-load','Load sentences')+'<ol id="shadow-lines"></ol>'+controls([btn('shadow-play','Play sentence'),btn('shadow-next','Next sentence'),btn('shadow-loop','Repeat sentence')])+recUI('shadow')+btn('shadow-compare','Compare my words')+statusLine('shadow-note'))+
 section(panels[3],field('reader-text','English text')+controls([btn('reader-video','Use video transcript'),btn('reader-bank','Use vocabulary examples')])+choice('reader-speed','Speed',['1','0.75','1.25','1.5'])+choice('reader-voice','English voice',['Device default'])+controls(['Play','Pause','Resume','Stop','Repeat sentence'].map(n=>btn('read-'+slug(n),n)))+'<ol id="reading"></ol>'+statusLine('reader-note'))+
 section(panels[4],field('writing-text','Your English paragraph')+btn('writing-check','Check my writing')+statusLine('writing-note')+'<div id="writing-feedback"></div>')+
 section(panels[5],choice('practice-level','My starting level',['A1','A2','B1','B2','C1','C2'])+'<div id="metrics"></div><div id="history"></div>'+statusLine('progress-note'))+
 section(panels[6],'<p>On-device practice is available immediately. Connect a private learning service for Gemini Live, cloud tutoring and account backups. Connected text requests share your exercise and selected learning context with the configured providers. Live calls stream microphone audio to Google.</p><label>Service URL<input id="service-url" type="url" placeholder="https://…"></label><label>Personal access token<input type="password" id="service-access" autocomplete="off"></label>'+controls([btn('service-connect','Connect'),btn('service-forget','Disconnect'),btn('service-backup','Back up practice history'),btn('service-restore','Restore my backup')])+statusLine('service-note'));
$('#practice-level').value=profile.level;$('#practice-level').onchange=e=>{profile.level=e.target.value;persist()};
$('#service-url').value=serverOrigin();
listen('service-connect',async()=>{const u=new URL($('#service-url').value);if(u.protocol!=='https:'&&!(u.protocol==='http:'&&u.hostname==='127.0.0.1'))throw Error('Use HTTPS or local 127.0.0.1.');const key=$('#service-access').value.trim();if(!key)throw Error('Enter your personal service access token.');const res=await fetch(u.origin+'/health',{headers:{Authorization:'Bearer '+key},redirect:'error'});if(!res.ok)throw Error('Could not authenticate with this service.');const data=await res.json();if(data.service!=='Read to Speak')throw Error('Unexpected service.');localStorage.setItem('rts-service',u.origin);sessionStorage.setItem('rts-access',key);$('#service-access').value='';message('service-note','Connected · '+data.providers.join(', '))});
listen('service-forget',()=>{sessionStorage.removeItem('rts-access');localStorage.removeItem('rts-service');$('#service-url').value='';message('service-note','Disconnected.')});
listen('service-backup',async()=>{await privateAPI('/backup',{state:s});message('service-note','Account backup saved. Recordings stay on this device.')});
listen('service-restore',async()=>{const data=await privateAPI('/backup');if(!data.state?.drafts||!Array.isArray(data.state.words))throw Error('No backup available.');if(confirm('Replace this browser’s study history with your account backup?')){localStorage.setItem('rts-v1',JSON.stringify(data.state));location.reload()}});
function renderProgress(){
 const recent=sessions.filter(x=>Date.now()-Date.parse(x.date)<7*86400000),speech=sessions.filter(x=>x.kind==='Speaking'),counts={};
 for(const x of sessions)for(const m of x.feedback?.mistakes||[])counts[m.category]=(counts[m.category]||0)+1;
 $('#metrics').textContent=[s.words.length+' vocabulary entries',s.words.filter(x=>x.status==='Mastered').length+' mastered',speech.length+' speaking sessions',Math.round(speech.reduce((a,x)=>a+(x.seconds||0),0)/60)+' recorded minutes',recent.length+' sessions in the last 7 days',...Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,n])=>k+' · '+n)].join('   |   ');
 $('#history').innerHTML=sessions.slice().reverse().map(x=>'<details><summary>'+esc(x.kind)+' · '+esc(new Date(x.date).toLocaleString())+'</summary><p>'+esc(x.text||'')+'</p>'+feedbackHTML(x.feedback)+'<button data-drop="'+esc(x.id)+'">Delete session</button></details>').join('')
}
function feedbackHTML(f){if(!f)return '';return '<h3>Corrected version</h3><p>'+esc(f.corrected)+'</p><h3>Natural English</h3><p>'+esc(f.natural)+'</p>'+f.mistakes.map(m=>'<p><b>'+esc(m.original)+' → '+esc(m.correction)+'</b><br>'+esc(m.explanation)+'<br><span dir="auto">'+esc(m.arabic)+'</span></p>').join('')+'<p>'+esc(f.next)+'</p>'+f.vocabulary.map(v=>'<details><summary>'+esc(v.word)+'</summary><p dir="auto">'+esc(v.arabic)+'</p><p>'+esc(v.example)+'</p><button data-save-term="'+esc(JSON.stringify(v))+'">Save to vocabulary</button></details>').join('')}
lab.addEventListener('click',ev=>{const b=ev.target.closest('button');if(b?.dataset.drop&&confirm('Delete this practice session?')){sessions.splice(sessions.findIndex(x=>x.id===b.dataset.drop),1);persist();renderProgress()}if(b?.dataset.saveTerm){addWord({...JSON.parse(b.dataset.saveTerm),sourceTitle:'Practice feedback'},'Learning');b.disabled=true;b.textContent='Saved'}});
function memory(){return {level:profile.level,words:s.words.filter(x=>['Learning','New'].includes(x.status)).slice(-10).map(x=>x.word),recent:sessions.slice(-4).flatMap(x=>x.feedback?.mistakes?.map(m=>m.category)||[])}}
async function analyze(kind,id,note,target,seconds=0){
 const text=$(id).value.trim();if(!text||text.length>7000)throw Error('Enter up to 7,000 characters of English.');
 const f=await modelJSON({task:'Correct grammar while preserving intended meaning. Leave correct writing intact. Explain meaningful changes in Egyptian Arabic. Give a useful next exercise.',input:text,profile:memory(),format:{corrected:'English',natural:'natural English',mistakes:[{original:'',correction:'',category:'',explanation:'English',arabic:'Egyptian Arabic'}],next:'exercise',vocabulary:[schema]}},m=>message(note,m));
 if(typeof f.corrected!=='string'||typeof f.natural!=='string'||typeof f.next!=='string'||!Array.isArray(f.mistakes)||!Array.isArray(f.vocabulary)||!f.mistakes.every(m=>m&&['original','correction','category','explanation','arabic'].every(k=>typeof m[k]==='string')))throw Error('Incomplete tutor feedback. Please retry.');f.vocabulary=f.vocabulary.map(checkedEntry);
 saveSession(kind,{text,feedback:f,seconds});$(target).innerHTML=feedbackHTML(f);message(note,'Saved.'+(seconds?' Approximate speaking rate including pauses: '+Math.round(text.split(/\s+/).length*60/seconds)+' words/minute.':''))
}
listen('writing-check',()=>analyze('Writing','#writing-text','writing-note','#writing-feedback'));
const sentenceList=t=>(t.match(/[^.!?\n]+[.!?]*/g)||t.split(/\n+/)).map(x=>x.trim()).filter(Boolean);
function voices(){return window.speechSynthesis?.getVoices().filter(v=>/^en[-_]/i.test(v.lang))||[]}
function voiceOptions(){const v=voices();$('#reader-voice').innerHTML='<option>Device default</option>'+v.map(x=>'<option value="'+esc(x.voiceURI)+'">'+esc(x.name+' · '+x.lang)+'</option>').join('')}
voiceOptions();window.speechSynthesis?.addEventListener('voiceschanged',voiceOptions);
let reading=[],readingIndex=0,readEpoch=0;
function readAt(i,all){if(!window.speechSynthesis)throw Error('Speech playback is unavailable in this browser.');const epoch=++readEpoch;speechSynthesis.cancel();if(!reading[i])return;readingIndex=i;const u=new SpeechSynthesisUtterance(reading[i]);u.lang='en-US';u.voice=voices().find(v=>v.voiceURI===$('#reader-voice').value)||null;u.rate=Number($('#reader-speed').value);$('#reading').querySelectorAll('li').forEach((el,n)=>el.classList.toggle('now',n===i));u.onend=()=>{if(all&&epoch===readEpoch&&reading[i+1])readAt(i+1,true)};u.onerror=e=>{if(epoch===readEpoch)message('reader-note',e.error)};speechSynthesis.speak(u)}
function readerStart(){reading=sentenceList($('#reader-text').value);if(!reading.length)throw Error('Enter some English text.');$('#reading').innerHTML=reading.map((x,i)=>'<li><button data-read="'+i+'">'+esc(x)+'</button></li>').join('');readAt(0,true)}
listen('reader-video',()=>$('#reader-text').value=vd().text);listen('reader-bank',()=>$('#reader-text').value=s.words.map(x=>bankEntry(x).example).filter(Boolean).join('\n'));
listen('read-play',readerStart);listen('read-pause',()=>speechSynthesis.pause());listen('read-resume',()=>speechSynthesis.resume());listen('read-stop',()=>{readEpoch++;speechSynthesis.cancel()});listen('read-repeat-sentence',()=>readAt(readingIndex,false));$('#reading').onclick=e=>{if(e.target.dataset.read)readAt(+e.target.dataset.read,false)};
const recorders={};
let audioDatabase;
function recordingDB(){return audioDatabase ||= new Promise((resolve,reject)=>{const req=indexedDB.open('rts-audio',1);req.onupgradeneeded=()=>req.result.createObjectStore('clips');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function clipStore(op,id,value){const db=await recordingDB();return new Promise((resolve,reject)=>{const tx=db.transaction('clips',op==='get'?'readonly':'readwrite');const store=tx.objectStore('clips');const req=op==='put'?store.put(value,id):store[op](id);tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error)})}
async function recognize(blob,note){const ctx=new AudioContext({sampleRate:16000});try{const buf=await ctx.decodeAudioData(await blob.arrayBuffer());if(buf.duration>900)throw Error('Choose up to 15 minutes of audio.');note('Loading English Whisper on this device…');if(!asrPipeline){const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;asrPipeline=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{dtype:'q8',device:'wasm'})}const out=await asrPipeline(buf.getChannelData(0),{chunk_length_s:30,stride_length_s:5});if(!out.text?.trim())throw Error('No English speech recognized.');return {text:out.text.trim(),seconds:buf.duration}}finally{await ctx.close()}}
function recorder(id,note){
 const state=recorders[id]={blob:null,seconds:0,url:'',rec:null};const msg=t=>message(note,t);
 async function attach(blob,save=true){
 if(blob&&(!/^audio\//.test(blob.type)||blob.size>25*1024*1024))throw Error('Choose an audio file under 25 MB.');
 if(state.url)URL.revokeObjectURL(state.url);state.blob=blob;state.seconds=0;const el=$('#'+id+'-audio');if(blob){state.url=URL.createObjectURL(blob);el.src=state.url;el.onloadedmetadata=()=>{if(Number.isFinite(el.duration))state.seconds=el.duration}}else{el.removeAttribute('src');el.load()}if(save)await clipStore(blob?'put':'delete',id,blob)
 }
 clipStore('get',id).then(b=>{if(b&&!state.blob)return attach(b,false)}).catch(()=>msg('Recording storage unavailable.'));
 listen(id+'-record',async()=>{if(state.rec&&state.rec.state!=='inactive')return;if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Microphone recording is unavailable.');const stream=await navigator.mediaDevices.getUserMedia({audio:true});let r;try{r=new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());throw e}state.rec=r;const chunks=[];let size=0;r.ondataavailable=e=>{chunks.push(e.data);size+=e.data.size;if(size>24*1024*1024&&r.state==='recording')r.stop()};r.onstop=async()=>{clearTimeout(state.timer);stream.getTracks().forEach(t=>t.stop());try{await attach(new Blob(chunks,{type:r.mimeType}));$('#'+id+'-text').value='';msg('Recording saved on this device. Replay or transcribe it.')}catch(e){msg(explainError(e))}};r.start(1000);state.timer=setTimeout(()=>{if(r.state!=='inactive')r.stop()},900000);msg('Recording microphone…')});
 listen(id+'-pause',()=>{const r=state.rec;if(r?.state==='recording')r.pause();else if(r?.state==='paused')r.resume();else throw Error('Start recording first.');msg(r.state)});
 listen(id+'-stop',()=>{if(state.rec&&state.rec.state!=='inactive')state.rec.stop()});
 $('#'+id+'-file').onchange=async e=>{try{const f=e.target.files[0];if(f){await attach(f);$('#'+id+'-text').value='';msg('Audio ready.')}}catch(err){msg(explainError(err))}};
 listen(id+'-remove',async()=>{if(state.rec&&state.rec.state!=='inactive')throw Error('Stop recording first.');await attach(null);$('#'+id+'-text').value='';$('#'+id+'-file').value='';msg('Recording cleared.')});
 listen(id+'-decode',async()=>{if(!state.blob)throw Error('Record or upload audio first.');const data=await recognize(state.blob,msg);$('#'+id+'-text').value=data.text;state.seconds=data.seconds;msg('Check the recognized words before continuing.')})
}
recorder('speaking','speech-note');recorder('shadow','shadow-note');
listen('assess',async()=>{if(!recorders.speaking.blob)throw Error('Record or upload a speaking sample first.');if(!$('#speaking-text').value.trim()){const data=await recognize(recorders.speaking.blob,t=>message('speech-note',t));$('#speaking-text').value=data.text;recorders.speaking.seconds=data.seconds}await analyze('Speaking','#speaking-text','speech-note','#speech-feedback',recorders.speaking.seconds)});
let shadowRows=[],shadowIndex=0,shadowVideo='',shadowTimer;
function showShadow(){document.querySelectorAll('#shadow-lines li').forEach((el,i)=>el.classList.toggle('now',i===shadowIndex))}
function playShadow(){const row=shadowRows[shadowIndex];if(!row)throw Error('Load practice sentences first.');clearInterval(shadowTimer);if(shadowVideo&&shadowVideo===vd().id&&row.start!=null){if(!playerReady)throw Error('Wait for the YouTube player.');seekLine(shadowIndex);const until=shadowRows[shadowIndex+1]?.start??row.start+(row.duration||5);shadowTimer=setInterval(()=>{if(!playerReady||player.getCurrentTime()>=until){clearInterval(shadowTimer);player?.pauseVideo()}},100)}else speak(row.text);showShadow()}
listen('shadow-load',()=>{const source=$('#shadow-source').value;shadowVideo=source.startsWith('Current')?vd().id:'';shadowRows=source.startsWith('Current')?(vd().segments||[]):source.startsWith('Vocabulary')?s.words.map(w=>({text:bankEntry(w).example})).filter(x=>x.text):sentenceList($('#shadow-input').value).map(text=>({text}));shadowIndex=0;$('#shadow-lines').innerHTML=shadowRows.map((r,i)=>'<li><button data-shadow="'+i+'">'+esc(r.text)+'</button></li>').join('');showShadow();message('shadow-note',shadowRows.length+' sentences loaded.')});
$('#shadow-lines').onclick=e=>{if(e.target.dataset.shadow!==undefined){shadowIndex=+e.target.dataset.shadow;showShadow()}};
listen('shadow-play',playShadow);listen('shadow-loop',playShadow);listen('shadow-next',()=>{shadowIndex=Math.min(shadowIndex+1,shadowRows.length-1);playShadow()});
listen('shadow-compare',async()=>{const row=shadowRows[shadowIndex];if(!row||!recorders.shadow.blob)throw Error('Choose a sentence and record your repetition.');let text=$('#shadow-text').value.trim();if(!text){const out=await recognize(recorders.shadow.blob,t=>message('shadow-note',t));text=out.text;recorders.shadow.seconds=out.seconds;$('#shadow-text').value=text}const a=normVideo(row.text).split(' '),b=normVideo(text).split(' ');const report=a.map((w,i)=>w===b[i]?w:'['+w+' / '+(b[i]||'—')+']').concat(b.slice(a.length).map(w=>'[— / '+w+']')).join(' ');message('shadow-note','Reference / recognized, by position: '+report);saveSession('Shadowing',{text:row.text+' → '+text,seconds:recorders.shadow.seconds})});
renderProgress();
window.addEventListener('hashchange',()=>{if(location.hash==='#learning-progress')renderProgress()});
function choosePanel(){
 const current=location.hash.slice(1);
 const selected=panels.map(slug).includes(current)?current:'';
 for(const el of lab.querySelectorAll('.lab-panel'))el.hidden=el.id!==selected;
 document.querySelectorAll('#study-nav a').forEach(el=>{if(el.hash===(location.hash||'#youtube'))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')});
 if(selected)document.getElementById(selected).scrollIntoView({block:'start'});
}
window.addEventListener('hashchange',choosePanel);choosePanel();
