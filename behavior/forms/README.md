# Stress test: forms and inputs

For ticket #4239. A report, not a product change: `failures.md` says what breaks, and `coverage.md` says what was tried.

Run every failing script, from the top of the repo after `npm ci`:

```bash
node behavior/forms/run.mjs
```

Or some of them, ten times each:

```bash
node behavior/forms/run.mjs 11 18 --times 10
```

A script "fails" while its bug is there and "passes" once it is fixed. "BROKEN" means the script itself needs a look. `--noise` lists the console errors and warnings.

- `failing/`: at least one script for each failure, by number.
- `pages/`: the throwaway pages they open, drawn with the real components. They build themselves on first use.
- `sweeps/`: the wide runs behind `coverage.md`. Each prints only what looks odd, and an odd line is a lead, not a finding.

It uses the Chromium at `/opt/pw-browsers/chromium` if there is one, or the one `CHROME` names. Set `SB_DIR` to a built Storybook to open stories too.
