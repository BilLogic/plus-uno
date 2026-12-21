#!/usr/bin/env bash
#
# run-review-checks.sh — Run PLUS convention checks against a directory.
#
# Usage:
#   bash skills/uno-review/scripts/run-review-checks.sh <target-dir>
#
# Example:
#   bash skills/uno-review/scripts/run-review-checks.sh prototypes/onboarding-flow/src
#
# Output: PASS / WARN / FAIL for each check.

set -euo pipefail

TARGET="${1:?Usage: run-review-checks.sh <target-dir>}"

if [ ! -d "$TARGET" ]; then
    echo "Error: '$TARGET' is not a directory"
    exit 1
fi

PASS=0
WARN=0
FAIL=0

pass() { echo "  PASS  $1"; PASS=$((PASS+1)); }
warn() { echo "  WARN  $1"; WARN=$((WARN+1)); }
fail() { echo "  FAIL  $1"; FAIL=$((FAIL+1)); }
count_matches() { wc -l <<< "$1" | tr -d ' '; }

echo "PLUS Review Checks: $TARGET"
echo "==="

# 1. Escapes from the design system: raw literals, raw controls, deep imports,
#    unknown components, props and tokens, primitive reads, Font Awesome Pro and
#    retired names. One checker owns the
#    definition (ADR-039); rules: docs/engineering/ds-usage-rules.md.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd -P)"
if ESCAPES=$(node "$REPO_ROOT/scripts/check-ds-usage.mjs" "$(cd "$TARGET" && pwd)" 2>&1); then
    pass "No escapes from the design system (check:ds-usage)"
    if grep -q "(warning)" <<< "$ESCAPES"; then
        warn "check:ds-usage warnings:"
        grep -B3 "(warning)" <<< "$ESCAPES" | head -12
        echo ""
    fi
else
    fail "Escapes from the design system (check:ds-usage):"
    echo "$ESCAPES" | head -40
    echo ""
fi

# 2. Design-system files: every interactive component has an agent layer
#    (rules: docs/engineering/ds-usage-rules.md; prototypes are held to
#    ds/no-raw-control above). The check reads the whole design system, so a
#    failure may name a component outside the target.
case "$(cd "$TARGET" && pwd -P)/" in
    "$REPO_ROOT"/design-system/*)
        if LAYER=$(node "$REPO_ROOT/scripts/check-agent-layer.mjs" 2>&1); then
            pass "Every interactive component has an agent layer (check:agent-layer)"
        else
            fail "Interactive component without an agent layer (check:agent-layer):"
            echo "$LAYER" | head -40
            echo ""
        fi
        ;;
esac

echo "==="
echo "Results: $PASS passed, $WARN warnings, $FAIL failures"

if [ "$FAIL" -gt 0 ]; then
    echo "STATUS: FAIL"
    exit 1
elif [ "$WARN" -gt 0 ]; then
    echo "STATUS: WARN"
    exit 0
else
    echo "STATUS: PASS"
    exit 0
fi
