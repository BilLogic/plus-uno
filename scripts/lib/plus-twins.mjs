/**
 * Which PLUS component is built on which ui-sdk component, read from imports.
 *
 * A PLUS component is a file named for something `@/components` exports. Its
 * imports are followed through PLUS's own support files (`component-helpers.mjs`),
 * so Select reaches the ui-sdk Listbox through `_internal/OptionList`. A ui-sdk
 * component is one the installed `@ui-sdk/react` ships a docs page for, so its
 * plain modules (`primitive`, `color`, `shortcuts`) are not one. The same name
 * under `@ui-sdk/core` counts too: Flag is built on `@ui-sdk/core/toast`.
 */

import fs from 'node:fs';
import path from 'node:path';

import { behaviorOf } from './component-behavior.mjs';
import { helperSources } from './component-helpers.mjs';
import { readBarrel } from './ds-facts.mjs';

const COMPONENTS = 'design-system/src/components';
const SDK_DOCS = 'node_modules/@ui-sdk/react/docs/components';

const read = (file) => (fs.statSync(file, { throwIfNoEntry: false })?.isFile() ? fs.readFileSync(file, 'utf8') : null);

/** Every component the installed `@ui-sdk/react` ships, by its docs page. */
export function shippedComponents(root) {
  const dir = path.join(root, SDK_DOCS);
  if (!fs.existsSync(dir)) throw new Error(`${SDK_DOCS} is not installed. Run: npm ci`);
  return fs.readdirSync(dir).filter((file) => file.endsWith('.md')).map((file) => file.slice(0, -3)).sort();
}

/** The ui-sdk components among a component's `parts` (`react/select`, `core/toast`). */
const componentsIn = (parts, shipped) => new Set(parts.map((part) => part.replace(/^(?:react|core)\//, '')).filter((name) => shipped.has(name)));

/**
 * One row per ui-sdk component PLUS builds on.
 *
 *   twins   the PLUS components whose own files import it; where only a shared
 *           support file does, the components that reach it through that file
 *   inside  the other PLUS components that reach it through a support file
 *
 * @returns {{sdk: string, twins: string[], inside: string[]}[]}
 */
export function plusTwins(root) {
  const shipped = new Set(shippedComponents(root));
  const exported = new Set(readBarrel(root).names);
  const files = fs
    .readdirSync(path.join(root, COMPONENTS), { recursive: true })
    .map((file) => path.join(root, COMPONENTS, file))
    .filter((file) => /[\\/][A-Z]\w*\.[jt]sx$/.test(file) && !/[\\/]_/.test(path.relative(root, file)))
    .filter((file) => exported.has(path.parse(file).name));
  const isComponent = new Set(files);

  const rows = new Map();
  const add = (sdk, side, name) => {
    if (!rows.has(sdk)) rows.set(sdk, { own: new Set(), shared: new Set() });
    rows.get(sdk)[side].add(name);
  };
  for (const jsx of files) {
    const { name, dir } = path.parse(jsx);
    const source = read(jsx);
    const helpers = helperSources({ jsx, source, root, read });
    // A component filed flat in its group has no folder of its own.
    const isFlat = path.dirname(dir) === path.join(root, COMPONENTS);
    const own = isFlat ? [] : helpers.filter((h) => h.path.startsWith(dir + path.sep) && !isComponent.has(h.path));
    const partsWith = (list) => componentsIn(behaviorOf(source, [], list.map((h) => h.source)).parts, shipped);
    const mine = partsWith(own);
    for (const sdk of partsWith(helpers)) add(sdk, mine.has(sdk) ? 'own' : 'shared', name);
  }
  return [...rows]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([sdk, { own, shared }]) => {
      const [twins, inside] = own.size ? [own, shared] : [shared, own];
      return { sdk, twins: [...twins].sort(), inside: [...inside].sort() };
    });
}
