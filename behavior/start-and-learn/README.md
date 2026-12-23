# Stress test: log-in, onboarding and training

Ticket #4246. Start with `failures.md`. `coverage.md` says what went through which test.

## Run it again

The scripts drive `Stress.stories.jsx`, which isn't part of the product. Build it in a scratch checkout, not here:

```bash
cp behavior/start-and-learn/Stress.stories.jsx design-system/src/screens/training/
```

```bash
npx storybook build --config-dir .storybook -o /tmp/stress
```

```bash
python3 -m http.server 4310 --directory /tmp/stress
```

Then, in another terminal, run one script or all of them:

```bash
node behavior/start-and-learn/repro/02-leave-while-reading.cjs
```

```bash
behavior/start-and-learn/repro/run.sh
```

`FAIL` means the failure is still there, with how many tries failed. `PASS` means it's fixed. One line in 13 passes today on a quiet machine: typing at 20 ms apart is there to compare with.

- `STRESS_URL`: another address than `http://localhost:4310`.
- `CHROMIUM`: a browser to use, if Playwright's own isn't installed.
- `JOBS`: how many scripts run at once (4). Use 2 on a small machine; a busy one makes 13 look worse.
- `repro/console.cjs` lists console messages from every story in scope.
