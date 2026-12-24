#!/bin/bash
# waitbatch.sh <name> <batch pr>: wait for every check, then merge the batch via landbatch.sh; exit with the outcome.
cd ${REPO:-$(git rev-parse --show-toplevel)}; S=${STATE:-$HOME/.batch}; mkdir -p $S
while :; do
  out=$(gh pr checks $2)
  [ "$(echo "$out" | wc -l)" -ge 9 ] && ! echo "$out" | awk -F'\t' '{print $2}' | grep -q pending && break
  sleep 180
done
if echo "$out" | awk -F'\t' '$2=="fail"' | grep -q .; then echo "FAILED"; echo "$out" | awk -F'\t' '$2=="fail"{print $1, $4}'; exit 1; fi
"$(dirname "$0")/landbatch.sh" $1 $2
