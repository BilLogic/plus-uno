#!/usr/bin/env node
//
// generate-uno-skill-surfaces.mjs — publish the six uno skills, and the skill
// ui-sdk ships for agents, to the IDE discovery path.
//
// WHY THIS EXISTS
// ---------------
// The canonical skills live at `skills/uno-*/SKILL.md`. That is a deliberate
// top-level location: this repo is a starting kit people browse. But it is not
// a discovery path for either IDE:
//
//   Claude Code  → `.claude/skills/<name>/SKILL.md`
//   Cursor       → `.cursor/skills/`, `.agents/skills/`, and the Claude/Codex
//                  directories (so `.claude/skills/` covers Cursor too)
//
// So one scan of the canonical files emits one stub per skill:
// `.claude/skills/<name>/SKILL.md` — real frontmatter, body points at the
// canonical file. It puts the skill in the slash menu of both IDEs. Slack has
// no skill commands: there, skills are reached by DM, @mention and shortcuts.
//
// The `ui-sdk` skill is different: it ships inside `@ui-sdk/core`, and neither
// IDE looks in `node_modules`. Its text alone would teach an agent to use ui-sdk
// bare, so `.claude/skills/ui-sdk/SKILL.md` is PLUS's rules, generated from
// `docs/engineering/ui-sdk.md` and `ui-sdk-parts.md`, and `package/` beside it is
// a committed link to the installed skill, never a copy. Claude Code expands the
// `@` line in it, so one load brings both; Cursor reads the sentence under it.
// The link leads nowhere until `npm ci` has run, and the rules load without it.
//
// Usage:
//   node scripts/generate-uno-skill-surfaces.mjs           # write
//   node scripts/generate-uno-skill-surfaces.mjs --check    # CI: fail on drift

import { existsSync, lstatSync, mkdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { directories, frontmatter } from "./lib/corpus.mjs";
import { byRoot, isEntry, main } from "./lib/findings.mjs";
import { PLUS_PAGES, SDK_CORE, SDK_SKILL, plusRules, skillFindings } from "./lib/ui-sdk-skill.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// Line endings are a checkout artifact, not content: this repo has no
// .gitattributes and core.autocrlf is on by default on Windows, so every
// SKILL.md arrives CRLF there. Splitting on "\n" alone left a trailing \r on
// each line, so `lines[0]` was "---\r" and every run on Windows died with
// "no frontmatter" on the first skill — meaning this drift guard could not run
// at all for anyone on Windows, which is precisely who is most likely to cause
// drift. Read through this everywhere endings could leak in.
const LINES = (text) => text.split(/\r?\n/);
/** Normalize for comparison only; what we WRITE stays "\n" as before. */
const NORM = (text) => text.replace(/\r\n/g, "\n");

/**
 * A SKILL.md's frontmatter, both ways this generator needs it: the parsed
 * fields, and the block's own LINES — because the stub re-emits the
 * frontmatter verbatim, and `argument-hint`, `allowed-tools` and `context:
 * fork` are load-bearing there.
 *
 * Both come from `scripts/lib/corpus.mjs`, which is the repo's one frontmatter
 * reader. The parser deleted from here was its own fence search plus its own
 * minimal YAML — including the bracket refusal that `argument-hint: [a] [b]`
 * earned, now a corpus test. Where a fence closes decides the Worker's char
 * budgets (#238) and also decides what the stubs say, so it is answered
 * once.
 */
function readSkillFrontmatter(path) {
  const { meta, raw } = frontmatter(readFileSync(path, "utf8"));
  if (raw === null) throw new Error(`${path}: no frontmatter, or a block that never closes`);
  return { fields: meta, fmLines: LINES(raw) };
}

// The canonical skills. Read through `byRoot` rather than at module scope: the
// harness runner IMPORTS this module to call `run` below, and a scan that ran
// on import would read six SKILL.mds inside the runner's own process — and throw there, not
// here, when one of them is malformed (#509).
const inputs = byRoot((root) => {
  const skills = directories("skills", { root, recursive: false })
    .map((dir) => dir.slice("skills/".length))
    .filter((name) => name.startsWith("uno-"))
    .filter((name) => existsSync(join(root, "skills", name, "SKILL.md")))
    .map((name) => {
      const canonical = `skills/${name}/SKILL.md`;
      const { fields, fmLines } = readSkillFrontmatter(join(root, canonical));
      if (fields.name !== name) {
        throw new Error(`${canonical}: frontmatter name "${fields.name}" != directory "${name}"`);
      }
      if (!fields.description) throw new Error(`${canonical}: no description`);
      return { name, canonical, fmLines, fields };
    });

  if (skills.length === 0) throw new Error("no skills/uno-* found — refusing to emit empty surfaces");

  return { skills };
});

// The stub carries the canonical frontmatter VERBATIM (argument-hint,
// allowed-tools, context: fork are all load-bearing) minus `user-invocable`,
// which defaults to true — declaring it did nothing, and leaving it next to a
// file whose whole job is invocability invites the reader to think it's the
// mechanism.
function stubFor(skill) {
  const fm = skill.fmLines.filter((line) => !/^user-invocable:/.test(line));
  return [
    "---",
    ...fm,
    "---",
    "",
    `<!-- GENERATED by scripts/generate-uno-skill-surfaces.mjs — do not edit.`,
    `     Source of truth: ${skill.canonical}`,
    `     Regenerate: npm run generate:skill-surfaces -->`,
    "",
    `Read \`${skill.canonical}\` and follow it. That file is the skill — its`,
    `routing table, its constraints, and the reference docs it loads on demand.`,
    "",
    `This stub exists only because \`skills/\` is not a discovery path for the`,
    `IDEs: Claude Code reads \`.claude/skills/\`, and Cursor reads that directory`,
    `too. Without it \`/${skill.name}\` never appears in the slash menu.`,
    "",
  ].join("\n");
}

/** The `ui-sdk` skill: its folder, the link in it to the skill `@ui-sdk/core` ships, and the page reviewed against that version. */
const SDK_PACKAGES = ["@ui-sdk/core", "@ui-sdk/react"];
const SDK_SOURCE = `${SDK_CORE}/${SDK_SKILL}`;
const SDK_FOLDER = ".claude/skills/ui-sdk";
const SDK_LINK = `${SDK_FOLDER}/package`;
const SDK_TARGET = `../../../${SDK_SOURCE}`;
const SDK_PAGE = PLUS_PAGES[0];
const REVIEWED = /Reviewed against ui-sdk `([^`]+)`/;

/** PLUS's rules as the `ui-sdk` skill, with ui-sdk's own skill pulled in through the link; null in a tree without the rules. */
function sdkSkill(root) {
  const rules = plusRules(root);
  return rules && `---
name: ui-sdk
description: Builds behavior on ui-sdk the PLUS way, with PLUS's rules and ui-sdk's own skill loaded together. Use when a design-system piece gets or changes behavior of its own (keyboard, focus, selection, popups, drag), or when someone mentions ui-sdk. Not for a screen made of PLUS components, or a prototype's one-off interaction.
---

<!-- GENERATED by scripts/generate-uno-skill-surfaces.mjs — do not edit.
     Source of truth: ${PLUS_PAGES.join(", ")}
     Regenerate: npm run regenerate -->

@\${CLAUDE_SKILL_DIR}/package/SKILL.md

ui-sdk's own skill is \`${SDK_LINK}/SKILL.md\`: read it now unless it is
already above. Its \`references/\` files are in \`${SDK_LINK}/references/\`.
If the file is missing, run \`npm ci\`. PLUS's rules follow, and they win
wherever the two differ. Those rules are \`docs/engineering/ui-sdk.md\` and
\`ui-sdk-parts.md\` in full: don't open either again.

${rules}
`;
}

/** What is at a path, without following it. */
const linkAt = (root, rel = SDK_LINK) => lstatSync(join(root, rel), { throwIfNoEntry: false });

/** Whether the link leads to the installed skill. Windows links folders by absolute path, so only the destination is compared there. */
function isLinked(root) {
  if (!linkAt(root)?.isSymbolicLink()) return false;
  if (process.platform === "win32" && !(existsSync(join(root, SDK_LINK)) && existsSync(join(root, SDK_SOURCE)))) return false;
  if (process.platform !== "win32") return readlinkSync(join(root, SDK_LINK)) === SDK_TARGET;
  return realpathSync(join(root, SDK_LINK)) === realpathSync(join(root, SDK_SOURCE));
}

/** The numbered steps in the page's section on a new version, one line each, with the two versions filled in. */
function reviewSteps(page, reviewed, version) {
  const section = page.split(/^## /m).find((part) => part.startsWith("Updating ui-sdk")) ?? "";
  return [...section.matchAll(/^\d+\. .*(?:\n {2,}\S.*)*/gm)].map(([step]) =>
    step.replace(/\s*\n\s+/g, " ").replaceAll("<old>", reviewed).replaceAll("<new>", version),
  );
}

/** @returns {import('./lib/findings.mjs').Finding[]} what is wrong with the ui-sdk skill's link or its review stamp */
function sdkFindings(root) {
  if (!SDK_PACKAGES.every((name) => existsSync(join(root, "node_modules", name, "package.json")))) {
    return [{ file: SDK_LINK, message: `leads to ${SDK_SOURCE}, which is not installed — run: npm ci` }];
  }
  const findings = skillFindings(root);
  if (!isLinked(root)) {
    findings.push({ file: SDK_LINK, message: `is not a link to ${SDK_SOURCE} — run: npm run regenerate` });
  }
  const versions = SDK_PACKAGES.map((name) => JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8")).version);
  const page = existsSync(join(root, SDK_PAGE)) ? NORM(readFileSync(join(root, SDK_PAGE), "utf8")) : "";
  const reviewed = REVIEWED.exec(page)?.[1] ?? "(no version named)";
  const other = versions.find((version) => version !== reviewed);
  if (other) {
    const installed = versions[0] === versions[1] ? versions[0] : SDK_PACKAGES.map((name, i) => `${name} ${versions[i]}`).join(" and ");
    findings.push({
      file: SDK_PAGE,
      message: [`was reviewed against ui-sdk ${reviewed}, and ${installed} is installed. Before you accept it:`, ...reviewSteps(page, reviewed, other)].join("\n    "),
    });
  }
  return findings;
}

/**
 * The would-be bytes of every surface, rendered and not written.
 *
 * Same split as `scripts/generate-check-scripts.mjs`: this renders, `run`
 * compares, and only the CLI entry writes. A `--check` that regenerated its own
 * targets would answer "are the committed files stale?" with the bytes it had
 * just written.
 *
 * @returns {{path: string, content: string}[]}
 */
export function artifacts({ repoRoot = ROOT } = {}) {
  const { skills } = inputs(repoRoot);
  const sdk = sdkSkill(repoRoot);
  return [
    ...skills.map((s) => ({ path: `.claude/skills/${s.name}/SKILL.md`, content: stubFor(s) })),
    ...(sdk ? [{ path: `${SDK_FOLDER}/SKILL.md`, content: sdk }] : []),
  ];
}

/**
 * One artifact against what is committed.
 *
 * Compare on normalized endings. The generated `content` is always "\n",
 * while `current` comes off a working copy that may be CRLF — without this
 * every artifact reads as drifted on Windows even when byte-identical in the
 * repository. Nothing is lost: endings are normalized on commit, so a
 * difference that survives only in the working copy is not drift anyone can
 * act on. (A missing file leaves `current` null, which falls through to drift.)
 */
function matches(abs, content) {
  const current = existsSync(abs) ? readFileSync(abs, "utf8") : null;
  return current !== null && NORM(current) === NORM(content);
}

/**
 * The drift check. Reports and never writes.
 *
 * A malformed source — a name that disagrees with its directory, a missing
 * description — comes back as a finding rather than a thrown stack, because
 * the runner calls this in its own process and a throw there says nothing
 * about which surface is wrong.
 *
 * @returns {import('./lib/findings.mjs').Finding[]}
 */
export function run({ repoRoot = ROOT } = {}) {
  let rendered;
  try {
    rendered = artifacts({ repoRoot });
  } catch (error) {
    return [{ message: error.message }];
  }
  return [
    ...rendered
      .filter(({ path, content }) => !matches(join(repoRoot, path), content))
      .map(({ path }) => ({ file: path, message: "is stale — run: npm run regenerate" })),
    ...sdkFindings(repoRoot),
  ];
}

/** The green line, which carries how many surfaces were compared. */
export function summary({ repoRoot = ROOT } = {}) {
  return `${artifacts({ repoRoot }).length} skill surfaces match their sources, and the ui-sdk skill reaches the installed package`;
}

// As in `generate-check-scripts.mjs`: the default branch here is the write, not
// the gate, so `main()` is asked for only the `--check` half and the entry
// comparison comes from the same module that owns it (#610).
if (isEntry(import.meta.url)) {
  if (process.argv.includes("--check")) {
    main(import.meta.url, "check:skill-surfaces", { run, summary });
  } else {
    // The write path, unchanged: every surface whose bytes already match is
    // left alone, so a run that changed nothing says so.
    const rendered = artifacts();
    // The folder was once a link itself: writing through it would write into the installed package.
    if (linkAt(ROOT, SDK_FOLDER)?.isSymbolicLink()) rmSync(join(ROOT, SDK_FOLDER));
    for (const { path, content } of rendered) {
      const abs = join(ROOT, path);
      if (matches(abs, content)) continue;
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, content);
      console.log(`[write] ${path}`);
    }
    if (!isLinked(ROOT)) {
      // A checkout without link support leaves a text file here; an old copy leaves a folder.
      if (linkAt(ROOT)) rmSync(join(ROOT, SDK_LINK), { recursive: true });
      symlinkSync(process.platform === "win32" ? join(ROOT, SDK_SOURCE) : SDK_TARGET, join(ROOT, SDK_LINK), "junction");
      console.log(`[link] ${SDK_LINK}`);
    }
    console.log(`[ok] ${inputs(ROOT).skills.length} uno skills → stubs, and ui-sdk under PLUS's rules, linked`);
  }
}
