/**
 * The generated file of a component, and the props table read from it.
 *
 * Storybook's own props table needs a docgen package that Storybook 11 no longer
 * brings with it. Without one it knows only the props a story writes `argTypes`
 * for: it calls every other prop `any`, marks it required, and gives it no
 * description. The generated file has all of that already, read from the
 * component's propTypes, and it is what agents read, so the page shows that table.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Markdown } from '@storybook/addon-docs/blocks';

import { useScrollsSideways } from './lib/use-scrolls-sideways.js';
import { agentViewEntry, agentViewSlug, propsTableOf } from './lib/component-tabs-contract.js';

/**
 * Every generated agent file, through ONE raw glob (ADR-040), so no MDX page
 * carries agent text and the tab cannot show anything but the committed bytes.
 * Lazy: each file is its own chunk, fetched when its Harness opens, so the
 * docs bundle does not carry a hundred files to show one.
 *
 * The patterns match what `npm run generate:component-docs` writes: nested
 * components' `index.md`, flat components' `<Name>.md` (the group index is
 * excluded — it is a list, not a component), and `index.md` beside a pattern
 * and the Logo. A docs-only container, pattern or foundation page's file is the
 * one `npm run generate:docs-agent-files` writes under
 * `agent-views/<containers|patterns|foundations>/`.
 */
const AGENT_DOCS = import.meta.glob(
  [
    '../components/*/*/index.md',
    '../components/*/*/*/index.md',
    '../components/*/*.md',
    '!../components/*/index.md',
    '../assets/*/index.md',
    '../../agent-views/containers/*.md',
    '../../agent-views/patterns/*.md',
    '../../agent-views/foundations/*.md',
  ],
  { query: '?raw', import: 'default' },
);

/**
 * A table's name: the heading above it, else its first header. A second table
 * under the same name is numbered, so no two regions on a page share one.
 */
function tableLabel(box) {
  const baseOf = (table) => {
    let heading = table.previousElementSibling;
    while (heading && !/^H[1-6]$/.test(heading.tagName)) heading = heading.previousElementSibling;
    return (heading?.textContent || table.querySelector('th')?.textContent || 'Generated file').trim();
  };
  const base = baseOf(box);
  const tables = [...(box.parentElement?.querySelectorAll('.sb-ds-agent-view__table') || [])];
  const index = tables.filter((table) => baseOf(table) === base).indexOf(box);
  return index > 0 ? `${base} table ${index + 1}` : `${base} table`;
}

/**
 * A table in the generated file keeps its own width and scrolls in its own box,
 * so a wide one never pushes the docs column wide. The box takes focus and a name
 * only while it scrolls sideways, so the keyboard can scroll it.
 */
function AgentViewTable({ boxClassName, ...props }) {
  const ref = useRef(null);
  const { scrolls, label } = useScrollsSideways(ref, tableLabel);
  return (
    <div
      ref={ref}
      className={boxClassName ? `sb-ds-agent-view__table ${boxClassName}` : 'sb-ds-agent-view__table'}
      {...(scrolls ? { role: 'region', 'aria-label': label, tabIndex: 0 } : {})}
    >
      <table {...props} />
    </div>
  );
}

/** `slugify` and the table box: Storybook's block keeps its own overrides beside them. */
export const AGENT_VIEW_MARKDOWN = { slugify: agentViewSlug, overrides: { table: AgentViewTable } };

/** The props table drawn as the page's own tables are (`DocsTable`), still scrolling in its box. */
const PropsTable = (props) => <AgentViewTable {...props} boxClassName="sb-ds-doc-table-wrap sb-unstyled" className="sb-ds-doc-table" />;
const PROPS_MARKDOWN = { overrides: { table: PropsTable } };

/**
 * The stories file a resolved story or meta came from. Storybook records it as
 * the meta's `parameters.fileName`.
 */
const importPathOf = (resolved) =>
  resolved?.csfFile?.meta?.parameters?.fileName ??
  resolved?.preparedMeta?.parameters?.fileName ??
  resolved?.story?.parameters?.fileName;

/** The generated file beside the story or meta `useOf` resolved, or null. */
export function useAgentEntry(resolved) {
  const importPath = importPathOf(resolved);
  return useMemo(() => agentViewEntry(AGENT_DOCS, { importPath }), [importPath]);
}

/** The generated file's text: `null` while it loads, and `failed` when it could not. */
export function useAgentText(entry) {
  const [state, setState] = useState({ text: null, failed: false });
  useEffect(() => {
    let live = true;
    setState({ text: null, failed: false });
    if (!entry) return undefined;
    Promise.resolve(entry.value())
      .then((value) => live && setState({ text: String(value), failed: false }))
      .catch(() => live && setState({ text: null, failed: true }));
    return () => {
      live = false;
    };
  }, [entry]);
  return state;
}

/**
 * A component's props, from its generated file. `fallback` stands in when there is
 * no file, or when the file is about another component: a part's story can sit
 * beside its parent's file.
 *
 * @param {ReturnType<typeof useAgentEntry>} props.entry
 * @param {{ propTypes?: object }} [props.component] The component the story draws.
 * @param {React.ReactNode} props.fallback
 */
export function GeneratedProps({ entry, component, fallback }) {
  const { text, failed } = useAgentText(entry);
  if (!entry || failed) return fallback;
  if (text === null) return null;
  const table = propsTableOf(text, component?.propTypes);
  return table ? <Markdown options={PROPS_MARKDOWN}>{table}</Markdown> : fallback;
}
