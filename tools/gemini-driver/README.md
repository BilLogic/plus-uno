# Gemini driver

Temporary scripts for a long batch job; delete with the branch when it ends. Not for `main`.

- `drive.py ticket N | pr N | task NAME --title T --brief F | queue FILE`: Gemini builds, reviews and opens the pull request. Never merges. Needs `DRIVE_PAUSE_USD`.
- `batch.sh <name> <pr>...`: combines reviewed pull request heads into one draft pull request.
- `waitbatch.sh <name> <batch pr>`: waits for checks, then `landbatch.sh` merges it with a merge commit if all pass and nothing moved.
