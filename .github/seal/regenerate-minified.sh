#!/usr/bin/env bash
# Minified bundles are build outputs: rebuild X.js from X.src.js for every
# X.src.js that differs from upstream highcharts-dist v13.0.0, with upstream's
# minifier (@swc/core 1.15.4, highcharts/highcharts v13.0.0 package-lock).
# Every other file stays byte-identical to the release.
# Usage: regenerate-minified.sh [tree] (default: current directory)
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cd "${1:-.}"
work="${RUNNER_TEMP:-/tmp}/seal-minify"
mkdir -p "$work"
git fetch --quiet --no-tags --depth=1 https://github.com/highcharts/highcharts-dist.git \
    +refs/tags/v13.0.0:refs/seal/upstream-v13.0.0
npm install --silent --no-audit --no-fund --prefix "$work" @swc/core@1.15.4
git diff --name-only --no-renames refs/seal/upstream-v13.0.0 -- '*.src.js' ':!es-modules' \
    > "$work/changed.txt"
cat "$work/changed.txt"
node "$here/minify.cjs" "$work/node_modules" < "$work/changed.txt"
