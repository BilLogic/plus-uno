#!/usr/bin/env node
// Bakes the design-system facts into the Worker (src/generated/ds-facts.ts),
// from the root facts module (`scripts/lib/ds-facts.mjs`).
//
// WHY. The IDE answers "does PLUS have a card?" from the facts module:
// `Card`, with its import. The Worker answered it by reading the
// markdown index over GitHub and parsing it with a regex, so Slack and the IDE
// could disagree, and every read cost a subrequest of the 50 a turn on Workers
// Free has (`net.ts`). Baked, `github_read`'s `lookup` and the weekly
// precedence check read the same facts the IDE does, with no fetch at all.
//
// WHAT IS KEPT. Only what the bot answers with: each component's and container's
// kind, import (where the barrels do not already say it), group, summary, source, generated doc and props (name, type,
// values, default, whether required, a deprecation, and the component it is passed on to); each token's tier, group,
// value and intent; the names each public barrel exports; and the names that
// are not here, with what to use instead. Prop descriptions stay in the
// generated docs `github_read` reads by path. Every answer is the facts
// module's own, so the in-Worker lookup (`src/integrations/ds-facts.ts`)
// returns what the root module returns for the same name.
//
// WHEN. The deploy chain runs this before it typechecks, as it runs the
// Storybook docs map, so the Worker deployed is the facts on main at deploy.
// The committed copy is there for the typecheck and the tests; `--check` says
// whether it still matches. Both fail when the bake is over its byte budget
// (`DS_FACTS_BYTE_BUDGET`, measured on the shipped payload), and `test:bundle` holds the committed copy to it.
//
// Run: npm run generate:ds-facts  (`-- --check` to compare only)

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { loadFacts } from "../../../scripts/lib/ds-facts.mjs";
import { isEntry, main as runMain } from "../../../scripts/lib/findings.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(process.env.PLUS_UNO_ROOT ?? resolve(HERE, "../../.."));
export const DS_FACTS_PATH = "agents/uno-bot/src/generated/ds-facts.ts";
const OUT = DS_FACTS_PATH;
const COMPONENTS_DIR = "design-system/src/components";
const NORM = (text) => text.replace(/\r\n/g, "\n");

/** Drop the fields that say nothing: null, undefined, false and empty lists. */
function compact(record) {
  return Object.fromEntries(
    Object.entries(record).filter(([, v]) => v !== null && v !== undefined && v !== false && !(Array.isArray(v) && !v.length)),
  );
}

/**
 * A component's generated doc, repo-relative, found by name the way the
 * component index finds it: `<group>/<Name>/index.md`, or `<group>/<Name>.md`
 * for a component filed flat. Null when it has none.
 */
export function generatedDocFor(root, name) {
  const base = join(root, COMPONENTS_DIR);
  if (!existsSync(base)) return null;
  for (const group of readdirSync(base).sort()) {
    const groupDir = join(base, group);
    if (!statSync(groupDir).isDirectory()) continue;
    for (const candidate of [join(groupDir, name, "index.md"), join(groupDir, `${name}.md`)]) {
      if (existsSync(candidate)) return relative(root, candidate).split("\\").join("/");
    }
  }
  return null;
}

/**
 * The baked facts, as the in-Worker lookup reads them.
 *
 * @param {ReturnType<import('../../../scripts/lib/ds-facts.mjs').loadFacts>} facts
 * @param {{ docFor?: (name: string) => string | null, inventions: { components: object[], props: object[], tokens: object[] } }} opts
 */
export function bakeFacts(facts, { docFor = () => null, inventions }) {
  // The barrels already say where a name is imported from, so a component carries
  // its import line only where it differs from what the lookup works out from them.
  const barrels = Object.entries(facts.barrels);
  const fromBarrels = (name) => {
    const spec = barrels.find(([, names]) => [...names].includes(name))?.[0];
    return spec ? `import { ${name} } from '${spec}';` : null;
  };
  const components = facts.manifests.components.components.map(({ name }) => {
    const a = facts.lookup(name);
    return compact({
      name,
      kind: a.kind,
      import: a.import === fromBarrels(name) ? null : a.import,
      group: a.group,
      source: a.source,
      doc: a.kind === "component" ? docFor(name) : null,
      summary: a.summary,
      aliasOf: a.aliasOf,
      props: (a.props ?? []).map((p) =>
        compact({ name: p.name, type: p.type, values: p.values, default: p.default, required: p.required === true, deprecated: p.deprecated, from: p.from }),
      ),
    });
  });
  const groups = [...new Set(facts.manifests.tokens.tokens.map((t) => t.group))];
  const row = (r) => compact({ not: r.not, use: [...r.use], why: r.why ?? null });
  return {
    components,
    barrels: Object.fromEntries(Object.entries(facts.barrels).map(([spec, names]) => [spec, [...names].sort()])),
    tokenGroups: groups,
    // [name, tier, group index, value, intent]: 1,400 records, so a tuple.
    tokens: facts.manifests.tokens.tokens.map((t) => [t.name, t.tier, groups.indexOf(t.group), t.value, t.intent ?? null]),
    inventions: {
      components: inventions.components.map(row),
      props: inventions.props.map(row),
      tokens: inventions.tokens.map(row),
    },
    retired: [...facts.retired],
  };
}

/**
 * The most bytes the built-in facts may weigh, measured on the shipped payload
 * (`JSON.stringify` of the baked value); the source file's layout is free. They ship in the Worker, which
 * stays on Workers Free and its script-size limit, and since the hosted MCP
 * answers first they are the fallback, so growth here buys an outage answer
 * and nothing else. 279,906 bytes on 2026-11-08, grown ~3.7k across the five
 * bakes that day; 300k left ~1.2k by 2026-11-20, and 320k leaves ~20k (6%), room for a release's worth of
 * components and tokens, and fails on a new kind of field arriving unnoticed.
 * 330k covers the move to ui-sdk: a moved component lists its new prop names beside the old ones
 * until the old ones go, and the first one put the bake 330 bytes over.
 * 335k: Toggle and ToggleGroup joined the design system, about 1.5k between them.
 * 336k: the two chart text colors bought the bytes.
 * 338k: the two Panel hang tokens, over after merging main.
 * 339k: the RowAction tip and the DynamicTable lost-sort fallback, over after merging main.
 * 340k: 44 prop defaults the component data had missed (`disabled` is `false`), 210 bytes over.
 * 342k: TimeTracks joined the design system, about 1.5k.
 * 345k: Field and TriggerMenu joined the design system.
 * 350k: UI SDK's missing components join the design system (split view, toolbar, context menu, drawer),
 * about 1.4k over at first, with room for the rest of that batch.
 * 345k: DateInput, TimeInput, Listbox and Range's second handle.
 * 355k: the whole UI SDK batch landed together and came out 1.1k over 350k.
 * 360k: CellGrid, SortableTree and SelectionGrid joined the design system, about 1.5k each.
 * 365k: ThemeControl, XYPad and Canvas joined the design system, about 1.5k each.
 * 370k: SwipeList, WheelPicker and Preferences joined the design system.
 * Raise it in a PR that says what the bytes bought.
 */
export const DS_FACTS_BYTE_BUDGET = 370_000;

/**
 * Null when `payload` fits the budget, else what to say: the overrun in UTF-8 bytes.
 * It measures the shipped payload, `JSON.stringify(baked)`; the source file's
 * formatting (line breaks, one record per line) is free.
 */
export function budgetOverrun(payload, budget = DS_FACTS_BYTE_BUDGET) {
  const bytes = Buffer.byteLength(payload, "utf8");
  if (bytes <= budget) return null;
  const over = bytes - budget;
  return `${OUT} is ${bytes} bytes, ${over} byte${over === 1 ? "" : "s"} over DS_FACTS_BYTE_BUDGET (${budget}): cut what the bake keeps, or raise the budget in scripts/generate-ds-facts.mjs and say why`;
}

/**
 * One array element per line, so two branches that change different records change
 * different lines and merge without a conflict. The values are the same JSON.
 */
const lines = (items) => (items.length ? `[\n${items.map((item) => JSON.stringify(item)).join(",\n")}\n]` : "[]");

/**
 * The token tuples, one line per run of one group. A line per token would carry the file
 * over its byte budget; a run is as fine as the budget allows and a new token still lands
 * on its own group's line.
 */
function tokenLines(tokens) {
  const rows = [];
  let previous = null;
  for (const token of tokens) {
    const text = JSON.stringify(token);
    if (rows.length && token[2] === previous) rows[rows.length - 1] += `,${text}`;
    else rows.push(text);
    previous = token[2];
  }
  return rows.length ? `[\n${rows.join(",\n")}\n]` : "[]";
}

/** The generated module's text. */
export function renderDsFacts(baked) {
  const field = (key, value) => {
    if (key === "components" || key === "retired") return lines(value);
    if (key === "tokens") return tokenLines(value);
    if (key === "barrels" || key === "inventions") {
      return `{\n${Object.entries(value).map(([name, items]) => `${JSON.stringify(name)}:${lines(items)}`).join(",\n")}\n}`;
    }
    return JSON.stringify(value);
  };
  const body = Object.entries(baked).map(([key, value]) => `${JSON.stringify(key)}:${field(key, value)}`).join(",\n");
  return (
    "// GENERATED by scripts/generate-ds-facts.mjs from the DS facts module (scripts/lib/ds-facts.mjs)\n" +
    "// — do not edit by hand. Run: npm run generate:ds-facts\n" +
    "// Read by src/integrations/ds-facts.ts.\n" +
    'import type { BakedDsFacts } from "../integrations/ds-facts";\n\n' +
    `export const DS_FACTS: BakedDsFacts = {\n${body}\n};\n`
  );
}

/** @returns {{path: string, content: string}[]} the rendered DS facts module, without writing */
export function artifacts(repoRoot = ROOT) {
  const facts = loadFacts(repoRoot);
  const inventionsPath = join(repoRoot, "design-system/agent-views/_inventions.json");
  const inventions = existsSync(inventionsPath)
    ? JSON.parse(readFileSync(inventionsPath, "utf8"))
    : { components: [], props: [], tokens: [] };
  const baked = bakeFacts(facts, { docFor: (name) => generatedDocFor(repoRoot, name), inventions });
  return [{ path: OUT, content: renderDsFacts(baked), payload: JSON.stringify(baked) }];
}

/** The drift check. Reports and never writes. */
export function run({ repoRoot = ROOT, budget = DS_FACTS_BYTE_BUDGET } = {}) {
  const found = [];
  for (const { path, content, payload } of artifacts(repoRoot)) {
    const overrun = budgetOverrun(payload, budget);
    if (overrun) found.push({ file: path, message: overrun });
    const abs = join(repoRoot, path);
    if (!existsSync(abs) || NORM(readFileSync(abs, "utf8")) !== content) {
      found.push({
        file: path,
        message: "is stale or missing — run: npm run regenerate",
      });
    }
  }
  return found;
}

export const summary = () => `${OUT} matches the DS facts module and fits within ${DS_FACTS_BYTE_BUDGET} bytes`;

if (isEntry(import.meta.url)) {
  if (process.argv.includes("--check")) {
    runMain(import.meta.url, "check:ds-facts", { run, summary });
  } else {
    const [{ content: text, payload }] = artifacts(ROOT);
    const out = resolve(ROOT, OUT);
    const committed = existsSync(out) ? readFileSync(out, "utf8") : null;
    const overrun = budgetOverrun(payload);
    if (overrun) {
      console.error(overrun);
      process.exit(1);
    }
    if (committed !== text) writeFileSync(out, text, "utf8");
    console.log(`${OUT}: ${text === committed ? "unchanged" : "written"} (${text.length} chars)`);
  }
}
