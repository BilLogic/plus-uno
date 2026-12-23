/**
 * The machine-readable agent views: `agent-views/components.json` and
 * `agent-views/tokens.json`.
 *
 * The markdown views answer a reader; these answer a program. `check:ds-usage`,
 * the design-system usage eval and the lookup CLI all read them, so each fact
 * an agent can be held to (a component exists, a prop accepts these values, a
 * token sits on this tier) has one machine copy, derived from the same parse
 * that writes the markdown.
 *
 * Pure: the generators parse source and hand plain records in; nothing here
 * touches the disk.
 */

export const TIERS = ['primitive', 'semantic', 'component'];

const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);

/**
 * Read a deprecation out of a prop's description. Two markers count: the
 * JSDoc `@deprecated` tag, and a description that opens with "Deprecated:".
 * Prose that only mentions the word elsewhere is not a marker.
 *
 * @param {string} description
 * @returns {{replacement: string|null} | null}
 */
export function deprecationOf(description) {
  if (!description) return null;
  const marked = /@deprecated\b/.test(description) || /^\s*Deprecated:/.test(description);
  if (!marked) return null;
  const named = description.match(/\buse\s+`([^`]+)`/i);
  return { replacement: named ? named[1] : null };
}

/**
 * A parsed component with the props it passes on to another one (`owner`)
 * added after its own, each marked `from` its owner. A name the component
 * declares itself keeps its own entry. No default is carried: the component may
 * set the prop before the caller's reaches it, as AiChat does.
 *
 * @param {ParsedComponent} component
 * @param {ParsedComponent} owner
 * @param {string[]} names  what reaches the owner (`forwardedProps`)
 */
export function withPassedProps(component, owner, names) {
  const own = new Set(component.props.map((p) => p.name));
  const passed = owner.props
    .filter((p) => names.includes(p.name) && !own.has(p.name))
    .map((p) => ({ ...p, description: owner.descriptions?.[p.name] || p.description, from: owner.name }));
  return { ...component, props: [...component.props, ...passed] };
}

/**
 * One record per barrel export, each with its `kind`: a `component` or a
 * `container` from `@/components`. A component the barrel does not export is not part of the
 * public surface and is left out; an export with no parsed component (a hook,
 * a constant) is still listed, with `props: null`, so the manifest and the
 * existence index agree name for name.
 *
 * @param {{
 *   exports: string[],
 *   components: ParsedComponent[],
 *   containers?: {name: string, from: string}[],
 *   parsedContainers?: ParsedComponent[],
 *   version: string,
 * }} input
 *
 * @typedef {{name: string, group: string, source: string, summary?: string,
 *   props: {name: string, type: string, description: string, enumValues: string[]|null}[],
 *   defaults?: Record<string,string>, descriptions?: Record<string,string>,
 *   doc?: {implementedAs?: string, stories?: string[], tokens?: string[], subComponents?: object[], behavior?: object}}} ParsedComponent
 */
export function buildComponentsManifest({ exports, components, containers, parsedContainers, version }) {
  const extraContainers = containers ?? [];
  const parsedExtra = parsedContainers ?? [];
  const componentNames = new Set(exports);
  for (const { name, from } of extraContainers) {
    if (componentNames.has(name)) throw new Error(`${name} is exported from both @/components and ${from}: one name, one record`);
  }
  const parsedComponents = new Map(components.map((c) => [c.name, c]));
  const parsedContainer = new Map(parsedExtra.map((c) => [c.name, c]));
  const records = [
    ...[...componentNames].map((name) => {
      const parsed = parsedComponents.get(name);
      // A container is the component in its own folder under containers/; a part filed inside a container's folder (Page header in Page) is a component.
      const kind = !extraContainers.length && parsed?.group === 'containers' && parsed.source?.endsWith(`/containers/${name}/${name}.jsx`) ? 'container' : 'component';
      return recordOf(name, parsed, kind, '@/components');
    }),
    ...extraContainers.map(({ name, from }) => recordOf(name, parsedContainer.get(name), 'container', from)),
  ];
  // `behavior.uses` holds what the file imported from PLUS paths; only a component or container is a use, and never itself.
  const known = new Set(records.map((r) => r.name));
  for (const r of records) if (r.behavior) r.behavior = { ...r.behavior, uses: r.behavior.uses.filter((n) => known.has(n) && n !== r.name) };
  return { version, components: records.sort(byName) };
}

function recordOf(name, c, kind, from) {
  const line = `import { ${name} } from '${from}';`;
  if (!c) return { name, kind, import: line, group: null, source: null, summary: null, props: null };
  return {
    name,
    kind,
    import: line,
    group: c.group,
    source: c.source,
    summary: c.summary || null,
    props: c.props.map((p) => {
      const description = (c.descriptions && c.descriptions[p.name]) || p.description || '';
      const required = /\(required\)$/.test(p.type);
      return {
        name: p.name,
        type: p.type.replace(/\s*\(required\)$/, ''),
        required,
        default: (c.defaults && c.defaults[p.name]) || null,
        values: p.enumValues && p.enumValues.length ? [...p.enumValues] : null,
        description: description.replace(/@deprecated\b\s*/g, '').trim() || null,
        deprecated: deprecationOf(p.description) || deprecationOf(description),
        ...(p.from ? { from: p.from } : {}),
      };
    }),
    // What the generated doc carries beyond props (`component-render.mjs`), present when the parse read it.
    ...(c.doc ?? {}),
  };
}

/**
 * One record per token name, in the order the sections list them and each
 * section its stylesheet's: a ladder's order is its meaning (a z-index or size
 * ladder reads small to large). A name that appears in two sections keeps its first.
 *
 * `intent` is present only where a plan gives one (`token-intent.mjs`): a
 * primitive never carries the field, and neither does a token no plan defines.
 * `dark` is present only on a token the dark color mode changes: its resolved
 * dark value, so a page that shows both modes reads them from here.
 *
 * @param {{group: string, tier: string, tokens: {name: string, value: string}[]}[]} sections
 * @param {Map<string, string>} [intents]  token name -> intent
 * @param {Map<string, string>} [darks]    token name -> resolved dark value
 */
export function buildTokensManifest(sections, intents = new Map(), darks = new Map()) {
  const seen = new Map();
  for (const { group, tier, tokens } of sections) {
    if (!TIERS.includes(tier)) {
      throw new Error(`token section "${group}" has tier "${tier}"; expected one of ${TIERS.join(', ')}`);
    }
    for (const { name, value } of tokens) {
      if (seen.has(name)) continue;
      const record = { name, tier, group, value: value.trim() };
      const intent = tier === 'primitive' ? null : intents.get(name);
      if (intent) record.intent = intent;
      const dark = darks.get(name);
      if (dark !== undefined) record.dark = dark;
      seen.set(name, record);
    }
  }
  return { tokens: [...seen.values()] };
}

/**
 * Stable JSON with the generated marker as its first key, so a reader opening
 * the file sees how to change it before anything else.
 */
export function serializeManifest(manifest, command) {
  const withHeader = {
    $generated: `DO NOT EDIT BY HAND. Generated by ${command} from design-system source; change the source and regenerate.`,
    ...manifest,
  };
  return `${JSON.stringify(withHeader, null, 2)}\n`;
}
