#!/bin/bash
# batch.sh <name> <pr>...: merge PR heads onto main on a temporary branch, open a draft PR so CI tests them together.
R=${REPO:-$(git rev-parse --show-toplevel)}; S=${STATE:-$HOME/.batch}; mkdir -p $S; W=$S/wt-batch; N=$1; shift; cd $R
git worktree remove --force $W 2>/dev/null; git fetch -q origin main; M=$(git rev-parse FETCH_HEAD); git worktree add -q --detach $W $M || exit 1; echo "main $M" | tee $S/batch-$N.txt
for p in "$@"; do git fetch -q origin pull/$p/head; B=$(git rev-parse FETCH_HEAD); if git -C $W merge --no-edit -q $B >/dev/null 2>&1; then echo "ok $p $B" | tee -a $S/batch-$N.txt; else C=$(git -C $W diff --name-only --diff-filter=U); if [ -n "$C" ] && ! echo "$C" | grep -qvE "^design-system/(agent-views/.*(index\.md|ds-index\.json)|figma/token-registry\.json)$"; then echo "$C" | while read -r f; do git -C $W checkout --theirs -- "$f"; git -C $W add -- "$f"; done; git -C $W commit --no-edit -q; echo "ok $p $B" | tee -a $S/batch-$N.txt; else echo "CONFLICT $p $(git -C $W diff --name-only --diff-filter=U | tr '\n' ' ')"; git -C $W merge --abort; fi; fi; done
for d in . design-system agents/uno-bot; do ln -sfn $R/$d/node_modules $W/$d/node_modules; done
(cd $W && npm run -s regenerate 2>&1 | tail -1; git status --short | grep -v node_modules | head); git -C $W add -u; git -C $W diff --cached --quiet || git -C $W commit -q -m "Regenerate for batch $N" -m "Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>"; echo "tree $(git -C $W rev-parse HEAD^{tree})" | tee -a $S/batch-$N.txt
git -C $W push -q origin HEAD:refs/heads/ci/$N 2>&1 | tail -1
L=$(grep '^ok' $S/batch-$N.txt | awk '{printf "- #%s at `%s`\n",$2,substr($3,1,8)}')
gh pr create --draft --head ci/$N --base main --title "Batch of reviewed changes ($N)" --body "Tests these PRs together on \`main\`. When every check passes, this pull request merges with a merge commit, which marks each one below as merged.

$L

🤖 Generated with [Claude Code](https://claude.com/claude-code)" | tail -1
git worktree remove --force $W
