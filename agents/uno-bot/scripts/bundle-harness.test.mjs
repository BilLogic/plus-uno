/**
 * Membership and ordering tests for the frontmatter-driven bundler (#159).
 *
 * Deliberately dependency-free and run with plain `node --test`: the thing
 * under test is a build script that must work before anything is installed,
 * and a test that needs a toolchain to prove the prompt is correct is a test
 * that stops running the first time the toolchain breaks.
 */

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, realpathSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ARTIFACTS, assemble } from "./bundle-harness.mjs";
import { run as checkHarnessBundle } from "./check-harness-bundle.mjs";
import { frontmatter } from "../../../scripts/lib/corpus.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const checkout = path.resolve(here, "../../..");

// THE CLI TESTS RUN AGAINST A COPY, NEVER THE CHECKOUT. They provoke each
// failure by editing a file and running the bundler over the tree — and they
// used to edit this repo's own files and put them back. `node --test` runs the
// other script test files beside this one, in other processes, and several read
// the same files: `wrangler.toml` was rewritten here, and `repo-list-config.test.mjs`
// used to read it at import. `writeFileSync` truncates before it writes, so a
// reader landing in that window got an empty or half-written file — a toml with
// no `GITHUB_REPO` — and failed a test that had nothing to do with the edit.
// That is why these tests run on a copy. It holds everything the bundler reads,
// and the bundler script itself, so
// the copied script finds the copied tree as its repo root and a test's edit is
// visible to nothing outside this file.
const COPIED = [
  "AGENTS.md",
  "GLOSSARY.md",
  "skills",
  "docs",
  "scripts/lib",
  "agents/uno-bot/AGENT.md",
  "agents/uno-bot/wrangler.toml",
  "agents/uno-bot/harness-bundle.md",
  "agents/uno-bot/src/generated",
  "agents/uno-bot/scripts/bundle-harness.mjs",
];
/** Copied when present: a section root may hold nothing yet, and an empty section is legal. */
const COPIED_IF_PRESENT = ["agents/uno-bot/skills", "agents/uno-bot/scheduled-actions"];

let repoRoot, bundler, harnessTs, companionMd, referencesTs;

before(() => {
  // The real path, because macOS's tmpdir is behind a symlink: node runs the
  // copied bundler from its resolved path, and a script started under the
  // other spelling does not recognize itself as the entry point and exits 0
  // having done nothing — which every test below would read as a pass.
  repoRoot = realpathSync(mkdtempSync(path.join(tmpdir(), "harness-tree-")));
  for (const rel of COPIED) cpSync(path.join(checkout, rel), path.join(repoRoot, rel), { recursive: true });
  for (const rel of COPIED_IF_PRESENT) {
    if (existsSync(path.join(checkout, rel))) cpSync(path.join(checkout, rel), path.join(repoRoot, rel), { recursive: true });
  }
  bundler = path.join(repoRoot, "agents/uno-bot/scripts/bundle-harness.mjs");
  harnessTs = path.join(repoRoot, "agents/uno-bot/src/generated/harness.ts");
  companionMd = path.join(repoRoot, "agents/uno-bot/harness-bundle.md");
  referencesTs = path.join(repoRoot, "agents/uno-bot/src/generated/references.ts");
});

after(() => rmSync(repoRoot, { recursive: true, force: true }));

/** The value a generated .ts exports, evaluated as the Worker would: one literal after the `=`. */
const exported = (ts) => new Function(`return ${ts.slice(ts.indexOf("= ") + 2)}`)();

/** The baked reference map: name → text, the second output of the same assembly (#423). */
const references = () => exported(readFileSync(referencesTs, "utf8"));

const assembled = () => exported(readFileSync(harnessTs, "utf8"));

/** Member paths, in bundle order. The first member carries no path comment. */
const memberOrder = (text) => [...text.matchAll(/<!-- ([\w/.-]+\.md) -->/g)].map((m) => m[1]);

const embodimentOf = (rel) => {
  const src = readFileSync(path.join(repoRoot, rel), "utf8");
  return (src.match(/^embodiment:\s*(\S+)/m) || [])[1];
};

/** A path under the copy, refused if it would land in the checkout — or anywhere but the copy. */
function inCopy(rel) {
  const abs = path.resolve(repoRoot, rel);
  const within = path.relative(repoRoot, abs);
  if (repoRoot === checkout || within.startsWith("..") || path.isAbsolute(within)) {
    throw new Error(`refusing to edit ${abs}: the bundler tests edit only their copy of the tree`);
  }
  return abs;
}

/** Run the bundler against a temporarily modified copy of the repo, then always restore. */
function withFile(rel, mutate, fn) {
  const abs = inCopy(rel);
  const original = existsSync(abs) ? readFileSync(abs, "utf8") : null;
  const backup = mkdtempSync(path.join(tmpdir(), "harness-test-"));
  try {
    if (original !== null) writeFileSync(path.join(backup, "orig"), original);
    mutate(abs, original);
    return fn();
  } finally {
    if (original !== null) writeFileSync(abs, original);
    else if (existsSync(abs)) rmSync(abs);
    rmSync(backup, { recursive: true, force: true });
  }
}

test("the CLI tests edit their copy of the tree, never the checkout", () => {
  assert.notEqual(repoRoot, checkout);
  assert.throws(() => inCopy(path.join(checkout, "agents/uno-bot/wrangler.toml")), /refusing to edit/);
  assert.throws(() => inCopy("../outside"), /refusing to edit/);
  // And the copied bundler takes the copy for its repo root: a probe written
  // there fails its build, and the checkout never holds the probe.
  const rel = "docs/conventions/zz-test-copy-probe.md";
  const result = withFile(rel, (abs) => writeFileSync(abs, "# probe\n\nno frontmatter here\n"), () => {
    assert.ok(!existsSync(path.join(checkout, rel)), "the probe must not reach the checkout");
    return runBundler(["--check"]);
  });
  assert.equal(result.code, 1, "the copied bundler must read the copied tree");
  assert.match(result.out, /zz-test-copy-probe\.md/);
});

const runBundler = (args = []) => {
  try {
    return { code: 0, out: execFileSync("node", [bundler, ...args], { encoding: "utf8", stderr: "pipe" }) };
  } catch (e) {
    return { code: e.status ?? 1, out: `${e.stdout || ""}${e.stderr || ""}` };
  }
};

test("a doc marked `all` is present in the Worker bundle", () => {
  assert.equal(embodimentOf("GLOSSARY.md"), "all");
  assert.ok(
    memberOrder(assembled()).includes("GLOSSARY.md"),
    "terminology.md declares `all` but is not in the bundle",
  );
});

test("a doc marked `ide` is absent from the Worker bundle", () => {
  for (const rel of ["docs/engineering/coding.md", "docs/engineering/setup.md", "docs/connectors/overview.md"]) {
    assert.equal(embodimentOf(rel), "ide");
    assert.ok(!memberOrder(assembled()).includes(rel), `${rel} declares \`ide\` but reached the Worker bundle`);
  }
});

/** The seven bot skills, each a folder under agents/uno-bot/skills. */
const BOT_SKILLS = [
  "critique-a-design",
  "draft-a-prd",
  "file-a-ticket",
  "find-the-right-person",
  "prepare-the-call",
  "relay-a-message",
  "share-out",
];

test("the uno skills are IDE workflows: nothing under skills/ reaches the prompt or the map", () => {
  const members = memberOrder(assembled());
  const map = references();
  assert.deepEqual(members.filter((m) => m.startsWith("skills/")), [], "an uno skill file reached the prompt");
  assert.deepEqual(Object.keys(map).filter((n) => n.startsWith("uno-")), [], "an uno skill file reached the map");
  for (const skill of ["research", "synthesize", "prototype", "publish", "review", "maintain"]) {
    assert.equal(embodimentOf(`skills/uno-${skill}/references/method.md`), "ide", `uno-${skill}'s method is IDE-only`);
  }
});

test("every bot skill's body is in the map under its folder name, and its pointer is in the prompt", () => {
  const prompt = assembled();
  const map = references();
  for (const name of BOT_SKILLS) {
    assert.ok(name in map, `${name} is missing from the reference map`);
    assert.ok(prompt.includes(`**${name}** — `), `${name} has no pointer line in the prompt`);
    assert.ok(!prompt.includes(map[name]), `${name}'s body reached the prompt`);
  }
});

test("sections stay in declared order: constitution, persona, bot skills, then docs", () => {
  const members = memberOrder(assembled());
  // AGENTS.md is member 0 and carries no path comment, so GLOSSARY.md — the
  // constitution section's second member — is the first commented one.
  assert.equal(members[0], "GLOSSARY.md", "the constitution section must come first");
  assert.equal(members[1], "agents/uno-bot/AGENT.md", "the persona must follow the constitution");

  const prompt = assembled();
  const pointers = prompt.indexOf("<!-- bot-skills — read_reference by name -->");
  assert.ok(pointers > prompt.indexOf("<!-- agents/uno-bot/AGENT.md -->"), "the bot skills must follow the persona");
  assert.ok(pointers < prompt.indexOf("<!-- docs/"), "a docs/ section member was bundled before the bot skills");

  const firstConnector = members.findIndex((m) => m.startsWith("docs/connectors/"));
  const firstEngineering = members.findIndex((m) => m.startsWith("docs/engineering/"));
  // The engineering section can be empty in the prompt: its one Worker-read
  // doc, the automations registry, is disclosed.
  assert.ok(firstEngineering === -1 || firstConnector < firstEngineering, "connectors must precede engineering");
});

test("frontmatter never reaches the prompt", () => {
  const text = assembled();
  assert.ok(!text.includes("\nembodiment:"), "an `embodiment:` line survived into the system prompt");
  assert.ok(!/\n---\nembodiment/.test(text), "a frontmatter block survived into the system prompt");
});

test("a doc under a section root with no embodiment fails the build", () => {
  const rel = "docs/conventions/zz-test-undeclared.md";
  const result = withFile(rel, (abs) => writeFileSync(abs, "# probe\n\nno frontmatter here\n"), () => runBundler());
  assert.equal(result.code, 1, "an undeclared doc must fail the build, not default to unbundled");
  assert.match(result.out, /declare no `embodiment`/);
  assert.match(result.out, /zz-test-undeclared\.md/);
});

test("a doc under skills/ with no embodiment fails the build", () => {
  const rel = "skills/uno-review/references/zz-test-undeclared.md";
  const result = withFile(rel, (abs) => writeFileSync(abs, "# probe\n\nno frontmatter here\n"), () => runBundler());
  assert.equal(result.code, 1, "skills/ is walked for the declaration rule, though it ships nothing");
  assert.match(result.out, /declare no `embodiment`/);
  assert.match(result.out, /zz-test-undeclared\.md/);
});

test("a doc under skills/ that asks to ship fails the build: those docs are IDE-only", () => {
  const rel = "skills/uno-review/references/zz-test-ships.md";
  const result = withFile(rel, (abs) => writeFileSync(abs, "---\nembodiment: all\n---\n# probe\n"), () => runBundler());
  assert.equal(result.code, 1);
  assert.match(result.out, /zz-test-ships\.md/);
  assert.match(result.out, /embodiment: ide/);
});

test("--check fails on a stale artifact and writes nothing", () => {
  const before = readFileSync(harnessTs, "utf8");
  const result = withFile(
    "agents/uno-bot/src/generated/harness.ts",
    (abs) => writeFileSync(abs, 'export const HARNESS = "stale";\n'),
    () => {
      const r = runBundler(["--check"]);
      return { ...r, after: readFileSync(harnessTs, "utf8") };
    },
  );
  assert.equal(result.code, 1, "--check must fail on a stale artifact");
  assert.equal(result.after, 'export const HARNESS = "stale";\n', "--check must not write");
  assert.equal(readFileSync(harnessTs, "utf8"), before, "the artifact was not restored");
});

test("the bundler names no individual file", () => {
  const src = readFileSync(bundler, "utf8");
  const code = src
    .split("\n")
    .filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*"))
    .join("\n");
  assert.ok(!/SKILL_PATHS/.test(code), "SKILL_PATHS must be gone");
  assert.ok(!/NOT_BUNDLED/.test(code), "NOT_BUNDLED must be gone");
  assert.ok(!/["']skills\/uno-\w+/.test(code), "the bundler must not name a skill file");
  assert.ok(!/["']docs\/conventions\/\w+\.md/.test(code), "the bundler must not name a convention file");
});

// ── Char budgets (#161) ──────────────────────────────────────────────────────
//
// Budgets are asserted on the BUNDLED BODY, so these tests pad a file and check
// the bundler refuses. They run `--check` rather than a bare bundle: the budget
// gate sits ahead of the artifact write, so a padded run must fail before it can
// touch `harness.ts` — which is also what these assertions prove.

/** Enough filler to blow a budget, in lines that trip no other guard. */
const padding = (chars) => `\n${"padding padding padding padding\n".repeat(Math.ceil(chars / 32))}`;

test("a persona over its char budget fails the build", () => {
  const rel = "agents/uno-bot/AGENT.md";
  const before = readFileSync(harnessTs, "utf8");
  const result = withFile(rel, (abs, original) => writeFileSync(abs, original + padding(28_000)), () =>
    runBundler(["--check"]),
  );
  assert.equal(result.code, 1, "a persona over budget must fail the build");
  assert.match(result.out, /over its char budget/i);
  assert.match(result.out, /AGENT\.md/);
  assert.match(result.out, /22,048/, "the failure must name the budget");
  assert.match(result.out, /over by [\d,]+/, "the failure must name the overrun");
  assert.equal(readFileSync(harnessTs, "utf8"), before, "a failing budget must not write the artifact");
});

test("a bot skill over its char budget fails the build", () => {
  const rel = "agents/uno-bot/skills/draft-a-prd/SKILL.md";
  const result = withFile(rel, (abs, original) => writeFileSync(abs, original + padding(5_000)), () =>
    runBundler(["--check"]),
  );
  assert.equal(result.code, 1, "a bot skill over budget must fail the build");
  assert.match(result.out, /draft-a-prd\/SKILL\.md/);
  assert.match(result.out, /5,000/, "the failure must name the budget");
  assert.match(result.out, /over by [\d,]+/, "the failure must name the overrun");
});

test("an assembled bundle over its char budget fails the build", () => {
  // Padded into a doc that carries no per-file budget of its own, so the bundle
  // budget is what fails — not a file budget standing in for it. A connector,
  // because it is always in the prompt: a method padded here would land in the
  // reference map instead once it is disclosed (#424), and the ceiling would
  // never see it.
  const rel = "docs/connectors/figma/overview.md";
  const result = withFile(rel, (abs, original) => writeFileSync(abs, original + padding(200_000)), () =>
    runBundler(["--check"]),
  );
  assert.equal(result.code, 1, "an oversized bundle must fail the build");
  assert.match(result.out, /assembled bundle/i);
  assert.match(result.out, /over by [\d,]+/, "the failure must name the overrun");
});

// ── The constitution's budget is soft (2026-09-30) ──────────────────────────
//
// Bill's call: a constitution file over its 20,000 warns — named, with the
// overrun — and the build goes on. The ceiling does not soften with it, so a
// constitution that swells the whole bundle past 175,500 still fails.

/** An always-loaded doc with a long bundled middle, to take padding back out of. */
const OFFSET_DOC = "docs/connectors/slack/overview.md";

/** `text` with `n` chars cut from the first line break past its middle whose cut
 *  crosses no `ide-only` marker — inside the bundled body, clear of the
 *  frontmatter, and never leaving half a marker pair, which the bundler rejects.
 *  The offset doc has ide-only blocks mid-body, so a cut length that tracks
 *  AGENTS.md's size would otherwise straddle one whenever that size moved. */
function withoutChars(text, n) {
  let at = text.indexOf("\n", Math.floor(text.length / 2));
  while (at !== -1 && /<!-- \/?ide-only -->/.test(text.slice(at, at + n))) at = text.indexOf("\n", at + 1);
  assert.ok(at !== -1, `no ${n}-char cut in the offset doc avoids an ide-only marker`);
  return text.slice(0, at) + text.slice(at + n);
}

/** Run the bundler bare and put the three artifacts back, whatever it wrote. */
function runBundlerRestoring(args = []) {
  const saved = ARTIFACTS.map(({ rel }) => [inCopy(rel), readFileSync(inCopy(rel), "utf8")]);
  try {
    const r = spawnSync("node", [bundler, ...args], { encoding: "utf8" });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  } finally {
    for (const [abs, text] of saved) writeFileSync(abs, text);
  }
}

test("a constitution file over its char budget warns and the build goes on", () => {
  // Enough to clear 20,000 and nowhere near the ceiling's headroom.
  const rel = "AGENTS.md";
  const size = frontmatter(readFileSync(path.join(repoRoot, rel), "utf8")).body.length;
  const pad = padding(Math.max(0, 20_000 - size) + 500);
  // The padding is taken back out of another always-loaded doc, so the bundle
  // stays the size it is and only the constitution's own budget is under test.
  // Without it the test quietly held the ceiling ~2,500 chars below 175,500.
  const padded = (body) =>
    withFile(rel, (abs, original) => writeFileSync(abs, original + pad), () =>
      withFile(OFFSET_DOC, (abs, original) => writeFileSync(abs, withoutChars(original, pad.length)), body),
    );

  const assembly = padded(() => assemble({ repoRoot }));
  const errors = assembly.findings.filter((f) => (f.severity ?? "error") === "error");
  assert.deepEqual(errors, [], "an over-budget constitution must not be an error");
  const warning = assembly.findings.find((f) => f.severity === "warning" && /constitution/.test(f.message));
  assert.ok(warning, "an over-budget constitution must be reported as a warning");
  assert.match(warning.message, /AGENTS\.md/);
  assert.match(warning.message, /20,000/, "the warning must name the budget");
  assert.match(warning.message, /over by [\d,]+/, "the warning must name the overrun");
  assert.ok(assembly.manifest, "the assembly must still run to the end");

  const cli = padded(() => runBundlerRestoring());
  assert.equal(cli.code, 0, `an over-budget constitution must not fail the build:\n${cli.out}`);
  assert.match(cli.out, /AGENTS\.md \(constitution\): [\d,]+ chars against a budget of 20,000 — over by [\d,]+/);
});

test("a constitution that pushes the assembled bundle over the ceiling still fails", () => {
  // A bare run, so nothing but the ceiling can fail it: `--check` would also
  // fail on the stale artifacts a passing run leaves behind.
  const rel = "AGENTS.md";
  const result = withFile(rel, (abs, original) => writeFileSync(abs, original + padding(200_000)), () =>
    runBundlerRestoring(),
  );
  assert.equal(result.code, 1, "the ceiling must fail whichever doc carried the chars");
  assert.match(result.out, /constitution's soft char budget/, "the soft overrun is still reported");
  assert.match(result.out, /assembled bundle is over its char budget/);
  assert.match(result.out, /175,500/, "the failure must name the ceiling");
  assert.match(result.out, /over by [\d,]+/, "the failure must name the overrun");
});

// ── The floor (#418) ─────────────────────────────────────────────────────────
//
// The ceiling stops a bundle from growing past what the model can attend to.
// The floor stops it from SHRINKING past what the Gemini cache in force will
// hold: under the minimum the prompt silently ships at full price. Which
// minimum is in force follows `GEMINI_REGION` in wrangler.toml — `global` runs
// on Google's implicit cache (4,096 tokens, 16,384 chars), a region creates the
// explicit cache (provisional 131,072 chars) — so the tests below name each
// branch by fixing the region, and one runs against the committed region so the
// active floor is proven to trip, whichever it is.

const wranglerToml = "agents/uno-bot/wrangler.toml";

/** The floor the committed wrangler.toml selects. Stated here independently of the bundler
 *  so a bundler that picked the wrong branch could not agree with the test. */
const activeFloor = () => {
  const region = readFileSync(path.join(repoRoot, wranglerToml), "utf8").match(/^GEMINI_REGION\s*=\s*"([^"]+)"/m)[1];
  return region === "global"
    ? { value: 16_384, margin: 4_000, label: "16,384 + 4,000 (implicit cache, GEMINI_REGION global)" }
    : { value: 131_072, margin: 4_000, label: `131,072 + 4,000 (explicit cache, GEMINI_REGION ${region})` };
};

/** wrangler.toml with its GEMINI_REGION line rewritten to `region`. */
const withRegion = (region) => (abs, original) =>
  writeFileSync(abs, original.replace(/^GEMINI_REGION\s*=\s*"[^"]+"/m, `GEMINI_REGION = "${region}"`));

/** A doc reduced to its frontmatter: still a member (embodiment intact), zero body. */
const frontmatterOnly = (abs, original) => {
  const end = original.indexOf("\n---", 4);
  writeFileSync(abs, original.slice(0, end + 4) + "\n");
};

/** `withFile` over a list, innermost last; every file is restored whatever `fn` does. */
const withFiles = (rels, mutate, fn) =>
  rels.length === 0 ? fn() : withFile(rels[0], mutate, () => withFiles(rels.slice(1), mutate, fn));

/** Every member but the first (AGENTS.md, which carries no path comment): emptied together they
 *  leave ~10k chars, under either floor. The implicit floor is low enough that no three docs
 *  can trip it — so the trip has to cut nearly the whole bundle, which is the honest shape of
 *  the cliff it guards. */
const allButFirstMember = () => memberOrder(assembled());

test("an assembled bundle under the ACTIVE char floor fails the build", () => {
  const before = readFileSync(harnessTs, "utf8");
  const floor = activeFloor();
  const result = withFiles(allButFirstMember(), frontmatterOnly, () => runBundler(["--check"]));
  assert.equal(result.code, 1, "a bundle under the floor must fail the build");
  assert.match(result.out, /under its char floor/i);
  assert.ok(result.out.includes(`floor of ${floor.label}`), `the failure must name the active floor:\n${result.out}`);
  assert.match(result.out, /short by [\d,]+/, "the failure must name the shortfall");
  assert.equal(readFileSync(harnessTs, "utf8"), before, "a failing floor must not write the artifact");
});

test("GEMINI_REGION `global` selects the implicit-cache floor", () => {
  const result = withFile(wranglerToml, withRegion("global"), () =>
    withFiles(allButFirstMember(), frontmatterOnly, () => runBundler(["--check"])),
  );
  assert.equal(result.code, 1);
  assert.match(result.out, /floor of 16,384 \+ 4,000 \(implicit cache, GEMINI_REGION global\)/);
  assert.match(result.out, /implicit cache holds none of the prompt/, "the consequence must be the implicit cache's");
});

test("a regional GEMINI_REGION selects the explicit-cache floor", () => {
  // Docs emptied take the committed bundle under 131k — several, not
  // one, because no single member is large enough, and because a floor that one
  // missing doc could trip would be a ceiling in disguise.
  //
  // IT WAS THREE UNTIL #576, FOUR UNTIL #593. The corpus grows, and each time
  // the margin is ground away this fixture fails for a reason that has nothing
  // to do with the floor logic it guards: in #576 two rows added to the glossary
  // put the emptied bundle back over the floor, and the deep-module batch
  // #592-#625 did it again by adding a glossary row per module landed.
  // `figma/overview.md` is the fifth member for the reason `supabase/overview.md` was the
  // fourth: about 6.8k of real headroom rather than the next hairline. If this
  // trips again, add another member rather than trimming prose to fit a
  // fixture — the bundle growing is the healthy direction, and the thing under
  // test is the bundler's refusal, not the corpus's size.
  //
  // It tripped again when the persona learned the relayed DM, and
  // `engineering/operations.md` became the sixth member. That doc is now a
  // disclosed reference, so it left the baseline and the fixture together and
  // the gap to the floor is unchanged; the list no longer needs it.
  const result = withFile(wranglerToml, withRegion("us-central1"), () =>
    withFiles(
      [
        "docs/connectors/notion/overview.md",
        "docs/connectors/slack/overview.md",
        "docs/connectors/supabase/blueprint-navigation.md",
        "docs/connectors/supabase/overview.md",
        "docs/connectors/figma/overview.md",
      ],
      frontmatterOnly,
      () => runBundler(["--check"]),
    ),
  );
  assert.equal(result.code, 1);
  assert.match(result.out, /floor of 131,072 \+ 4,000 \(explicit cache, GEMINI_REGION us-central1\)/);
  assert.match(result.out, /cannot create its explicit context cache/, "the consequence must be the explicit cache's");
});

test("a wrangler.toml with no GEMINI_REGION fails the build, naming the line", () => {
  const result = withFile(
    wranglerToml,
    (abs, original) => writeFileSync(abs, original.replace(/^GEMINI_REGION\s*=\s*"[^"]+"\n/m, "")),
    () => runBundler(["--check"]),
  );
  assert.equal(result.code, 1);
  assert.match(result.out, /GEMINI_REGION/);
  assert.match(result.out, /floor cannot be chosen/);
});

test("the committed bundle is above its active floor today", () => {
  const len = assembled().length;
  const floor = activeFloor();
  assert.ok(len >= floor.value + floor.margin, `the committed harness (${len} chars) must clear ${floor.label}`);
});

test("the manifest states the active floor, its cache and its region beside the budget", () => {
  const md = readFileSync(companionMd, "utf8");
  assert.ok(md.includes(`a floor of ${activeFloor().label}.`), "the manifest must carry the floor line");
  assert.match(md, /a budget of [\d,]+ chars and a floor of [\d,]+ \+ [\d,]+ \((?:implicit|explicit) cache, GEMINI_REGION [\w-]+\)\./);
});

test("the bundler prints every size the companion leaves out", () => {
  const { code, out } = runBundler();
  assert.equal(code, 0, out);
  const { assembled: total, floor, members } = manifestOf();
  const n = (x) => x.toLocaleString("en-US");
  const has = (text) => assert.ok(out.includes(text), `the bundler must print "${text}":\n${out}`);
  has(`prompt: ${n(total.chars)} chars against a budget of ${n(total.budget)} (${n(total.budget - total.chars)} to spare)`);
  has(`(${n(total.chars - floor.line)} above it)`);
  for (const m of members.filter(({ delivery }) => delivery === "bundled")) {
    has(`${m.path}: ${n(m.shippedChars)} chars`);
    if (m.budget && m.chars <= m.budget.limit) has(`budget ${n(m.budget.limit)} (${n(m.budget.limit - m.chars)} to spare)`);
  }
  for (const m of members.filter(({ delivery }) => delivery === "disclosed")) has(`${m.name} ${n(m.chars)} chars`);
});

test("the committed harness passes every hard budget today", () => {
  const result = runBundler(["--check"]);
  assert.equal(result.code, 0, `the committed harness must be within budget:\n${result.out}`);
});

// ── The readable companion (#160) ────────────────────────────────────────────
//
// harness.ts holds the prompt escaped, so the companion is the half a reviewer
// reads. These tests hold it to the same bar as
// the .ts: same assembly, and the same staleness guard — a companion that could
// rot while the guard stayed green would be worse than no companion, because it
// would be quoted.

test("the companion carries the assembled prompt verbatim", () => {
  const md = readFileSync(companionMd, "utf8");
  assert.ok(md.includes(assembled()), "the companion must contain the exact string baked into harness.ts");
});

test("the companion is headed so nobody hand-edits it", () => {
  const md = readFileSync(companionMd, "utf8");
  assert.match(md, /GENERATED by scripts\/bundle-harness\.mjs/, "the companion must announce that it is generated");
  assert.match(md, /do not edit/i, "the companion must say not to edit it");
  assert.match(md, /npm run bundle:harness/, "the companion must name the command that regenerates it");
});

test("the manifest lists every member in load order", () => {
  const md = readFileSync(companionMd, "utf8");
  const manifest = md.slice(md.indexOf("## Manifest"), md.indexOf("## Disclosed references"));
  const rows = [...manifest.matchAll(/^\| \S+ \| \[`([\w/.-]+\.md)`\]\([^)]+\) \|/gm)].map((m) => m[1]);
  assert.deepEqual(rows, ["AGENTS.md", ...memberOrder(assembled())], "one row per bundled file, in the order it loads");
});

test("--check fails on a stale companion, names it, and writes nothing", () => {
  const before = readFileSync(companionMd, "utf8");
  const result = withFile(
    "agents/uno-bot/harness-bundle.md",
    (abs, original) => writeFileSync(abs, `${original}\nhand-edited\n`),
    () => {
      const r = runBundler(["--check"]);
      return { ...r, after: readFileSync(companionMd, "utf8") };
    },
  );
  assert.equal(result.code, 1, "--check must fail on a stale companion");
  assert.match(result.out, /STALE/);
  assert.match(result.out, /harness-bundle\.md/, "the failure must name the companion");
  assert.match(result.after, /hand-edited\n$/, "--check must not write the companion");
  assert.equal(readFileSync(companionMd, "utf8"), before, "the companion was not restored");
});

test("a bundled doc changed without regenerating fails and names the companion", () => {
  const result = withFile(
    "docs/connectors/figma/overview.md",
    (abs, original) => writeFileSync(abs, `${original}\nA probe line.\n`),
    () => runBundler(["--check"]),
  );
  assert.equal(result.code, 1, "an edited bundled doc must fail --check");
  assert.match(result.out, /harness-bundle\.md/, "the companion must be covered by the same guard as harness.ts");
  assert.match(result.out, /src\/generated\/harness\.ts/, "harness.ts must still be covered too");
});

// ── Disclosure (#423) ────────────────────────────────────────────────────────
//
// A doc declares `disclosure: reference` and the bundler routes it into a
// second artifact — the reference map the Worker's `read_reference` tool reads
// — instead of the prompt. Membership stays a property of the document; the
// bundler gains one more place to put it. These hold the map to the same bar
// as the prompt: same assembly, same staleness guard, listed in the manifest.

test("file-a-ticket is disclosed: absent from the prompt, present in the map by its folder's name", () => {
  const rel = "agents/uno-bot/skills/file-a-ticket/SKILL.md";
  const src = readFileSync(path.join(repoRoot, rel), "utf8");
  assert.match(src, /^disclosure:\s*reference$/m, "a bot skill must declare its delivery");
  assert.ok(!memberOrder(assembled()).includes(rel));
  const map = references();
  assert.ok("file-a-ticket" in map, `map holds ${Object.keys(map).join(", ")}`);
  assert.ok(map["file-a-ticket"].startsWith("# File a ticket"), "the map carries the body, frontmatter stripped");
  assert.ok(map["file-a-ticket"].includes("## Exit"), "the map carries the whole skill");
});

test("the manifest lists disclosed references in their own table", () => {
  const md = readFileSync(companionMd, "utf8");
  const section = md.slice(md.indexOf("## Disclosed references"), md.indexOf("## The assembled prompt"));
  assert.ok(section.length > 0, "the manifest must carry a disclosed-references section");
  assert.match(section, /^\| `file-a-ticket` \| \[`agents\/uno-bot\/skills\/file-a-ticket\/SKILL\.md`\]\([^)]+\) \|$/m);
});

test("the companion carries each disclosed reference verbatim, after the prompt", () => {
  // The names sweep (tests/harness-blueprint-names.test.ts) reads the companion
  // from the prompt marker down; a disclosed doc is prose the bot reads too, so
  // it rides there rather than escaping the sweep by leaving the prompt.
  const md = readFileSync(companionMd, "utf8");
  const tail = md.slice(md.indexOf("## The assembled prompt"));
  for (const [name, text] of Object.entries(references())) {
    assert.ok(tail.includes(`<!-- reference: ${name} -->`), `the companion must mark ${name}`);
    assert.ok(tail.includes(text), `the companion must carry ${name} verbatim`);
  }
});

test("the census names the disclosed count beside the bundled and ide-only ones", () => {
  // The expected count is read off the docs themselves, so a doc moving in or
  // out of the map changes this test's expectation and the bundler's answer
  // together. Every bot skill and scheduled action is disclosed, and a
  // connector doc can be too, so each root the Worker reads is counted.
  const disclosed = (abs) => existsSync(abs) && /^disclosure:\s*reference$/m.test(readFileSync(abs, "utf8"));
  const disclosedOnDisk = [
    "agents/uno-bot/skills",
    "agents/uno-bot/scheduled-actions",
    "docs/connectors",
    "docs/engineering",
    "docs/conventions",
  ]
    .flatMap((root) => Object.keys(treeSnapshot(repoRoot, root)))
    .filter((rel) => rel.endsWith(".md") && disclosed(path.join(repoRoot, rel))).length;
  assert.ok(disclosedOnDisk >= BOT_SKILLS.length, "expected every bot skill disclosed on disk");
  const result = runBundler(["--check"]);
  assert.equal(result.code, 0, result.out);
  assert.match(
    result.out,
    new RegExp(`embodiment census: [\\d,]+ declared doc\\(s\\) under the section roots — [\\d,]+ bundled, ${disclosedOnDisk} disclosed, [\\d,]+ ide-only`),
  );
  assert.match(result.out, new RegExp(`--check OK \\([\\d,]+ chars from [\\d,]+ files; ${disclosedOnDisk} reference\\(s\\)`));
});

test("--check fails on a stale reference map, names it, and writes nothing", () => {
  const before = readFileSync(referencesTs, "utf8");
  const result = withFile(
    "agents/uno-bot/src/generated/references.ts",
    (abs) => writeFileSync(abs, "export const REFERENCES = {};\n"),
    () => {
      const r = runBundler(["--check"]);
      return { ...r, after: readFileSync(referencesTs, "utf8") };
    },
  );
  assert.equal(result.code, 1, "--check must fail on a stale reference map");
  assert.match(result.out, /STALE/);
  assert.match(result.out, /src\/generated\/references\.ts/, "the failure must name the map");
  assert.equal(result.after, "export const REFERENCES = {};\n", "--check must not write the map");
  assert.equal(readFileSync(referencesTs, "utf8"), before, "the map was not restored");
});

test("a disclosed doc edited without regenerating fails --check and names the map", () => {
  const result = withFile(
    "agents/uno-bot/skills/file-a-ticket/SKILL.md",
    (abs, original) => writeFileSync(abs, `${original}\nA probe line.\n`),
    () => runBundler(["--check"]),
  );
  assert.equal(result.code, 1, "an edited disclosed doc must fail --check");
  assert.match(result.out, /src\/generated\/references\.ts/, "the map must be covered by the staleness guard");
});

test("disclosure on a doc the Worker never reads fails the build", () => {
  // `disclosure` names a WORKER delivery. On an `embodiment: ide` doc it names
  // a delivery for a reader that does not exist, which is a doc nobody loads.
  const rel = "docs/conventions/zz-test-disclosed-ide.md";
  const result = withFile(
    rel,
    (abs) => writeFileSync(abs, "---\nembodiment: ide\ndisclosure: reference\n---\n\n# probe\n"),
    () => runBundler(["--check"]),
  );
  assert.equal(result.code, 1);
  assert.match(result.out, /zz-test-disclosed-ide\.md/);
  assert.match(result.out, /disclosure/);
});

test("an unknown disclosure value fails the build", () => {
  const rel = "docs/conventions/zz-test-disclosed-typo.md";
  const result = withFile(
    rel,
    (abs) => writeFileSync(abs, "---\nembodiment: uno-bot\ndisclosure: referance\n---\n\n# probe\n"),
    () => runBundler(["--check"]),
  );
  assert.equal(result.code, 1);
  assert.match(result.out, /zz-test-disclosed-typo\.md/);
  assert.match(result.out, /disclosure/);
});

test("a disclosed doc does not count toward the assembled prompt, and the prompt stays above the floor", () => {
  const map = references();
  const len = assembled().length;
  const disclosedChars = Object.values(map).reduce((n, t) => n + t.length, 0);
  assert.ok(disclosedChars > 0);
  assert.ok(!assembled().includes(map["file-a-ticket"]));
  const floor = activeFloor();
  assert.ok(len >= floor.value + floor.margin, `the prompt (${len}) must stay above the floor after the cut`);
});

// ── The manifest (#510) ──────────────────────────────────────────────────────
//
// The datum the root guards read in-process instead of parsing this script's
// log lines. What is asserted here is its SHAPE and its agreement with the
// artifacts of the same assembly: the manifest is only worth reading if a guard
// can trust the census, the budgets and the delivery of every row.

/** The manifest `assemble()` returns for the copied tree. */
const manifestOf = () => assemble({ repoRoot }).manifest;

test("the manifest's census, budgets and members agree with the bundle", () => {
  const manifest = manifestOf();
  assert.ok(manifest, "a tree that assembles has a manifest");

  // The census, as four numbers rather than as a sentence.
  const { census } = manifest;
  for (const key of ["underRoots", "bundled", "disclosed", "ideOnly"]) {
    assert.equal(typeof census[key], "number", `census.${key} must be a number`);
  }
  assert.equal(census.underRoots, census.bundled + census.disclosed + census.ideOnly, "the census must add up");

  // Every declared doc is a row, and the three deliveries partition them.
  assert.equal(manifest.members.length, census.underRoots, "one row per declared doc");
  const by = (d) => manifest.members.filter((m) => m.delivery === d);
  assert.equal(by("bundled").length, census.bundled);
  assert.equal(by("disclosed").length, census.disclosed);
  assert.equal(by("ide-only").length, census.ideOnly);
  for (const row of manifest.members) {
    assert.ok(row.path.endsWith(".md"), `${row.path} must be a doc path`);
    assert.ok(["all", "ide", "uno-bot"].includes(row.embodiment), `${row.path} must carry its embodiment`);
    assert.ok(typeof row.section === "string" && row.section, `${row.path} must name its section`);
    assert.equal(typeof row.chars, "number", `${row.path} must carry its char count`);
  }

  // The bundled rows ARE the bundle, in order — the same list the artifact's
  // `<!-- path -->` markers yield, which is what makes the manifest usable as
  // the witness for that parse rather than as a second, softer opinion.
  assert.deepEqual(
    by("bundled").map((m) => m.path),
    ["AGENTS.md", ...memberOrder(assembled())],
  );
  assert.deepEqual(
    by("disclosed")
      .map((m) => m.name)
      .sort(),
    Object.keys(references()).sort(),
  );

  // The budgets, verbatim, so `check:harness-budgets` can hold the prose to
  // them; and the assembled numbers this run measured.
  for (const key of ["assembled", "persona", "botSkill", "constitution"]) {
    assert.equal(typeof manifest.budgets[key], "number", `budgets.${key} must be a number`);
  }
  assert.equal(manifest.assembled.chars, assembled().length);
  assert.equal(manifest.assembled.files, census.bundled);
  assert.equal(manifest.assembled.budget, manifest.budgets.assembled);
  assert.equal(manifest.floor.line, manifest.floor.value + manifest.floor.margin);

  // Per-section totals, in the bundle's own order.
  assert.deepEqual(
    manifest.sections.map((s) => s.name),
    ["constitution", "persona", "bot-skills", "scheduled-actions", "connectors", "engineering", "conventions"],
  );
  assert.deepEqual(manifest.ideRoots.map((r) => r.root), ["skills"], "walked for the census, never a section");
  assert.equal(
    manifest.sections.reduce((t, s) => t + s.docs, 0) + manifest.ideRoots.reduce((t, r) => t + r.docs, 0),
    census.underRoots,
  );
});

test("the stdout census sentence is unchanged, and the manifest agrees with it", () => {
  // The sentence stays for humans (#510). No guard parses it any more, so this
  // is the one place left that reads it — precisely to prove that the datum and
  // the prose still say the same thing.
  const { out } = runBundler(["--check"]);
  const { census } = manifestOf();
  assert.match(
    out,
    new RegExp(
      `embodiment census: ${census.underRoots} declared doc\\(s\\) under the section roots — ` +
        `${census.bundled} bundled, ${census.disclosed} disclosed, ${census.ideOnly} ide-only`,
    ),
  );
});

test("each section row names the roots it scans", () => {
  const roots = Object.fromEntries(manifestOf().sections.map((x) => [x.name, x.roots]));
  assert.deepEqual(roots.constitution, ["AGENTS.md", "GLOSSARY.md"]);
  assert.deepEqual(roots.persona, ["agents/uno-bot/AGENT.md"]);
  for (const [name, list] of Object.entries(roots)) assert.ok(list.length, `${name} must scan a root`);
});

// ── The assemble function, and the check module over it (#537) ────────────────
//
// Every test above drives the CLI, which is the right way to hold the flags and
// the messages. These hold the seam underneath it: `assemble()` reads a tree and
// returns it, and `check:harness-bundle` is a caller of that function rather
// than a process whose exit code has to be interpreted. Both run over a fixture
// root — a repo the tests build — so a finding can be provoked without editing
// this repo and without spawning anything.

/** A minimal repo the bundler will accept: the sentinels, one member per budgeted
 *  section root, and enough unbudgeted prose to clear the implicit floor. */
function fixtureRoot() {
  const root = mkdtempSync(path.join(tmpdir(), "harness-assemble-"));
  const write = (rel, text) => {
    mkdirSync(path.join(root, path.dirname(rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
  };
  const doc = (body) => `---\nembodiment: all\n---\n\n${body}`;
  write("AGENTS.md", doc("# Constitution\n\nOne rule.\n"));
  write("GLOSSARY.md", doc("# Glossary\n\nOne word.\n"));
  write("agents/uno-bot/AGENT.md", doc("# Persona\n\nOne voice.\n"));
  write("agents/uno-bot/wrangler.toml", 'GEMINI_REGION = "global"\n');
  // Unbudgeted, and long enough that the assembled prompt clears the implicit
  // floor — a fixture under it would fail on the floor rather than on the thing
  // each test is about.
  write("docs/connectors/pad.md", doc(`# Pad\n\n${"padding padding padding padding\n".repeat(800)}`));
  return root;
}

/** Every file in a tree, path to bytes. The witness for "wrote nothing". */
function treeSnapshot(root, rel = ".") {
  const out = {};
  for (const entry of readdirSync(path.join(root, rel), { withFileTypes: true })) {
    const child = path.posix.join(rel === "." ? "" : rel, entry.name);
    if (entry.isDirectory()) Object.assign(out, treeSnapshot(root, child));
    else out[child] = readFileSync(path.join(root, child), "utf8");
  }
  return out;
}

test("assemble reads a tree and writes nothing to it", () => {
  const root = fixtureRoot();
  try {
    const before = treeSnapshot(root);
    const built = assemble({ repoRoot: root });
    // The assembly succeeded — otherwise "wrote nothing" would be true of a run
    // that never reached the writes it is being trusted not to make.
    assert.deepEqual(built.findings, [], "the fixture must assemble cleanly");
    assert.deepEqual(
      Object.keys(built.artifacts).sort(),
      ARTIFACTS.map((a) => a.rel).sort(),
    );
    assert.ok(built.manifest.assembled.chars > 0);
    assert.deepEqual(treeSnapshot(root), before, "assemble must not write, create or touch a file");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("run({ repoRoot }) returns a finding per stale artifact, naming the file and the command", () => {
  // One fixture root per `run`: the check memoizes its assembly by root, which is
  // what lets `run` and the green line share one read of the tree.
  const root = fixtureRoot();
  try {
    // Commit what the assembly says, so the fixture starts current and exactly
    // one artifact can then be made stale.
    for (const [rel, text] of Object.entries(assemble({ repoRoot: root }).artifacts)) {
      mkdirSync(path.join(root, path.dirname(rel)), { recursive: true });
      writeFileSync(path.join(root, rel), text);
    }
    const stale = "agents/uno-bot/src/generated/harness.ts";
    writeFileSync(path.join(root, stale), 'export const HARNESS = "stale";\n');

    const findings = checkHarnessBundle({ repoRoot: root });
    assert.equal(findings.length, 1, `expected one stale artifact, got:\n${JSON.stringify(findings, null, 2)}`);
    assert.equal(findings[0].file, stale, "the finding must name the stale file");
    assert.match(findings[0].message, /STALE/);
    assert.match(findings[0].message, /npm run regenerate/, "the finding must name the regenerate command");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("run({ repoRoot }) returns the assembly's own findings, not a staleness verdict over them", () => {
  const root = fixtureRoot();
  try {
    writeFileSync(path.join(root, "docs/connectors/zz-undeclared.md"), "# probe\n\nno frontmatter here\n");
    const findings = checkHarnessBundle({ repoRoot: root });
    assert.equal(findings.length, 1, "a tree that cannot assemble has no artifacts to be stale against");
    assert.match(findings[0].message, /declare no `embodiment`/);
    assert.match(findings[0].message, /zz-undeclared\.md/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ── Section rows carry their own delivery rules ───────────────────────────────
//
// Budget, sort and reference naming each read the section row a doc sits under
// and nothing else. So a new shape of section is one row: these tests add a row,
// or a doc under an existing one, and change nothing else.

/** A doc's source: frontmatter fields, then a body. */
const docSource = (fields, body) =>
  `---\n${Object.entries(fields).map(([k, v]) => `${k}: ${v}`).join("\n")}\n---\n\n${body}`;

/** The two baked strings out of an in-process assembly. */
const bakedOf = (assembly, rel) => exported(assembly.artifacts[rel]);
const promptOf = (assembly) => bakedOf(assembly, "agents/uno-bot/src/generated/harness.ts");
const mapOf = (assembly) => bakedOf(assembly, "agents/uno-bot/src/generated/references.ts");

/** Write a file in the copy, creating its folder; withFile removes the file afterwards. */
const writeIn = (abs, text) => {
  mkdirSync(path.dirname(abs), { recursive: true });
  writeFileSync(abs, text);
};

test("a new section row with a budget role fails an over-budget doc under it, with no other edit", () => {
  const rowRel = "agents/uno-bot/scripts/bundle-harness.mjs";
  const docRel = "docs/zz-probe-section/over.md";
  const result = withFile(
    rowRel,
    (abs, original) => {
      const persona = original.match(/^\s*\{ name: "persona".*$/m);
      assert.ok(persona, "the persona row must be one line the probe can sit after");
      writeFileSync(
        abs,
        original.replace(
          persona[0],
          `${persona[0]}\n  { name: "zz-probe", roots: ["docs/zz-probe-section"], budget: { role: "probe", limit: 1_000, soft: false }, nameBy: "path" },`,
        ),
      );
    },
    () =>
      withFile(docRel, (abs) => writeIn(abs, docSource({ embodiment: "all" }, padding(2_000))), () =>
        runBundler(["--check"]),
      ),
  );
  assert.equal(result.code, 1, "a doc over its row's budget must fail the build");
  assert.match(result.out, /zz-probe-section\/over\.md \(probe\)/);
  assert.match(result.out, /1,000/, "the failure must name the row's limit");
  assert.match(result.out, /over by [\d,]+/);
});

const PROBE_SKILL = "agents/uno-bot/skills/zz-probe-skill/SKILL.md";
const probeSkill = (body) =>
  docSource(
    {
      embodiment: "uno-bot",
      disclosure: "reference",
      description: "Probe trigger words — use when testing the bundler.",
    },
    body,
  );

test("a disclosed bot skill emits its pointer after the persona, and its body lands in the map under its folder", () => {
  const assembly = withFile(PROBE_SKILL, (abs) => writeIn(abs, probeSkill("# Probe\n\nThe body.\n")), () =>
    assemble({ repoRoot }),
  );
  assert.deepEqual(assembly.findings.filter((f) => (f.severity ?? "error") === "error"), []);
  const prompt = promptOf(assembly);
  const pointer = "**zz-probe-skill** — Probe trigger words — use when testing the bundler.";
  const at = prompt.indexOf(pointer);
  assert.ok(at !== -1, "the pointer line must be in the prompt");
  assert.ok(at > prompt.indexOf("<!-- agents/uno-bot/AGENT.md -->"), "bot skills sort after the persona");
  assert.ok(!prompt.includes("The body."), "the body stays out of the prompt");
  assert.equal(mapOf(assembly)["zz-probe-skill"], "# Probe\n\nThe body.\n", "the body is in the map by folder name");
  const row = assembly.manifest.members.find((m) => m.path === PROBE_SKILL);
  assert.equal(row.section, "bot-skills");
  assert.equal(row.name, "zz-probe-skill");
  assert.equal(row.pointer, pointer);
});

test("a disclosed doc with no description emits no pointer", () => {
  // The disclosed connector and engineering docs carry a `summary` and no
  // `description`; their pointers are written in the docs that fire them, so
  // the prompt is the committed one, byte for byte.
  const assembly = assemble({ repoRoot });
  assert.equal(promptOf(assembly), assembled());
  assert.deepEqual(mapOf(assembly), references());
});

test("a bot skill body over its budget fails the build, naming the role and the limit", () => {
  const assembly = withFile(PROBE_SKILL, (abs) => writeIn(abs, probeSkill(`# Probe\n${padding(5_000)}`)), () =>
    assemble({ repoRoot }),
  );
  const errors = assembly.findings.filter((f) => (f.severity ?? "error") === "error");
  assert.equal(errors.length, 1);
  assert.match(errors[0].message, /zz-probe-skill\/SKILL\.md \(botSkill\)/);
  assert.match(errors[0].message, /5,000/);
});

test("budget, sort and reference naming read only the section row — no path-suffix rule remains", () => {
  const code = readFileSync(bundler, "utf8")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*"))
    .join("\n");
  assert.ok(!/endsWith\(["'`]\//.test(code), "a path-suffix test decides something");
  assert.ok(!/method\.md|bot\.md/.test(code), "the bundler names a skill file shape");
  assert.ok(!/\\\/references\\\//.test(code), "the bundler matches a references/ path");
  assert.ok(!/section === ["']/.test(code), "the bundler branches on a section's name");
});

// ── Scheduled actions: one doc per family whose posts people reply to ─────────

const FAMILIES = ["sweep", "follow-through", "dm-watch", "figma-comments", "ds-precedence"];

test("each scheduled-action family is disclosed under its folder name, with a generated pointer", () => {
  const prompt = assembled();
  const map = references();
  for (const family of FAMILIES) {
    assert.ok(typeof map[family] === "string" && map[family].length > 0, `\`${family}\` must be in the reference map`);
    const pointer = prompt.split("\n").find((l) => l.startsWith(`**${family}** — `));
    assert.ok(pointer, `\`${family}\` must leave a pointer line in the prompt`);
  }
  const block = prompt.indexOf("<!-- scheduled-actions — read_reference by name -->");
  assert.ok(block !== -1, "the pointer lines are the scheduled-actions section's generated block");
  assert.ok(block > prompt.indexOf("<!-- agents/uno-bot/AGENT.md -->"), "scheduled actions sort after the persona");
});

test("the sweep doc is read by its new name only", () => {
  assert.ok(!("docs/connectors/slack-sweep" in references()), "the old name must leave the map");
  assert.ok(!assembled().includes("slack-sweep"), "the prompt must not name the old doc");
});

// ── Connector folders: the overview always loaded, the rest on demand ─────────

const CONNECTOR_FOLDERS = {
  slack: ["docs/connectors/slack/shapes"],
  notion: ["docs/connectors/notion/page-writing"],
  figma: ["docs/connectors/figma/annotations"],
};

test("each connector folder bundles its overview and discloses its siblings", () => {
  const { members } = manifestOf();
  const prompt = assembled();
  for (const [folder, disclosed] of Object.entries(CONNECTOR_FOLDERS)) {
    const root = `docs/connectors/${folder}/`;
    const rows = members.filter((m) => m.path.startsWith(root));
    const overview = rows.find((m) => m.path === `${root}overview.md`);
    assert.equal(overview?.delivery, "bundled", `${root}overview.md must be always loaded`);
    for (const row of rows.filter((m) => m !== overview)) {
      assert.notEqual(row.delivery, "bundled", `${row.path} must be disclosed or IDE-only, not always loaded`);
    }
    assert.deepEqual(
      rows.filter((m) => m.delivery === "disclosed").map((m) => m.name).sort(),
      disclosed,
      `${root} discloses exactly its named siblings`,
    );
    for (const name of disclosed) {
      assert.ok(prompt.split("\n").some((l) => l.startsWith(`**${name}** — `)), `\`${name}\` must leave a pointer line`);
    }
    assert.ok(!existsSync(path.join(repoRoot, `docs/connectors/${folder}.md`)), `docs/connectors/${folder}.md must be gone`);
  }
});

test("the Figma overview carries the REST reach table", () => {
  const prompt = assembled();
  const start = prompt.indexOf("<!-- docs/connectors/figma/overview.md -->");
  assert.ok(start !== -1, "the Figma overview is in the prompt");
  const end = prompt.indexOf("<!-- docs/connectors/", start + 10);
  const body = prompt.slice(start, end === -1 ? undefined : end);
  assert.match(body, /## What uno-bot can reach in Figma/);
  for (const row of ["Render a frame", "Comments", "Reactions", "Variables", "Canvas writes"]) {
    assert.match(body, new RegExp(`\\| ${row}`), `the reach table has a ${row} row`);
  }
});

test("a baked string is the doc's text exactly, whatever characters it holds", () => {
  const body = "# Probe\n\n`code` \\n C:\\dir \\` ${notAValue} $ {x} \"q\" \u2028 \r é 🎉\n\n  indented  \n\nends in a backslash \\";
  const doc = (fields) => (abs) => writeIn(abs, docSource(fields, body));
  const { prompt, map } = withFile("docs/conventions/zz-literal.md", doc({ embodiment: "uno-bot", disclosure: "reference" }), () =>
    withFile("docs/conventions/zz-literal-loaded.md", doc({ embodiment: "uno-bot" }), () => {
      const assembly = assemble({ repoRoot });
      return { prompt: promptOf(assembly), map: mapOf(assembly) };
    }),
  );
  assert.equal(map["docs/conventions/zz-literal"].trimStart(), body);
  assert.ok(prompt.endsWith(body), "the prompt must end with the loaded probe's body");
});

// ── Two branches merge ───────────────────────────────────────────────────────
//
// Two pull requests that edit different docs, or different parts of one, each
// regenerate all three artifacts. Git merges those files line by line, so each
// line must depend on one place in the sources: no shared line, no total. Every
// case here builds the base and both branches from the real docs, merges each
// artifact with git's own three-way merge, and compares the result with what
// the bundler writes for a tree holding both edits.

/** Git's three-way file merge, the one a pull request's merge runs. */
function threeWay(base, ours, theirs) {
  const dir = mkdtempSync(path.join(tmpdir(), "harness-merge-"));
  try {
    const [o, b, t] = [["ours", ours], ["base", base], ["theirs", theirs]].map(([name, text]) => {
      const abs = path.join(dir, name);
      writeFileSync(abs, text);
      return abs;
    });
    const merged = spawnSync("git", ["merge-file", "-p", o, b, t], { encoding: "utf8", maxBuffer: 1 << 26 });
    assert.ok(merged.status !== null && merged.status >= 0 && merged.status < 128, `git merge-file failed: ${merged.stderr}`);
    return { conflicts: merged.status, text: merged.stdout };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** An edit is `{ rel, mutate(original) }`; the artifacts of the copy with every edit made. */
function artifactsWith(edits) {
  if (edits.length) {
    const [{ rel, mutate }, ...rest] = edits;
    const write = (abs, original) => {
      const edited = mutate(original);
      assert.notEqual(edited, original, `the edit to ${rel} must change it`);
      writeIn(abs, edited);
    };
    return withFile(rel, write, () => artifactsWith(rest));
  }
  const { artifacts, findings } = assemble({ repoRoot });
  assert.deepEqual(findings.filter((f) => f.severity !== "warning"), [], "the edited tree must assemble");
  return artifacts;
}

const appendTo = (rel) => ({ rel, mutate: (text) => `${text.trimEnd()}\n\nA line one branch adds.\n` });
const openWith = (rel) => ({ rel, mutate: (text) => text.replace(/^##? .*$/m, (title) => `${title}, retitled`) });
const add = (rel, fields) => ({ rel, mutate: () => docSource(fields, "# A new doc\n\nIts `body`.\n") });

const SCHEMA = "docs/connectors/supabase/blueprint-schema.md";
const SHAPES = "docs/connectors/slack/shapes.md";
const NEW_REFERENCE = add("docs/conventions/zz-merge-probe.md", { embodiment: "uno-bot", disclosure: "reference" });
const NEW_MEMBER = add("docs/connectors/figma/aa-merge-probe.md", { embodiment: "uno-bot" });

for (const [what, ours, theirs] of [
  ["edit two different disclosed docs", appendTo(SCHEMA), appendTo(SHAPES)],
  ["edit the end of one disclosed doc and the start of the next", appendTo(SHAPES), openWith(SCHEMA)],
  ["edit two far-apart parts of one disclosed doc", openWith(SCHEMA), appendTo(SCHEMA)],
  ["edit one disclosed doc and add another", appendTo(SCHEMA), NEW_REFERENCE],
  ["edit two different always-loaded docs", appendTo("docs/connectors/figma/overview.md"), openWith("docs/connectors/notion/overview.md")],
  ["edit two far-apart parts of one always-loaded doc", openWith("docs/connectors/slack/overview.md"), appendTo("docs/connectors/slack/overview.md")],
  ["edit one always-loaded doc and add another before it", appendTo("docs/connectors/slack/overview.md"), NEW_MEMBER],
]) {
  test(`two branches that ${what} merge into exactly what the bundler writes`, () => {
    const [base, a, b] = [[], [ours], [theirs]].map(artifactsWith);
    const both = ours.rel === theirs.rel
      ? artifactsWith([{ rel: ours.rel, mutate: (text) => theirs.mutate(ours.mutate(text)) }])
      : artifactsWith([ours, theirs]);
    const conflicted = [];
    for (const { rel } of ARTIFACTS) {
      const { conflicts, text } = threeWay(base[rel], a[rel], b[rel]);
      if (conflicts) conflicted.push(rel);
      else assert.ok(text === both[rel], `${rel} merged into something the bundler would not write`);
    }
    assert.deepEqual(conflicted, []);
  });
}
