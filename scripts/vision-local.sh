#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [[ -z "${OPENAI_API_KEY:-}" ]]; then
  read -rsp 'OpenAI API key (hidden, held in memory only): ' OPENAI_API_KEY
  echo
fi
[[ -n "$OPENAI_API_KEY" ]] || exit 1
export OPENAI_API_KEY LAUNCH_STUDIO_VISION=1 STUDIO_LOCAL_TRIAL=1
STUDIO_ACCESS_TOKEN=$(node -p 'require("crypto").randomBytes(24).toString("hex")')
export STUDIO_ACCESS_TOKEN
printf 'Private session token for the Studio panel: %s\n' "$STUDIO_ACCESS_TOKEN"
exec node scripts/with-app-env.mjs vite dev --host 127.0.0.1 --port 4188 --strictPort
