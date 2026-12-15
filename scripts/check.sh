#!/usr/bin/env bash
set -euo pipefail

TIER="${1:---submit}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

case "$TIER" in
  --fast)
    echo "[check:fast] cargo test --workspace --quiet"
    cargo test --workspace --quiet
    ;;
  --submit)
    echo "[check:submit] cargo fmt --check"
    cargo fmt --all -- --check
    echo "[check:submit] cargo clippy"
    cargo clippy --workspace --all-targets -- -D warnings
    echo "[check:submit] cargo test --workspace"
    cargo test --workspace --quiet
    echo "[check:submit] arena health"
    cargo run -q --bin arena -- health > /dev/null
    echo "[check:submit] traceability gate"
    node ./scripts/traceability.mjs --check
    echo "[check:submit] ALL GREEN"
    ;;
  --full)
    "$0" --submit
    echo "[check:full] release check"
    cargo check --workspace --release
    echo "[check:full] ALL GREEN"
    ;;
  *)
    echo "usage: ./scripts/check.sh [--fast | --submit | --full]" >&2
    exit 2
    ;;
esac
