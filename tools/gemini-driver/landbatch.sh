#!/bin/bash
# landbatch.sh <name> <batch pr>: merge the batch PR itself (merge commit) if all checks pass and nothing moved.
S=${STATE:-$HOME/.batch}; mkdir -p $S; cd ${REPO:-$(git rev-parse --show-toplevel)}; F=$S/batch-$1.txt; B=$2
n=$(gh pr checks $B | awk -F'\t' '$2=="pass"' | wc -l); [ "$n" -ge 9 ] || { echo "STOP only $n passes"; exit 1; }
bad=$(gh pr checks $B | awk -F'\t' '$2!="pass" && $2!="skipping"'); [ -z "$bad" ] || { echo "STOP not green"; echo "$bad"; exit 1; }
git fetch -q origin main; [ "$(git rev-parse FETCH_HEAD)" = "$(awk '/^main/{print $2}' $F)" ] || { echo "STOP main moved"; exit 1; }
while read -r _ p h; do [ "$(gh pr view $p --json headRefOid -q .headRefOid)" = "$h" ] || { echo "STOP $p moved"; exit 1; }; done < <(grep '^ok' $F)
H=$(gh pr view $B --json headRefOid -q .headRefOid); git fetch -q origin $H; [ "$(git rev-parse $H^{tree})" = "$(awk '/^tree/{print $2}' $F)" ] || { echo "STOP batch head is not the built tree"; exit 1; }
gh pr ready $B >/dev/null; gh pr merge $B --merge --match-head-commit $H || exit 1
sleep 20; while read -r _ p h; do echo "$p $(gh pr view $p --json state -q .state </dev/null)"; done < <(grep '^ok' $F)
