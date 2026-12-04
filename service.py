"""Authenticated companion API for the existing Read to Speak frontend."""
import datetime as dt
import hashlib
import hmac
import json
import os
import sqlite3
import time
import urllib.error
import urllib.request
from pathlib import Path

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

app = FastAPI(docs_url=None, redoc_url=None)
origins = os.getenv("RTS_ORIGINS", "https://karimelgamal119-boop.github.io,http://127.0.0.1:8787").split(",")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["GET","POST"], allow_headers=["Authorization","Content-Type"])
def db():
    path = Path(os.getenv("RTS_DB", str(Path.home()/".read-to-speak"/"studio.sqlite3")))
    path.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    conn = sqlite3.connect(path,timeout=10)
    conn.executescript("""CREATE TABLE IF NOT EXISTS provider_events(owner TEXT, created REAL, provider TEXT, tokens INTEGER);
    CREATE INDEX IF NOT EXISTS provider_events_owner ON provider_events(owner,created);
    CREATE TABLE IF NOT EXISTS backup(owner TEXT PRIMARY KEY,data TEXT);
    CREATE TABLE IF NOT EXISTS usage(owner TEXT,day TEXT,kind TEXT,n INTEGER,PRIMARY KEY(owner,day,kind));
    CREATE TABLE IF NOT EXISTS cache(owner TEXT,key TEXT,created REAL,value TEXT,PRIMARY KEY(owner,key));""")
    return conn
def account(authorization:str=Header(default="")):
    if authorization.startswith("Bearer "):
        owner_token=os.getenv('RTS_OWNER_TOKEN')
        if owner_token and hmac.compare_digest(authorization[7:].encode(),owner_token.encode()):
            return "owner"
        key=hashlib.sha256(authorization[7:].encode()).hexdigest()
        for user,digest in json.loads(os.getenv("RTS_ACCOUNTS","{}")).items():
            if hmac.compare_digest(key,digest):return user
    raise HTTPException(401,"Personal access token required.")
async def payload(request,limit):
    buf=bytearray()
    async for chunk in request.stream():
        if len(buf)+len(chunk)>limit:raise HTTPException(413,"Request too large.")
        buf.extend(chunk)
    try:
        obj=json.loads(buf)
        if not isinstance(obj,dict):raise ValueError()
        return obj
    except (ValueError,TypeError):raise HTTPException(400,"Invalid JSON object.")
def charge(user,kind):
    limit=int(os.getenv("RTS_DAILY_"+kind.upper(),"8" if kind=="live" else "40"))
    day=dt.date.today().isoformat()
    with db() as c:
        c.execute("BEGIN IMMEDIATE")
        n=c.execute("SELECT n FROM usage WHERE owner=? AND day=? AND kind=?",(user,day,kind)).fetchone()
        if n and n[0]>=limit or limit<=0:raise HTTPException(429,"Daily practice limit reached.")
        c.execute("INSERT INTO usage VALUES(?,?,?,1) ON CONFLICT(owner,day,kind) DO UPDATE SET n=n+1",(user,day,kind))
def gemini_enabled():return bool(os.getenv('GEMINI_API_KEY') and os.getenv('RTS_UNBILLED_GOOGLE_PROJECT')=='1')
def router_enabled():
    model=os.getenv('OPENROUTER_MODEL','openrouter/free')
    return bool(os.getenv('OPENROUTER_API_KEY') and (model=='openrouter/free' or model.endswith(':free')))
def google(version=None):
    from google import genai
    return genai.Client(api_key=os.environ['GEMINI_API_KEY'],http_options={'api_version':version or os.getenv('GEMINI_API_VERSION','v1beta')})
@app.get('/ready')
def ready():
    return {'service':'Read to Speak','ready':True}

@app.get('/health')
def health(user=Depends(account)):
    providers=[]
    if gemini_enabled() and os.getenv('GEMINI_TEXT_MODEL'):providers.append('Gemini text')
    if gemini_enabled() and os.getenv('GEMINI_LIVE_MODEL'):providers.append('Gemini Live')
    if router_enabled():providers.append('OpenRouter free')
    return {'service':'Read to Speak','providers':providers}
@app.post('/backup')
async def backup_put(request:Request,user=Depends(account)):
    if os.getenv('RTS_EPHEMERAL_STORAGE')=='1':
        raise HTTPException(503,'This host has temporary storage. Your browser keeps your practice history. Cloud backup requires durable storage.')
    obj=(await payload(request,5_000_000)).get('state')
    if not isinstance(obj,dict) or not isinstance(obj.get('drafts'),dict) or not isinstance(obj.get('words'),list):raise HTTPException(400,'Invalid workspace.')
    with db() as c:c.execute('INSERT OR REPLACE INTO backup VALUES(?,?)',(user,json.dumps(obj)))
    return {'saved':True}
@app.get('/backup')
def backup_get(user=Depends(account)):
    with db() as c:row=c.execute('SELECT data FROM backup WHERE owner=?',(user,)).fetchone()
    if not row:raise HTTPException(404,'No backup for this account.')
    return {'state':json.loads(row[0])}
def complete(messages,router_only):
    if not router_only and gemini_enabled() and os.getenv('GEMINI_TEXT_MODEL'):
        try:
            result=google().models.generate_content(model=os.environ['GEMINI_TEXT_MODEL'],contents=messages[-1]['content'],config={'system_instruction':messages[0]['content'],'response_mime_type':'application/json'})
            json.loads(result.text)
            return {'provider':'Gemini','text':result.text,'tokens':getattr(result.usage_metadata,'total_token_count',None)}
        except Exception: pass
    if router_enabled():
        body={'model':os.getenv('OPENROUTER_MODEL','openrouter/free'),'messages':messages,'max_tokens':1200,'response_format':{'type':'json_object'}}
        req=urllib.request.Request('https://openrouter.ai/api/v1/chat/completions',data=json.dumps(body).encode(),headers={'Authorization':'Bearer '+os.environ['OPENROUTER_API_KEY'],'Content-Type':'application/json'})
        for attempt in range(2):
            try:
                with urllib.request.urlopen(req,timeout=45) as response:raw=json.load(response)
                text=raw['choices'][0]['message']['content'];json.loads(text)
                return {'provider':'OpenRouter · '+str(raw.get('model','free')),'text':text,'tokens':raw.get('usage',{}).get('total_tokens')}
            except urllib.error.HTTPError as exc:
                if exc.code in (502,503) and attempt==0:time.sleep(1);continue
                break
            except (KeyError,ValueError,OSError,IndexError):break
    raise HTTPException(503,'No available free tutor. Check service configuration or quota.')
@app.post('/text')
async def generate(request:Request,user=Depends(account)):
    from starlette.concurrency import run_in_threadpool
    p=await payload(request,62000);m=p.get('messages')
    if not isinstance(m,list) or len(m)!=2 or any(not isinstance(x,dict) or x.get('role')!=r or not isinstance(x.get('content'),str) for x,r in zip(m,('system','user'))):raise HTTPException(400,'Invalid exercise.')
    use_router=p.get('routerOnly') is True
    key=hashlib.sha256(json.dumps([m,use_router]).encode()).hexdigest()
    with db() as c:row=c.execute('SELECT value FROM cache WHERE owner=? AND key=? AND created>?',(user,key,time.time()-86400)).fetchone()
    if row:return json.loads(row[0])
    charge(user,'text');reply=await run_in_threadpool(complete,m,use_router)
    with db() as c:
        c.execute('INSERT INTO provider_events VALUES(?,?,?,?)',(user,time.time(),reply['provider'],reply.get('tokens')))
        c.execute('DELETE FROM cache WHERE created<?',(time.time()-86400,))
        c.execute('INSERT OR REPLACE INTO cache VALUES(?,?,?,?)',(user,key,time.time(),json.dumps(reply)))
    return reply
@app.post('/live')
def live(user=Depends(account)):
    model=os.getenv('GEMINI_LIVE_MODEL')
    if not model or not gemini_enabled():raise HTTPException(503,'Gemini Live is not configured on an unbilled project.')
    charge(user,'live')
    now=dt.datetime.now(dt.timezone.utc)
    version=os.getenv('GEMINI_LIVE_API_VERSION','v1alpha')
    try:
        token=google(version).auth_tokens.create(config={'uses':1,'expire_time':now+dt.timedelta(minutes=10),'new_session_expire_time':now+dt.timedelta(minutes=1),'live_connect_constraints':{'model':model,'config':{'response_modalities':['AUDIO']}}})
        return JSONResponse({'token':token.name,'model':model,'version':version},headers={'Cache-Control':'no-store'})
    except Exception as exc:
        code=getattr(exc,'code',None)
        messages={
            400:'Google rejected the Live token request. Check the configured model, API key and Live API version.',
            401:'Google rejected the Gemini API credentials.',
            403:'Google denied Live access for this key or project.',
            404:'The configured Live model or token endpoint is unavailable for this API version.',
            429:'Google reported a Gemini Live quota or rate limit. Check the project quota before retrying.'
        }
        detail=messages.get(code,'Gemini Live token creation failed. Check the installed SDK and provider availability.')
        raise HTTPException(429 if code==429 else 503,detail) from None

@app.post('/pronunciation')
async def pronunciation(request:Request,user=Depends(account)):
    """Reference-based 16 kHz mono PCM samples only. No audio retention."""
    import base64, binascii, io, re, wave
    from starlette.concurrency import run_in_threadpool
    p=await payload(request,1_310_000)
    reference=p.get('reference')
    if p.get('consent') is not True or not isinstance(reference,str) or not 0<len(reference.strip())<=1800:
        raise HTTPException(400,'A reference sentence and consent are required.')
    try:
        raw=base64.b64decode(p['wav'],validate=True)
        with wave.open(io.BytesIO(raw),'rb') as w:
            frames=w.getnframes()
            if not (w.getframerate()==16000 and w.getnchannels()==1 and w.getsampwidth()==2 and 0<frames<=480000 and len(w.readframes(frames))==frames*2):raise ValueError()
    except (wave.Error,ValueError,KeyError,TypeError,EOFError,binascii.Error):
        raise HTTPException(400,'Expected up to 30 seconds of mono 16 kHz PCM WAV.')
    region=os.getenv('AZURE_SPEECH_REGION','')
    if not (os.getenv('RTS_AZURE_F0')=='1' and os.getenv('AZURE_SPEECH_KEY') and re.fullmatch('[a-z0-9]+',region)):
        raise HTTPException(503,'An Azure Speech F0 resource is required.')
    charge(user,'pronunciation')
    def assess():
        config={'ReferenceText':reference,'GradingSystem':'HundredMark','Granularity':'Phoneme','Dimension':'Comprehensive','EnableMiscue':True}
        headers={'Ocp-Apim-Subscription-Key':os.environ['AZURE_SPEECH_KEY'],'Pronunciation-Assessment':base64.b64encode(json.dumps(config).encode()).decode(),'Content-Type':'audio/wav; codecs=audio/pcm; samplerate=16000'}
        url='https://'+region+'.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=en-US&format=detailed'
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers=headers,data=raw),timeout=45) as res:data=json.load(res)
            best=data['NBest'][0];score=best.get('PronunciationAssessment',best)
            if not isinstance(score.get('AccuracyScore'),(float,int)):raise ValueError()
            return {'accuracy':score['AccuracyScore'],'words':[{'word':w.get('Word',''),'accuracy':w.get('PronunciationAssessment',w).get('AccuracyScore')} for w in best.get('Words',[])]}
        except (OSError,ValueError,KeyError,IndexError):raise HTTPException(503,'No pronunciation assessment was returned.')
    return await run_in_threadpool(assess)

@app.get('/usage')
def usage(user=Depends(account)):
    with db() as c:
        requests=dict(c.execute('SELECT kind,n FROM usage WHERE owner=? AND day=?',(user,dt.date.today().isoformat())).fetchall())
        totals=c.execute('SELECT provider,SUM(tokens) FROM provider_events WHERE owner=? AND created>=? GROUP BY provider',(user,time.time()-86400)).fetchall()
    return {'requests':requests,'tokens':dict(totals)}
