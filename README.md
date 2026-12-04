# Read to Speak

The published app is the existing GitHub Pages site at https://karimelgamal119-boop.github.io/. It runs without an account. Study records use the original rts-v1 browser storage key. Three recently fetched lessons and up to 150 model explanations are cached on this device.

The homepage combines the YouTube IFrame Player API with timestamped English captions from FreeTranscriptAPI. It queries available English tracks, preferring a creator track when distinguishable by language code. The hosted service chooses the track when both tracks share the same language code. The browser cannot access the audio stream of an embedded YouTube video. For a video without accessible captions, the audio import runs Whisper on a user-selected audio file in the page. Its first use downloads model files. Transcript files, plain text, speech playback and the original caption helper are supported.

The study dictionary contains editorial Egyptian Arabic senses, examples and estimated CEFR bands. Local suggestions prefer relevant transcript terms and familiar practice categories, mixing levels and excluding saved or known terms. WebLLM can explain other selections and generate suggestions inside the site. The first opt-in downloads Qwen weights to a WebGPU-capable device. Model output is validated, and failures are shown in the app.

## Optional local backend

Run Python 3.10+ from the project root. Install the caption dependency with `python -m pip install "youtube-transcript-api>=1.2,<2"`, run `python server.py` and open http://127.0.0.1:8787. The server tries English creator tracks before automatic tracks. It falls back to the hosted caption service in the UI. To use local AI, install Ollama, pull `qwen2.5:3b` and start Ollama on its default local port. Set RTS_MODEL to select another installed model.

For automatic local speech recognition from accessible video audio, install yt-dlp and faster-whisper, make yt-dlp available on PATH, set RTS_WHISPER=1 and restart the server. The first transcription downloads base.en. Downloads and transcription need sufficient disk, time and an accessible video. Model and service failures are displayed. The local backend binds only to 127.0.0.1. Localhost and the hosted origin have separate browser storage.

## Practice studios and private service

Open the learning navigation on the existing homepage. Speaking and shadowing recordings use IndexedDB on the current browser. Whisper decodes speech locally. Written feedback and histories use the original browser profile. Speech recognition and tutor corrections do not produce phoneme scores. Reader voices depend on the device. Browser model downloads need storage and network access. The conversation microphone sends audio to Google only during a consented live session. Recorded fallback turns use local Whisper, text inference, then device speech. Nothing requires leaving the learning page.

To run the optional private service, install Python 3.11+, then run:

    python -m pip install -r requirements-service.txt
    python -c "import secrets,hashlib; k=secrets.token_urlsafe(32); print('Personal access token:',k); print('Store this digest:',hashlib.sha256(k.encode()).hexdigest())"

Create a separate random access token per person. In backend secrets set RTS_ACCOUNTS to a JSON object such as {"learner1":"the SHA-256 digest"}. Give each learner only their own access token. Set RTS_DB to a writable private SQLite file on a persistent volume outside the website directory. The service automatically initializes owner-scoped backups, usage counters and cached tutor replies. Existing browser records require no migration. Use Connection to explicitly back up or restore a profile. Each person should use a separate browser profile on shared computers.

For Gemini use an **unbilled** Google project, set GEMINI_API_KEY and explicitly set RTS_UNBILLED_GOOGLE_PROJECT=1 only after verifying billing is disabled. Choose available models in that project's AI Studio and set GEMINI_TEXT_MODEL and GEMINI_LIVE_MODEL. GEMINI_API_VERSION defaults to v1beta. For OpenRouter set OPENROUTER_API_KEY and optionally OPENROUTER_MODEL (defaults to openrouter/free, only this router or a :free model is allowed). With no provider configured the private tutor reports unavailable. Two practice hours per day depend on actual quotas. No paid fallback is implemented. Set RTS_DAILY_TEXT and RTS_DAILY_LIVE to daily per-account request and grant caps (defaults 40 and 8).

Run locally using **uvicorn service:app --host 127.0.0.1 --port 8790** alongside the frontend. To deploy the service, run the same command with --host 0.0.0.0 and your host's assigned port, behind HTTPS, with RTS_DB on persistent storage. Set RTS_ORIGINS to the exact comma-separated frontend origins. Do not serve the service working directory as static files. In the site's Connection panel enter the HTTPS service origin and your personal access token. Provider keys are set only in the host's secret settings. The Pages site deploys from main separately. Back up the database before moving services.

Optional pronunciation assessments require an Azure Speech F0 resource, AZURE_SPEECH_KEY, AZURE_SPEECH_REGION and RTS_AZURE_F0=1. The user consents per recording and the service validates 16 kHz mono WAV up to 30 seconds before forwarding it. Recordings are not retained on the server. RTS_DAILY_PRONUNCIATION caps daily requests per account.

Speaking assessments retain the recording for replay from Learning Progress on the same browser. Deleting the session removes its saved clip. The current recorder draft can also be cleared separately. Account backup contains structured history and vocabulary, not audio.

## Start on Render Free

[Deploy the existing backend to Render Free](https://render.com/deploy?repo=https://github.com/karimelgamal119-boop/karimelgamal119-boop.github.io). The blueprint provisions one free Python web service. It can start before you add any provider credentials. After the build succeeds, open the service's /ready endpoint. In Read to Speak → Connection, use the assigned HTTPS service address and the auto-generated RTS_OWNER_TOKEN from Render's Environment tab. Keep this owner token private. Add provider credentials only in the backend environment.

Free instances can sleep between visits. Their filesystem is temporary. The blueprint disables cloud backups and keeps the browser copy as the durable study history. Server caches and usage counters can reset when the instance restarts. Always use unbilled provider projects with this configuration. To enable cloud backup, first configure durable storage and only then remove RTS_EPHEMERAL_STORAGE.

## Personal practice with GitHub Codespaces

Open https://codespaces.new/karimelgamal119-boop/karimelgamal119-boop.github.io and create a two-core codespace on main. Dependencies install and the API starts on port 8790. Use the Ports panel to open its /ready endpoint. To connect the original github.io frontend, set visibility of port 8790 to Public and copy its HTTPS forwarded address. Only the service readiness route is public without authentication. Enter the forwarded address under Connection in the existing site. The personal access token is generated in the codespace. View it in your private terminal with `cat ~/.read-to-speak/owner-token` and paste it into the site's personal access token field. Keep it out of chat and git.

Configure provider keys as GitHub **Codespaces secrets** scoped to this repository. Use GEMINI_API_KEY, GEMINI_TEXT_MODEL, and GEMINI_LIVE_MODEL for Gemini. Set RTS_UNBILLED_GOOGLE_PROJECT=1 only after verifying billing is disabled for that Google project. Restart the codespace after adding secrets. The source and key storage are separate. Stop the codespace after practice. The API goes offline whenever the codespace stops. Deleting or rebuilding the container can erase its home directory; the browser retains its local practice history.
