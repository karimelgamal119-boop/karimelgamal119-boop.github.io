"""Optional localhost backend. Run python server.py, then visit http://127.0.0.1:8787."""
import functools
import json
import os
import re
import subprocess
import tempfile
import threading
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}")
ASR_LOCK = threading.Lock()

@functools.lru_cache(maxsize=1)
def whisper_model():
    from faster_whisper import WhisperModel
    return WhisperModel("base.en", device="cpu", compute_type="int8")

def transcribe(id_):
    with ASR_LOCK, tempfile.TemporaryDirectory() as tmp:
        output = Path(tmp) / "lesson.%(ext)s"
        subprocess.run(["yt-dlp", "--no-playlist", "--no-warnings", "--max-filesize", "120M",
                        "-f", "bestaudio/best", "-o", str(output),
                        "https://www.youtube.com/watch?v=" + id_], check=True, timeout=90,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        media = next(Path(tmp).glob("lesson.*"))
        lines, _ = whisper_model().transcribe(str(media), language="en", vad_filter=True)
        rows = [dict(text=line.text.strip(), start=line.start, duration=line.end-line.start) for line in lines]
        if not rows:
            raise ValueError("Empty audio")
        return dict(segments=rows, source="Whisper · estimated timestamps")

@functools.lru_cache(maxsize=12)
def captions(id_):
    from youtube_transcript_api import YouTubeTranscriptApi
    try:
        tracks = sorted((x for x in YouTubeTranscriptApi().list(id_)
                         if x.language_code.split("-")[0].lower() == "en"),
                        key=lambda x: x.is_generated)
        for track in tracks:
            try:
                lines = track.fetch().to_raw_data()
            except Exception:
                continue
            if lines:
                return dict(segments=lines, source="Automatic English captions" if track.is_generated else "Creator English captions")
    except Exception:
        pass
    if os.environ.get("RTS_WHISPER") == "1":
        return transcribe(id_)
    raise ValueError("No accessible track")

class Studio(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)

    def respond(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        route = urlparse(self.path)
        if route.path != "/api/transcript":
            return super().do_GET()
        id_ = parse_qs(route.query).get("id",[""])[0]
        if not VIDEO_ID.fullmatch(id_):
            return self.respond(400, {"error":"Invalid video ID."})
        try:
            result=captions(id_)
        except Exception:
            return self.respond(503,{"error":"Local captions or ASR unavailable."})
        self.respond(200,result)

    def do_POST(self):
        if self.path != "/api/tutor" or self.headers.get("Origin") != "http://127.0.0.1:8787":
            return self.respond(403,{"error":"Local origin required."})
        try:
            length=int(self.headers.get("Content-Length",0))
            if not 0<length<64000:
                raise ValueError()
            messages=json.loads(self.rfile.read(length))["messages"]
            if not isinstance(messages,list) or any(m["role"] not in ("user","system") or not isinstance(m["content"],str) for m in messages):
                raise ValueError()
        except (ValueError, KeyError, TypeError):
            return self.respond(400,{"error":"Invalid request."})
        try:
            data=json.dumps(dict(model=os.environ.get("RTS_MODEL","qwen2.5:3b"),messages=messages,format="json",stream=False)).encode()
            req=urllib.request.Request("http://127.0.0.1:11434/api/chat",data=data,headers={"Content-Type":"application/json"})
            with urllib.request.urlopen(req,timeout=165) as res:
                result=json.load(res)["message"]["content"]
        except (OSError, ValueError, KeyError):
            return self.respond(503,{"error":"Local Ollama unavailable."})
        self.respond(200,{"text":result})

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1",8787), Studio).serve_forever()
