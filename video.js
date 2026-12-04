'use strict';
function videoId(input){try{let url=new URL(input.includes('://')?input:'https://'+input);if(!['https:','http:'].includes(url.protocol))return '';let host=url.hostname.toLowerCase().replace(/^www\./,''),p=url.pathname.split('/');let id=host==='youtu.be'?p[1]:['youtube.com','m.youtube.com','music.youtube.com'].includes(host)?(p[1]==='watch'?url.searchParams.get('v'):['shorts','live','embed'].includes(p[1])?p[2]:''):'';return /^[\w-]{11}$/.test(id)?id:''}catch{return ''}}
function cleanCaptions(raw){return raw.replace(/^\uFEFF/,'').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!/^(WEBVTT|NOTE(?: |$)|Kind:|Language:|\d+$|\d[\d:.,]*\s*-->)/i.test(l)).map(l=>l.replace(/^(?:\d+:)?\d{1,3}:\d\d(?:[.,]\d+)?(?:\s+|$)/,'').replace(/<[^>]*>/g,'').trim()).filter(Boolean).join('\n')}
const normVideo=t=>t.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g,' ').trim();
function inCaptions(term,transcript){return (' '+normVideo(transcript)+' ').includes(' '+normVideo(term)+' ')}
function vd(){return s.drafts.videoStudy||={id:'',text:'',items:[],title:''}}
function vmsg(t){const e=$('#video-note');if(e)e.textContent=t}
function voiceBtn(label,value){return '<button class="v-voice" type="button" aria-label="'+esc(label)+'" title="'+esc(label)+'" data-voice="'+esc(value)+'">▶ Listen</button>'}

let player=null,playerReady=false,playerLoad,session=0,activeLine=-1,pendingSeek=null,lastFollow=0;
function stamp(t){t=Math.max(0,Math.floor(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function youtubeAPI(){
 if(window.YT?.Player)return Promise.resolve(window.YT);
 if(!playerLoad)playerLoad=new Promise((resolve,reject)=>{
  const tag=document.createElement('script'),timer=setTimeout(()=>fail(),18000);
  function fail(){clearTimeout(timer);tag.remove();playerLoad=null;reject(Error('The YouTube player could not load. Transcript study is still available.'))}
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve(window.YT)};
  tag.onerror=fail;tag.src='https://www.youtube.com/iframe_api';document.head.append(tag)
 });return playerLoad
}
async function mountPlayer(id,epoch){
 playerReady=false;pendingSeek=null;activeLine=-1;
 if(player){player.destroy();player=null}
 const wrap=$('#player-wrap');wrap.innerHTML='';
 if(!id)return;
 const image=document.createElement('img');image.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg';image.alt='Video thumbnail';wrap.append(image);
 const mount=document.createElement('div');wrap.append(mount);
 try{const api=await youtubeAPI();if(epoch!==session)return;
 player=new api.Player(mount,{videoId:id,host:'https://www.youtube-nocookie.com',playerVars:{playsinline:1,controls:1,origin:location.origin},events:{
 onReady(ev){if(epoch!==session)return;playerReady=true;image.remove();const title=ev.target.getVideoData()?.title;if(title){vd().title=title;$('#lesson-title').textContent=title;persist()}if(pendingSeek!==null)seekLine(pendingSeek)},
 onError(ev){if(epoch===session)$('#play-note').textContent=({101:'The owner disabled embedded playback.',150:'The owner disabled embedded playback.',100:'This video is private or unavailable.',153:'YouTube could not verify this embedded player.'}[ev.data]||'YouTube could not play this video here.')+' You can still study its available captions.'}
 }})}catch(e){if(epoch===session)$('#play-note').textContent=explainError(e)}
}
function seekLine(index){
 const row=vd().segments?.[index];if(!row||row.start==null)return;
 if(!playerReady){pendingSeek=index;return}player.seekTo(row.start,true);player.playVideo();highlight(index,false)
}
function activeIndex(rows,t){
 let lo=0,hi=rows.length-1,found=-1;while(lo<=hi){const mid=(lo+hi)>>1;if(rows[mid].start!==null&&rows[mid].start<=t){found=mid;lo=mid+1}else hi=mid-1}
 if(found<0)return -1;const row=rows[found];return row.duration>0&&t>=row.start+row.duration?-1:found
}
function highlight(index,follow){
 if(index===activeLine)return;$('#lines .playing')?.classList.remove('playing');activeLine=index;
 const item=$('#line-'+index);if(!item)return;item.classList.add('playing');const pane=$('#lines');
 if(follow&&$('#follow').checked&&!dlg.open&&!getSelection().toString()&&Date.now()-lastFollow>1800){
  const offset=item.offsetTop;
  if(offset<pane.scrollTop||offset+item.offsetHeight>pane.scrollTop+pane.clientHeight)pane.scrollTop=offset-pane.clientHeight*.34
 }
}
function sync(){if(playerReady&&player?.getCurrentTime&&player.getPlayerState()===1)highlight(activeIndex(vd().segments||[],player.getCurrentTime()),true)}
function transcriptRows(){
 const rows=vd().segments?.length?vd().segments:(vd().text||'').split(/\n+/).filter(Boolean).map(text=>({text,start:null}));
 activeLine=-1;
 $('#lesson-title').textContent=vd().title||(vd().id?'Video lesson':'Transcript');
 $('#lines').innerHTML=rows.map((row,i)=>'<div class="caption" id="line-'+i+'" data-line="'+i+'">'+(row.start!=null?'<button class="time" data-seek="'+i+'" aria-label="Play at '+stamp(row.start)+'">'+stamp(row.start)+'</button>':'')+'<span class="sentence">'+row.text.replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&').split(/([A-Za-z]+(?:[’'][A-Za-z]+)*)/g).map((part,j)=>j%2?'<span class="token">'+esc(part)+'</span>':esc(part)).join('')+'</span></div>').join('')||'<p class="empty">Load a video to see its English transcript.</p>';
 $('#segment-count').textContent=rows.length?rows.length+' segments':'';
 $('#workspace').classList.toggle('with-video',!!vd().id);$('#video-panel').hidden=!vd().id;$('#listen-line').disabled=!rows.length;
}
function normalizeRows(rows){
 if(!Array.isArray(rows))return [];
 return rows.filter(r=>r&&typeof r.text==='string'&&r.text.trim()&&typeof r.start==='number'&&Number.isFinite(r.start)&&r.start>=0).map(r=>({start:r.start,duration:Math.max(0,Number(r.duration)||0),text:r.text.trim()})).sort((a,b)=>a.start-b.start)
}
function storeLesson(id,title,rows,source){
 Object.assign(vd(),{id,title,segments:rows,text:rows.map(x=>x.text).join('\n'),items:[],captionSource:source});
 if(id&&rows[0]?.start!=null){s.drafts.captionCache=(s.drafts.captionCache||[]).filter(x=>x.id!==id);s.drafts.captionCache.unshift({id,title,segments:rows,captionSource:source});s.drafts.captionCache.length=Math.min(3,s.drafts.captionCache.length)}
 persist();transcriptRows();drawDiscovery();$('#track-kind').textContent=source
}
async function getJSON(url,timeout=30000){
 const response=await fetch(url,{signal:AbortSignal.timeout(timeout),credentials:'omit',referrerPolicy:'no-referrer'});
 if(!response.ok){const err=Error(({429:'The caption service is currently rate-limited.',404:'No accessible English captions were found.',403:'The caption service denied this lookup.'})[response.status]||'Caption service unavailable ('+response.status+').');throw err}
 return response.json()
}
async function fetchHosted(id){
 const base='https://api.freetranscriptapi.com/v1/',params=new URLSearchParams({video_url:id,lang:'en'});
 let track;
 try{const list=await getJSON(base+'languages?video_url='+id,6000);const en=(list.languages||[]).filter(x=>/^en(?:$|[-_])/i.test(x.code));track=en.find(x=>x.auto_generated===false)||en[0];if(track)params.set('lang',track.code)}catch{/* The transcript endpoint can be available independently. */}
 const data=await getJSON(base+'transcript?'+params);
 if(!/^en(?:$|[-_])/i.test(data.language||''))throw Error('English captions are unavailable.');
 const rows=normalizeRows(data.transcript);if(!rows.length)throw Error('No timestamped English captions were returned.');
 return {title:data.title,segments:rows,source:'English captions · '+data.language}
}
async function loadVideo(id){
 const epoch=++session;
 const cache=(s.drafts.captionCache||[]).find(c=>c.id===id);
 s.drafts.videoStudy={id,title:'',text:'',segments:[],items:[]};$('#play-note').textContent='';$('#track-kind').textContent='';transcriptRows();mountPlayer(id,epoch);
 if(cache){storeLesson(id,cache.title,cache.segments,cache.captionSource);vmsg('Loaded saved captions.');return}
 vmsg('Fetching English captions…');$('#caption-help').hidden=true;
 const metadata=getJSON('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id),8000).then(o=>{if(epoch===session&&o.title){vd().title=o.title;$('#lesson-title').textContent=o.title}return o.title}).catch(()=>'');
 try{
 let data;if(localBackend){try{data=await getJSON('/api/transcript?id='+id,180000)}catch{data=await fetchHosted(id)}}else data=await fetchHosted(id);
 const title=data.title||vd().title||await metadata||'YouTube video '+id;
 if(epoch!==session)return;storeLesson(id,title,data.segments,data.source);vmsg('English transcript ready.')
 }catch(e){if(epoch!==session)return;await metadata;if(epoch!==session)return;persist();vmsg(explainError(e)+' Retry the lookup or use the caption/audio options below.');$('#caption-help').hidden=false}
}
function subtitleRows(raw){
 const clock=s=>s.replace(',','.').split(':').reduce((a,x)=>a*60+Number(x),0);
 const out=[];for(const block of raw.replace(/\r/g,'').split(/\n\s*\n/)){const lines=block.split('\n'),n=lines.findIndex(x=>x.includes('-->'));if(n<0)continue;const m=lines[n].match(/([\d:]+[.,]\d+)\s*-->\s*([\d:]+[.,]\d+)/);if(m)out.push({start:clock(m[1]),duration:clock(m[2])-clock(m[1]),text:cleanCaptions(lines.slice(n+1).join('\n'))})}return normalizeRows(out)
}
let selectionText='',selectionLine='';
function selectedPhrase(){
 const sel=getSelection();if(!sel||!sel.rangeCount||sel.isCollapsed)return;
 const range=sel.getRangeAt(0),getRow=n=>(n.nodeType===1?n:n.parentElement)?.closest('.caption');
 const start=getRow(range.startContainer),end=getRow(range.endContainer);if(!start||!end)return;
 selectionText=sel.toString().trim().replace(/\s+/g,' ');selectionLine=start.querySelector('.sentence').textContent+(end!==start?' '+end.querySelector('.sentence').textContent:'');
 $('#phrase').hidden=!selectionText;$('#phrase').textContent='Explain “'+selectionText.slice(0,65)+'”'
}
function renderWorkspace(){
 $('#video-work').innerHTML='<p id="video-note" role="status"></p><section id="transcript" class="paper"><div class="sectionhead"><h2 id="lesson-title">Transcript</h2><small id="track-kind"></small></div><div id="workspace"><div id="video-panel"><div id="player-wrap"></div><small id="play-note" role="status"></small></div><div class="lines-panel"><div class="sectionhead"><small id="segment-count"></small><label><input type="checkbox" id="follow" checked> Follow playback</label></div><p class="hint">Click a time to play. Tap a word or select a phrase to study it.</p><div id="lines" tabindex="0"></div><div class="tools"><button id="phrase" hidden>Explain selection</button><button id="listen-line">Listen to line</button></div></div></div><details class="help"><summary>Caption and audio options</summary><div class="tools"><button id="retry-video">Retry captions</button><label class="upload">Import captions<input id="v-file" type="file" accept=".vtt,.srt,.txt"></label><label class="upload">Transcribe audio with Whisper<input id="audio-file" type="file" accept="audio/*,video/mp4"></label></div><p>Whisper downloads a speech model and processes your chosen media on this device.</p><textarea id="manual" placeholder="Optional English transcript"></textarea><button id="manual-use">Use this text</button><p id="caption-help" hidden>The embedded player does not expose its audio to this page. Use an audio file for local transcription.</p><button id="helper">Use installed caption helper</button> <a href="caption-helper.zip" download>Download helper</a></details></section>';
 $('#lines').onwheel=$('#lines').ontouchstart=()=>{lastFollow=Date.now()};
 $('#lines').onclick=e=>{const row=e.target.closest('.caption');if(!row)return;if(getSelection().toString().trim()){selectedPhrase();return}const i=Number(row.dataset.line);seekLine(i);if(e.target.classList.contains('token'))lookupTerm(e.target.textContent,row.querySelector('.sentence').textContent)};
 $('#lines').addEventListener('pointerup',()=>setTimeout(()=>{const selection=getSelection();if(!selection.isCollapsed&&selection.toString().trim()){selectedPhrase();if(selectionText&&selectionText.length<=180)lookupTerm(selectionText,selectionLine)}},40));
 document.addEventListener('selectionchange',selectedPhrase);$('#phrase').onclick=()=>lookupTerm(selectionText,selectionLine);
 $('#listen-line').onclick=()=>{const line=$('#line-'+Math.max(0,activeLine)+' .sentence');if(line)speak(line.textContent)};
 $('#retry-video').onclick=()=>{if(vd().id)loadVideo(vd().id);else vmsg('Enter a YouTube link first.')};
 $('#manual-use').onclick=()=>{if($('#manual').value.trim())importText($('#manual').value)};
 $('#v-file').onchange=async e=>{if(e.target.files[0])importText(await e.target.files[0].text())};
 $('#audio-file').onchange=async e=>{if(e.target.files[0])await transcribeAudio(e.target.files[0])};
 $('#helper').onclick=()=>{if(!vd().id||document.documentElement.dataset.captionHelper!=='ready')return vmsg('Open a video and install the caption helper first.');window.postMessage({type:'rts:request',id:vd().id},location.origin);vmsg('Waiting for the caption helper…')};
 window.addEventListener('message',e=>{if(e.source!==window||e.origin!==location.origin||e.data?.type!=='rts:result'||e.data.id!==vd().id)return;if(e.data.text)importText(e.data.text);else vmsg('The helper could not read captions.')})
}
function importText(text){const rows=subtitleRows(text);const clean=cleanCaptions(text);if(!clean)return vmsg('No caption text found.');session++;storeLesson(vd().id,vd().title,rows.length?rows:clean.split('\n').map(text=>({start:null,text})),rows.length?'Imported timed captions':'Imported text · no timings');if(vd().id&&!playerReady)mountPlayer(vd().id,session);vmsg('Transcript imported.')}
let asrPipeline;
async function transcribeAudio(file){
 const epoch=session;let ctx;
 try{vmsg('Decoding audio…');ctx=new AudioContext({sampleRate:16000});const buffer=await ctx.decodeAudioData(await file.arrayBuffer());const samples=new Float32Array(buffer.length);for(let c=0;c<buffer.numberOfChannels;c++){const ch=buffer.getChannelData(c);for(let i=0;i<samples.length;i++)samples[i]+=ch[i]/buffer.numberOfChannels}
 vmsg('Loading Whisper and transcribing the audio…');
 if(!asrPipeline){const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');env.allowLocalModels=false;asrPipeline=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{device:'wasm',dtype:'q8'})}
 const result=await asrPipeline(samples,{return_timestamps:true,chunk_length_s:30,stride_length_s:5});if(session!==epoch)return;
 const rows=normalizeRows(result.chunks.map(c=>({text:c.text,start:c.timestamp[0],duration:(c.timestamp[1]??buffer.duration)-c.timestamp[0]})));if(!rows.length)throw Error('No English speech found.');storeLesson(vd().id,vd().title||file.name,rows,'Whisper · estimated timestamps');vmsg('Transcription ready.')
 }catch(e){if(session===epoch)vmsg('Audio transcription failed. '+explainError(e))}finally{if(ctx)await ctx.close()}
}
function startStudio(){
 renderWorkspace();
 $('#video-form').onsubmit=e=>{e.preventDefault();const id=videoId($('#video-url').value.trim());if(!id)return vmsg('Enter a valid YouTube video URL.');loadVideo(id)};
 document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.voice)speak(d.voice);
 if(d.learn!==undefined||d.known!==undefined){const entry=currentBatch[Number(d.learn??d.known)];if(!entry)return;const related=inCaptions(entry.word,vd().text);addWord({...entry,context:entry.context||entry.arabic,sourceTitle:related?vd().title:'Vocabulary practice',source:related&&vd().id?'https://www.youtube.com/watch?v='+vd().id:''},d.known!==undefined?'Known':'Learning')}
 if(d.edit!==undefined)editWord(Number(d.edit));if(d.delete!==undefined){const i=Number(d.delete);if(confirm('Delete “'+s.words[i].word+'” from your bank?')){s.drafts.knownVideoTerms=knownTerms().filter(t=>termKey(t)!==termKey(s.words[i].word));s.words.splice(i,1);persist();drawBank();drawDiscovery()}}
 if(d.undo!==undefined){const key=knownTerms()[Number(d.undo)];s.drafts.knownVideoTerms=knownTerms().filter(t=>termKey(t)!==termKey(key));const j=s.words.findIndex(w=>termKey(w.word)===termKey(key));if(j>=0&&s.words[j].status==='Known'){s.words[j].status='Learning';s.words[j].suggestAgain=true}persist();drawBank();drawDiscovery()}
 });
 $('#close').onclick=()=>dlg.close();drawBank();drawDiscovery();transcriptRows();
 if(vd().id){$('#video-url').value='https://www.youtube.com/watch?v='+vd().id;if(vd().segments?.length){mountPlayer(vd().id,++session);$('#track-kind').textContent=vd().captionSource||''}else if(!vd().text)loadVideo(vd().id);else mountPlayer(vd().id,++session)}
 setInterval(sync,200)
}
