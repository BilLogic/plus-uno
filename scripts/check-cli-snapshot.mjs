#!/usr/bin/env node
/**
 * `npm run check:cli-snapshot` — the CLI package and DS lookup cannot ship
 * missing barrel exports or retired template paths.
 *
 * Checks three seams before a `@plus-uno/cli` publish or PR merge:
 *   1. Every component indexed in `design-system/agent-views/components.json`
 *      is exported from the `@/components` barrel (unless explicitly listed in
 *      `UNEXPORTED_EXEMPTIONS` with its reason).
 *   2. Neither `components.json`, `ds-index.json`, nor live `createLookup()`
 *      (`ds find` / `ds get` / `ds guide`) emits an import or source path
 *      under the retired templates alias or old templates folder.
 *   3. No file baked into the CLI snapshot (`bakedFiles` from
 *      `build-cli-package.mjs`, plus `packages/cli/dist` when built) cites
 *      that retired alias or folder.
 *
 * Run: npm run check:cli-snapshot
 */

import fs from 'node:fs';
import path from 'node:path';

import {
  SNAPSHOT_DIRS,
  SNAPSHOT_EXCLUDED,
  SNAPSHOT_EXCLUDED_PREFIXES,
  SNAPSHOT_FILES,
  bakedFiles,
} from './build-cli-package.mjs';
import { REPO_ROOT } from './lib/corpus.mjs';
import { readBarrel } from './lib/ds-facts.mjs';
import { DS_INDEX, createLookup, parseDsIndex, render } from './lib/ds-lookup.mjs';
import { byRoot, main } from './lib/findings.mjs';

export { REPO_ROOT };

export const COMPONENTS_JSON = 'design-system/agent-views/components.json';
export { DS_INDEX };

/**
 * Indexed parts that are intentionally not exported from `@/components` (for
 * example an internal helper), keyed by exact name with the reason.
 */
export const UNEXPORTED_EXEMPTIONS = Object.freeze({});

const BARREL_SPEC = '@/components';
const RETIRED_SPEC = `@/${'templates'}`;
const RETIRED_DIR = `src/${'templates'}`;
const TEMPLATES_REF = new RegExp(
  String.raw`(?<![\w/.-])${RETIRED_SPEC}(?![\w-])|(?<![\w-])${RETIRED_DIR}(?![\w-])`,
  'g',
);
const NL = String.fromCharCode(10);
const TEXT_EXT = /\.(?:jsx?|tsx?|mjs|cjs|mdx?|scss|css|json|html)$/;

const lineOf = (text, index) => text.slice(0, index).split(NL).length;
const posixPath = (p) => p.split(path.sep).join('/');

export const REMEDY =
  '  -> Export every indexed component from `' +
  BARREL_SPEC +
  '` and regenerate agent views (`npm run generate:agent && npm run generate:ds-index`);' +
  NL +
  '     remove any retired `' +
  RETIRED_SPEC +
  '` or `' +
  RETIRED_DIR +
  '/` import or source path.';

function resolveRel(repoRoot, relOrAbs) {
  return path.isAbsolute(relOrAbs) ? relOrAbs : path.join(repoRoot, relOrAbs);
}

function toRel(repoRoot, relOrAbs) {
  return path.isAbsolute(relOrAbs) ? posixPath(path.relative(repoRoot, relOrAbs)) : posixPath(relOrAbs);
}

function firstMatch(text) {
  if (typeof text !== 'string' || !text) return null;
  TEMPLATES_REF.lastIndex = 0;
  return TEMPLATES_REF.exec(text);
}

function walkSnapshotSubset(repoRoot) {
  const excluded = (file) =>
    SNAPSHOT_EXCLUDED.has(file) || SNAPSHOT_EXCLUDED_PREFIXES.some((prefix) => file.startsWith(prefix));
  const out = new Set();

  for (const f of SNAPSHOT_FILES) {
    if (!excluded(f) && fs.existsSync(path.join(repoRoot, f))) out.add(f);
  }

  function walk(dir, exts, names) {
    const absDir = path.join(repoRoot, dir);
    if (!fs.existsSync(absDir)) return;
    for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
      const rel = posixPath(path.join(dir, entry.name));
      if (entry.isDirectory()) walk(rel, exts, names);
      else if ((!exts || exts.includes(path.extname(entry.name)) || names?.includes(entry.name)) && !excluded(rel)) {
        out.add(rel);
      }
    }
  }

  for (const [dir, exts, names] of SNAPSHOT_DIRS) walk(dir, exts, names);
  return [...out].sort();
}

function collectSnapshotFiles(repoRoot) {
  const hasCliClosure =
    fs.existsSync(path.join(repoRoot, 'scripts/ds.mjs')) &&
    fs.existsSync(path.join(repoRoot, 'scripts/lib/ds-mcp-server.mjs')) &&
    SNAPSHOT_DIRS.every(([dir]) => fs.existsSync(path.join(repoRoot, dir)));
  return hasCliClosure ? bakedFiles(repoRoot) : walkSnapshotSubset(repoRoot);
}

function walkBuiltDir(rootDir) {
  const out = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (TEXT_EXT.test(entry.name)) out.push(abs);
    }
  }
  walk(rootDir);
  return out.sort();
}

function scanValue(value, keyPath, file, findings) {
  if (typeof value === 'string') {
    const m = firstMatch(value);
    if (m) {
      findings.push({
        file,
        message: `${keyPath} references retired ${m[0]}`,
      });
    }
    return;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) scanValue(value[i], `${keyPath}[${i}]`, file, findings);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) scanValue(v, `${keyPath}.${k}`, file, findings);
  }
}

function evaluate({
  repoRoot = REPO_ROOT,
  componentsPath = COMPONENTS_JSON,
  dsIndexPath = DS_INDEX,
  snapshotRoot = null,
  exemptions = UNEXPORTED_EXEMPTIONS,
  includeLookup = true,
  includeSnapshot = true,
} = {}) {
  const findings = [];
  let componentsCount = 0;
  let lookupEntriesCount = 0;
  let snapshotFilesCount = 0;

  // 1. Existence index (`components.json`) vs `@/components` barrel
  const compRel = toRel(repoRoot, componentsPath);
  const compAbs = resolveRel(repoRoot, componentsPath);
  let manifest = null;
  if (!fs.existsSync(compAbs)) {
    findings.push({ file: compRel, message: `missing component existence index (${compRel})` });
  } else {
    try {
      manifest = JSON.parse(fs.readFileSync(compAbs, 'utf8'));
    } catch (err) {
      findings.push({ file: compRel, message: `invalid JSON in ${compRel}: ${err.message}` });
    }
  }

  const barrel = readBarrel(repoRoot, BARREL_SPEC);
  const exported = new Set(barrel.names);
  if (barrel.names.length === 0) {
    findings.push({
      file: 'design-system/src/components/index.js',
      message: `public barrel '${BARREL_SPEC}' exports no names`,
    });
  }

  if (manifest && Array.isArray(manifest.components)) {
    componentsCount = manifest.components.length;
    const indexedNames = new Set(manifest.components.map((c) => c.name));

    for (const [name, reason] of Object.entries(exemptions)) {
      if (typeof reason !== 'string' || !reason.trim()) {
        findings.push({ file: compRel, message: `unexported exemption '${name}' must state a reason` });
      }
      if (!indexedNames.has(name) || exported.has(name)) {
        findings.push({
          file: compRel,
          message: `stale unexported exemption '${name}' (either not in ${compRel} or already exported from '${BARREL_SPEC}')`,
        });
      }
    }

    for (const entry of manifest.components) {
      if (!Object.hasOwn(exemptions, entry.name) && !exported.has(entry.name)) {
        findings.push({
          file: compRel,
          message: `${entry.name} is indexed in ${compRel} but not exported from '${BARREL_SPEC}'`,
        });
      }
      for (const field of ['import', 'source', 'implementedAs', 'docs']) {
        const m = firstMatch(entry[field]);
        if (m) {
          findings.push({
            file: compRel,
            message: `${entry.name}.${field} references retired ${m[0]}`,
          });
        }
      }
    }
  }

  // 2. Lookup index (`ds-index.json`) and live `createLookup` (`ds find`, `ds get`, `ds guide`)
  if (dsIndexPath) {
    const indexRel = toRel(repoRoot, dsIndexPath);
    const indexAbs = resolveRel(repoRoot, dsIndexPath);
    let dsIndex = null;
    if (!fs.existsSync(indexAbs)) {
      findings.push({ file: indexRel, message: `missing lookup index (${indexRel})` });
    } else {
      try {
        dsIndex = parseDsIndex(fs.readFileSync(indexAbs, 'utf8'));
      } catch (err) {
        findings.push({ file: indexRel, message: `invalid lookup index ${indexRel}: ${err.message}` });
      }
    }

    if (dsIndex) {
      const entries = dsIndex.entries ?? [];
      lookupEntriesCount = entries.length;

      for (const barrelKey of Object.keys(dsIndex.barrels ?? {})) {
        const m = firstMatch(barrelKey);
        if (m) {
          findings.push({ file: indexRel, message: `barrels key '${barrelKey}' references retired ${m[0]}` });
        }
      }

      for (const entry of entries) {
        for (const field of ['import', 'source', 'doc', 'docs', 'text']) {
          const m = firstMatch(entry[field]);
          if (m) {
            findings.push({
              file: indexRel,
              message: `entry ${entry.name}.${field} references retired ${m[0]}`,
            });
          }
        }
      }

      for (const section of ['topics', 'guides', 'rules', 'flows', 'referenceScreens', 'contextPages', 'inventions']) {
        if (dsIndex[section]) scanValue(dsIndex[section], section, indexRel, findings);
      }

      if (includeLookup && indexRel === DS_INDEX) {
        const lookup = createLookup(repoRoot, { readPaths: false });
        for (const entry of entries) {
          const found = lookup.find(entry.name);
          const findText = render('find', found);
          const mFind = firstMatch(findText);
          if (mFind) {
            findings.push({
              file: indexRel,
              message: `ds find("${entry.name}") output references retired ${mFind[0]}`,
            });
          }
          for (const row of found.results ?? []) {
            for (const field of ['import', 'source', 'doc']) {
              const mRow = firstMatch(row[field]);
              if (mRow) {
                findings.push({
                  file: indexRel,
                  message: `ds find("${entry.name}") row ${row.name}.${field} references retired ${mRow[0]}`,
                });
              }
            }
          }

          const got = lookup.get(entry.name);
          const getText = render('get', got);
          const mGet = firstMatch(getText);
          if (mGet) {
            findings.push({
              file: indexRel,
              message: `ds get("${entry.name}") output references retired ${mGet[0]}`,
            });
          }
          for (const rec of got.records ?? []) {
            for (const field of ['import', 'source', 'doc']) {
              const mRec = firstMatch(rec[field]);
              if (mRec) {
                findings.push({
                  file: indexRel,
                  message: `ds get("${entry.name}") record ${rec.name}.${field} references retired ${mRec[0]}`,
                });
              }
            }
          }
        }

        for (const topic of Object.keys(dsIndex.topics ?? {})) {
          const guided = lookup.guide(topic, { full: true });
          const guideText = render('guide', guided);
          const mGuide = firstMatch(guideText);
          if (mGuide) {
            findings.push({
              file: indexRel,
              message: `ds guide("${topic}") output references retired ${mGuide[0]}`,
            });
          }
        }
      }
    }
  }

  // 3. Baked CLI snapshot files (and built `packages/cli/dist` if present)
  if (includeSnapshot) {
    const files = collectSnapshotFiles(repoRoot);
    snapshotFilesCount = files.length;

    for (const rel of files) {
      if (rel === compRel || rel === (dsIndexPath ? toRel(repoRoot, dsIndexPath) : null)) continue;
      if (!TEXT_EXT.test(rel)) continue;
      const text = fs.readFileSync(path.join(repoRoot, rel), 'utf8');
      for (const m of text.matchAll(TEMPLATES_REF)) {
        findings.push({
          file: rel,
          line: lineOf(text, m.index),
          message: `snapshot file references retired ${m[0]}`,
        });
      }
    }

    const builtDir = snapshotRoot ?? path.join(repoRoot, 'packages/cli/dist');
    if (fs.existsSync(builtDir) && fs.statSync(builtDir).isDirectory()) {
      for (const abs of walkBuiltDir(builtDir)) {
        const rel = posixPath(path.relative(repoRoot, abs));
        const text = fs.readFileSync(abs, 'utf8');
        for (const m of text.matchAll(TEMPLATES_REF)) {
          findings.push({
            file: rel,
            line: lineOf(text, m.index),
            message: `built CLI snapshot references retired ${m[0]}`,
          });
        }
      }
    }
  }

  return { componentsCount, lookupEntriesCount, snapshotFilesCount, findings };
}

const cached = byRoot((repoRoot) => evaluate({ repoRoot }));

function isDefaultOptions(opts) {
  return (
    opts.componentsPath === undefined &&
    opts.dsIndexPath === undefined &&
    opts.snapshotRoot === undefined &&
    opts.exemptions === undefined &&
    opts.includeLookup === undefined &&
    opts.includeSnapshot === undefined
  );
}

/** @returns {import('./lib/findings.mjs').Finding[]} */
export function run(opts = {}) {
  const repoRoot = opts.repoRoot ?? REPO_ROOT;
  return (isDefaultOptions(opts) ? cached(repoRoot) : evaluate({ ...opts, repoRoot })).findings;
}

export function summary({ repoRoot = REPO_ROOT } = {}) {
  const { componentsCount, lookupEntriesCount, snapshotFilesCount } = cached(repoRoot);
  return `${componentsCount} indexed component(s) exported from '${BARREL_SPEC}', ${lookupEntriesCount} lookup entries & ${snapshotFilesCount} snapshot files clean`;
}

main(import.meta.url, 'check:cli-snapshot', { run, summary, remedy: REMEDY });
