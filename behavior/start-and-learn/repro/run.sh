#!/bin/sh
# Runs every script, four at a time. FAIL means the failure is still there.
cd "$(dirname "$0")" && ls [0-9]*.cjs | xargs -P "${JOBS:-4}" -I{} sh -c 'out=$(node {} 2>&1); printf "== %s\n%s\n" "{}" "$out"'
