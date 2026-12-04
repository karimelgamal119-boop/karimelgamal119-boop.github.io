#!/usr/bin/env bash
set -eu
umask 077
state_dir="$HOME/.read-to-speak"
mkdir -p "$state_dir"
if [ ! -s "$state_dir/owner-token" ]; then
    python -c 'import secrets; print(secrets.token_urlsafe(36))' > "$state_dir/owner-token"
fi
export RTS_OWNER_TOKEN="$(cat "$state_dir/owner-token")"
export RTS_DB="$state_dir/studio.sqlite3"
if curl -fsS http://127.0.0.1:8790/ready >/dev/null 2>&1; then exit 0; fi
nohup python -m uvicorn service:app --host 0.0.0.0 --port 8790 > "$state_dir/backend.log" 2>&1 </dev/null &
for attempt in {1..40}; do
    if curl -fsS http://127.0.0.1:8790/ready >/dev/null 2>&1; then exit 0; fi
    sleep 0.5
done
echo 'API startup failed. Inspect ~/.read-to-speak/backend.log.' >&2
exit 1
