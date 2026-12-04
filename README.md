# Read to Speak

The published app is the existing GitHub Pages site at https://karimelgamal119-boop.github.io/. It runs without an account. Study records use the original rts-v1 browser storage key. Three recently fetched lessons and up to 150 model explanations are cached on this device.

The homepage combines the YouTube IFrame Player API with timestamped English captions from FreeTranscriptAPI. It queries available English tracks, preferring a creator track when distinguishable by language code. The hosted service chooses the track when both tracks share the same language code. The browser cannot access the audio stream of an embedded YouTube video. For a video without accessible captions, the audio import runs Whisper on a user-selected audio file in the page. Its first use downloads model files. Transcript files, plain text, speech playback and the original caption helper are supported.

The study dictionary contains editorial Egyptian Arabic senses, examples and estimated CEFR bands. Local suggestions prefer relevant transcript terms and familiar practice categories, mixing levels and excluding saved or known terms. WebLLM can explain other selections and generate suggestions inside the site. The first opt-in downloads Qwen weights to a WebGPU-capable device. Model output is validated, and failures are shown in the app.

## Optional local backend

Run Python 3.10+ from the project root. Install the caption dependency with `python -m pip install "youtube-transcript-api>=1.2,<2"`, run `python server.py` and open http://127.0.0.1:8787. The server tries English creator tracks before automatic tracks. It falls back to the hosted caption service in the UI. To use local AI, install Ollama, pull `qwen2.5:3b` and start Ollama on its default local port. Set RTS_MODEL to select another installed model.

For automatic local speech recognition from accessible video audio, install yt-dlp and faster-whisper, make yt-dlp available on PATH, set RTS_WHISPER=1 and restart the server. The first transcription downloads base.en. Downloads and transcription need sufficient disk, time and an accessible video. Model and service failures are displayed. The local backend binds only to 127.0.0.1. Localhost and the hosted origin have separate browser storage.
