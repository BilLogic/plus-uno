#!/usr/bin/env bash
# Puts @ui-sdk/core and @ui-sdk/react, at the locked version, in node_modules,
# for a GitHub job that reads their files, and runs only what a script test imports. Only `@ui-sdk` is
# linked: the peers in its closure are not needed for reading.
set -euo pipefail
pins=$(node scripts/lock-closure.mjs @ui-sdk/core @ui-sdk/react)
echo "Pinned: $pins"
# shellcheck disable=SC2086 -- one argument per package
npm install --prefix "$RUNNER_TEMP/ui-sdk" --no-save --no-audit --no-fund --ignore-scripts --omit=optional $pins
if [ -e node_modules/@ui-sdk ] || [ -L node_modules/@ui-sdk ]; then
  echo "::error::node_modules/@ui-sdk already exists; refusing to replace it with the locked one"
  exit 1
fi
mkdir -p node_modules
ln -s "$RUNNER_TEMP/ui-sdk/node_modules/@ui-sdk" node_modules/@ui-sdk
