/**
 * The render half of #167 — the documented surface has to survive being used.
 *
 * `npm run check:doc-identifiers` proves a documented name EXISTS in source. It
 * cannot prove the component does anything with it: a `oneOf` can list a value
 * the render never branches on, and propTypes can declare a prop the body drops
 * on the floor (`Select` declares `required`, `onFocus` and `onBlur` and wires
 * none of them — #207). So this runs in a real browser, through the installed
 * `@storybook/addon-vitest` setup, and mounts every prop and variant the
 * authored pages name.
 *
 * Three assertions, and the boundary between them and #206 / #207 matters:
 *
 *   1. Every enum value a page names MOUNTS — the component renders a non-empty
 *      subtree with that value, rather than throwing or collapsing to nothing.
 *   2. When a page names two or more values of the same prop, the prop is not
 *      INERT — those renders are not all byte-identical. A page that documents
 *      eight button styles against a component that ignores `style` is the
 *      failure this catches, and no static check can.
 *   3. Every prop a page names is ACCEPTED — passing it (with a probe value
 *      matched to its declared type) still renders.
 *
 * What it deliberately does NOT assert is that a prop CHANGES anything.
 * `required` on Select genuinely does nothing, and the docs say so; asserting
 * per-prop effect would fail on a correctly-documented bug and push authors to
 * stop writing them down. Assertion 2 is scoped to enum props, where "renders
 * the variant" is the documented promise.
 *
 * Run: npx vitest run --project=storybook design-system/src/storybook-docs/DocumentedContract.stories.jsx
 */

import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { expect } from 'storybook/test';

import {
  documentedSurface,
  implSymbol,
  parsePropTypes,
} from '../../../scripts/doc-identifiers.mjs';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

/* ------------------------------------------------------------- the corpus */

const RAW = import.meta.glob(
  ['../components/**/*.{jsx,mdx}', '!**/*.test.jsx', '!**/*.stories.jsx'],
  { query: '?raw', import: 'default', eager: true },
);
/**
 * Eager, and with the sibling test files excluded — both deliberate.
 *
 * Eager: a lazy glob hides these modules from Vite's pre-run dependency scan,
 * so a component's own dependencies were optimized mid-run, which reloads
 * the page and aborts the file. That is the flake `vite.config.js` documents
 * under `optimizeDeps.include`. Every other story file imports its component
 * statically; this one has to look the same to the scanner.
 *
 * Excluded: `**\/*.test.jsx` are the design-system's own jsdom tests. They
 * import `@testing-library/react`, which is not a dependency of the browser
 * project — pulling them in made the whole dependency scan bail out, and then
 * everything optimized at runtime.
 */
const MODULES = import.meta.glob(
  ['../components/**/*.jsx', '!**/*.test.jsx', '!**/*.stories.jsx'],
  { eager: true },
);

/**
 * Component pages: an `<Name>.mdx` sitting beside the `<Name>.jsx` it documents.
 * `_internal` is out — those components are not an import surface, and #166
 * scoped the authored half to the public groups.
 */
/**
 * `<Name>.mdx` beside `<Name>.jsx` assumes one renderable default per file.
 * Object.jsx breaks that: its default export is `createObjectIcon`, a
 * factory that builds named icon components (`SessionIcon`, `StudentIcon`, ...) —
 * there is no single `<Object />` to mount. `implSymbol` correctly resolves
 * the factory's own propTypes for documentedSurface to scan, but `load()`
 * would then try to render the factory itself as a component and crash on
 * its string arguments.
 */
const NOT_A_SINGLE_COMPONENT = new Set(['Object']);

function documentedComponents() {
  const out = [];
  for (const mdxPath of Object.keys(RAW)) {
    // The container pages stay out, as they did while the containers lived outside `components/`: their own stories cover them.
    if (!mdxPath.endsWith('.mdx') || mdxPath.includes('/_internal/') || mdxPath.includes('/components/containers/')) continue;
    const name = mdxPath.split('/').pop().replace(/\.mdx$/, '');
    if (NOT_A_SINGLE_COMPONENT.has(name)) continue;
    const jsxPath = mdxPath.replace(/\.mdx$/, '.jsx');
    const source = RAW[jsxPath];
    if (!source) continue;

    const symbol = implSymbol(source, name);
    const props = new Map(parsePropTypes(source, symbol).map((p) => [p.name, p]));
    if (!props.size) continue;

    const surface = documentedSurface(RAW[mdxPath], name, props);
    if (!surface.variants.size && !surface.props.length) continue;
    out.push({
      name,
      jsxPath,
      propTypes: props,
      variants: surface.variants,
      documentedProps: surface.props,
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/* -------------------------------------------------------------- rendering */

/**
 * A value of the declared type — and only for the types where "of that type" is
 * enough. A first pass matched `PropTypes.string` anywhere in the declaration,
 * which handed `arrayOf(shape({ label: string }))` the string "Sample" and
 * produced eleven failures that were all this function's fault. Anything
 * composite returns `undefined` and the prop is skipped: a fabricated shape
 * tests the fabrication, not the component.
 */
const sampleElement = () => React.createElement('span', null, 'Sample');

function probeValue(name, meta) {
  if (meta.enumValues?.length) return meta.enumValues[0];
  const t = (meta.type ?? '').replace(/\.isRequired\s*$/, '').trim();
  if (t === 'PropTypes.bool') return true;
  if (t === 'PropTypes.string') return 'Sample';
  if (t === 'PropTypes.number') return 1;
  if (t === 'PropTypes.func') return () => {};
  if (t === 'PropTypes.element') return sampleElement();
  // A string is a legal node everywhere except as a child of an overlay
  // trigger, which clones its child and needs a real element to clone.
  if (t === 'PropTypes.node') return name === 'children' ? sampleElement() : 'Sample';
  // An empty array never fabricates an element shape, so it is safe even for
  // `arrayOf(shape({...}))`: it satisfies a required array prop's `.map()`
  // without inventing the shape inside it.
  if (/^PropTypes\.(array|arrayOf\()/.test(t)) return [];
  // `instanceOf(Date)` is a concrete, fabrication-free type: "now" is a real
  // Date, not an invented shape.
  if (t === 'PropTypes.instanceOf(Date)') return new Date();
  return undefined;
}

/**
 * The minimum that makes a component render at all.
 *
 * `show` and its synonyms are set because a component that starts hidden
 * renders nothing whatever variant you pass it — a Modal's `height="fill"`
 * would look like a broken variant when it is simply closed. Everything else is
 * the component's own required props plus a text label and an element child.
 */
const VISIBILITY = ['show', 'open', 'isOpen', 'visible'];

/**
 * Components whose empty state is to render nothing, and the one value that
 * gives them something to render. The same reasoning as `show`: a CountTag with no
 * number is hidden by contract, so every variant would look broken when it is
 * simply empty.
 */
const RENDERS_WITH = {
  CountTag: { value: 1 },
  // A signed change: with no value it says "No data" with no box, and `goodDirection` has no tone to move.
  ChangeTag: { value: 3 },
  // A sortable column and two rows out of order, so every sort variant draws differently.
  DynamicTable: {
    head: { cells: [{ key: 'name', content: 'Name', isSortable: true }] },
    rows: [
      { key: 'bea', cells: [{ key: 'Bea', content: 'Bea' }] },
      { key: 'ava', cells: [{ key: 'Ava', content: 'Ava' }] },
    ],
    defaultSortKey: 'name',
  },
  TreeTable: {
    head: { cells: [{ key: 'name', content: 'Name' }] },
    items: [{ id: 'ava', cells: [{ content: 'Ava' }] }],
  },
  PromptStarters: { starters: [{ id: 'sample', label: 'Sample' }] },
  AiSources: { sources: [{ title: 'Sample', href: '#sample', type: 'Report' }] },
  // With no sources the trail has nothing to show, by contract.
  AiSourceTrail: { sources: [{ key: 'sample', icon: 'file-lines', label: 'Sample', status: 'Reading' }] },
  // `scene` is required and its values come from the scene map, which the docgen can't list.
  Illustration: { scene: 'no-matches' },
};

function baseProps(props, componentName) {
  const base = { ...(RENDERS_WITH[componentName] ?? {}) };
  // Required props only. Handing an OPTIONAL `children` to `ButtonGroup` — which
  // clones each child and pushes `style` onto it — turned a fabricated `<span>`
  // into a React error that had nothing to do with the documented variant.
  for (const [name, meta] of props) {
    // A RENDERS_WITH value stands: a required array probes as `[]`, which
    // would empty a component that renders nothing without items.
    if (!meta.required || name in base) continue;
    const v = probeValue(name, meta);
    if (v !== undefined) base[name] = v;
  }
  for (const name of ['text', 'label', 'title', 'buttonText']) {
    const meta = props.get(name);
    if (meta && base[name] === undefined && probeValue(name, meta) === 'Sample') base[name] = 'Sample';
  }
  for (const name of VISIBILITY) {
    if (props.get(name)?.type?.startsWith('PropTypes.bool')) base[name] = true;
  }
  return base;
}

/**
 * Mount, and hand back everything the component put in the document.
 *
 * Not just the host: Modal, Tooltip and Popup render through a portal onto
 * `document.body`, so a host-only reading calls every overlay variant empty.
 * React 19 does not rethrow a render error out of `flushSync` — it reports it
 * and commits nothing — so a crash arrives here as empty markup. `onCaughtError`
 * is how the reason gets back to the caller instead of being lost to the console.
 */
function renderMarkup(Component, props, canvasElement) {
  const host = document.createElement('div');
  canvasElement.appendChild(host);
  const outside = new Set(document.body.children);
  const errors = [];
  const root = createRoot(host, {
    onUncaughtError: (error) => errors.push(error),
    onCaughtError: (error) => errors.push(error),
  });
  try {
    flushSync(() => root.render(React.createElement(Component, props)));
    const portaled = [...document.body.children]
      .filter((el) => !outside.has(el) && el !== host && !host.contains(el))
      .map((el) => el.outerHTML)
      .join('');
    return { html: host.innerHTML + portaled, errors };
  } finally {
    flushSync(() => root.unmount());
    host.remove();
  }
}

const load = (jsxPath, name) => {
  const mod = MODULES[jsxPath];
  return mod?.default ?? mod?.[name];
};

/* ---------------------------------------------------------------- stories */

/**
 * The story body is a manifest, not a demo: it says out loud what the run
 * covered, so a reader of the Storybook page sees the size of the contract
 * rather than an empty canvas.
 */
const Manifest = ({ subjects }) => (
  <div style={{ ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>
    <p>
      <strong>{subjects.length}</strong> documented components ·{' '}
      <strong>{subjects.reduce((n, s) => n + [...s.variants.values()].flat().length, 0)}</strong>{' '}
      documented variants ·{' '}
      <strong>{subjects.reduce((n, s) => n + s.documentedProps.length, 0)}</strong> documented props
    </p>
    <ul>
      {subjects.map((s) => (
        <li key={s.name}>
          <code>{s.name}</code>
          {[...s.variants].map(([prop, values]) => ` · ${prop}=${values.join('|')}`)}
        </li>
      ))}
    </ul>
  </div>
);

const subjects = documentedComponents();

export default {
  // A test harness, not a page: `!dev` keeps it out of the sidebar while the
  // Storybook tests still run it.
  title: 'Get started/Documented contract',
  component: Manifest,
  tags: ['!dev', '!autodocs'],
  parameters: {
    // This story mounts other components on purpose, in states their own pages
    // warn about (icon-only Buttons have no accessible name by design). The a11y
    // baseline is #169's, and reporting those here would double-count them.
    a11y: { test: 'off' },
    layout: 'padded',
  },
};

export const DocumentedVariantsRender = {
  args: { subjects },
  play: async ({ canvasElement }) => {
    const failures = [];

    for (const subject of subjects) {
      if (!subject.variants.size) continue;
      const Component = load(subject.jsxPath, subject.name);
      const base = baseProps(subject.propTypes, subject.name);

      for (const [prop, values] of subject.variants) {
        const rendered = new Map();
        for (const value of values) {
          try {
            const { html, errors } = renderMarkup(Component, { ...base, [prop]: value }, canvasElement);
            if (errors.length) {
              failures.push(`${subject.name} ${prop}="${value}" threw: ${errors[0].message}`);
              continue;
            }
            if (!html.trim()) {
              failures.push(`${subject.name} ${prop}="${value}" rendered nothing`);
              continue;
            }
            rendered.set(value, html);
          } catch (error) {
            failures.push(`${subject.name} ${prop}="${value}" threw: ${error.message}`);
          }
        }
        if (rendered.size >= 2 && new Set(rendered.values()).size === 1) {
          failures.push(
            `${subject.name} ${prop} is inert: ${[...rendered.keys()].join(', ')} all render identically, ` +
              'so the page documents variants the component does not implement',
          );
        }
      }
    }

    expect(failures, failures.join('\n')).toEqual([]);
  },
};

export const DocumentedPropsAreAccepted = {
  args: { subjects },
  play: async ({ canvasElement }) => {
    const failures = [];

    for (const subject of subjects) {
      if (!subject.documentedProps.length) continue;
      const Component = load(subject.jsxPath, subject.name);
      const base = baseProps(subject.propTypes, subject.name);

      for (const prop of subject.documentedProps) {
        // A documented prop whose own empty value is a documented "renders
        // nothing" contract (PromptStarters with no starters, same as
        // CountTag with no value) needs the RENDERS_WITH override here too,
        // not just in the base props — otherwise this loop's generic probe
        // re-empties it.
        const value = RENDERS_WITH[subject.name]?.[prop] ?? probeValue(prop, subject.propTypes.get(prop));
        if (value === undefined) continue; // shape cannot be fabricated; not a finding
        try {
          const { html, errors } = renderMarkup(Component, { ...base, [prop]: value }, canvasElement);
          if (errors.length) {
            failures.push(`${subject.name} threw when passed ${prop}: ${errors[0].message}`);
          } else if (!html.trim()) {
            failures.push(`${subject.name} rendered nothing with ${prop} set`);
          }
        } catch (error) {
          failures.push(`${subject.name} threw when passed ${prop}: ${error.message}`);
        }
      }
    }

    expect(failures, failures.join('\n')).toEqual([]);
  },
};

/**
 * The gate on the gate. If the corpus stops producing subjects — a glob that
 * silently matches nothing, a parser that returns no props — both stories above
 * pass on an empty list, which is exactly the "guard that cannot fail" #191
 * fixed twice.
 */
export const TheContractIsNotEmpty = {
  args: { subjects },
  play: async () => {
    expect(subjects.length).toBeGreaterThanOrEqual(10);
    const variants = subjects.reduce((n, s) => n + [...s.variants.values()].flat().length, 0);
    expect(variants).toBeGreaterThanOrEqual(25);
  },
};

/**
 * Every component sets its own family, size, weight and line height from the
 * product tokens (`--type-*` and the label/body/heading roles) instead of
 * inheriting from a hostile container (`font: 700 11px "Nunito Sans"`), while
 * inline `Link` inherits the surrounding size and keeps the product family.
 */
export const ComponentsSetTheirOwnType = {
  args: { subjects },
  play: async ({ canvasElement }) => {
    const readProbe = (fontVar, weightVar) => {
      const probe = document.createElement('span');
      probe.style.font = `var(${fontVar})`;
      if (weightVar) probe.style.fontWeight = `var(${weightVar})`;
      canvasElement.appendChild(probe);
      const cs = getComputedStyle(probe);
      const out = {
        family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        lineHeight: cs.lineHeight,
      };
      probe.remove();
      return out;
    };

    const bodySm = readProbe('--body-sm');
    const bodyDefault = readProbe('--body-default');
    const bodyDefaultMedium = readProbe('--body-default', '--type-weight-medium');
    const headingXs = readProbe('--heading-xs');
    const headingLg = readProbe('--heading-lg');

    const cases = [
      { name: 'Tag', props: { text: 'Planned' }, selector: '.plus-tag', expected: bodySm },
      { name: 'StatusTag', props: { text: 'In progress' }, selector: '.plus-status', expected: bodySm },
      { name: 'StatusTag', props: { text: 'In progress', spacing: 'spacious' }, selector: '.plus-status', expected: bodyDefault },
      { name: 'Lozenge', props: { text: 'In progress', appearance: 'info' }, selector: '.plus-status', expected: bodySm },
      { name: 'CountTag', props: { value: 4 }, selector: '.plus-count', expected: bodySm },
      { name: 'Badge', props: { value: 12, appearance: 'primary' }, selector: '.plus-count', expected: bodySm },
      { name: 'DateTag', props: { date: 'Nov 15' }, selector: '.plus-date-tag', expected: bodySm },
      { name: 'DateTag', props: { date: 'Nov 15', spacing: 'spacious' }, selector: '.plus-date-tag', expected: bodyDefault },
      { name: 'ChangeTag', props: { value: 3 }, selector: '.plus-change-tag', expected: bodySm },
      { name: 'CompetencyTag', props: { text: 'Algebra', subject: 'mastering-content' }, selector: '.plus-tag', expected: bodySm },
      { name: 'CompetencyTag', props: { text: 'Algebra', subject: 'mastering-content', spacing: 'spacious' }, selector: '.plus-tag', expected: bodyDefault },
      { name: 'Suggestion', props: { label: 'Summarize notes' }, selector: '.plus-suggestion', expected: bodySm },
      { name: 'Avatar', props: { name: 'Ada Lovelace' }, selector: '.plus-avatar', expected: headingXs },
      { name: 'Button', props: { children: 'Save' }, selector: '.plus-btn', expected: bodyDefaultMedium },
      { name: 'TextField', props: { label: 'Name', defaultValue: 'Ada' }, selector: '.plus-field__control', rootSelector: '.plus-field-stack', expected: bodyDefault },
      { name: 'TextArea', props: { label: 'Notes', defaultValue: ' Ready' }, selector: '.plus-field__control', rootSelector: '.plus-field-stack', expected: bodyDefault },
      { name: 'SearchField', props: { label: 'Search', defaultValue: 'fractions' }, selector: '.plus-field__control', rootSelector: '.plus-search-field', expected: bodyDefault },
      { name: 'Select', props: { label: 'Grade', options: [{ value: '5', label: 'Grade 5' }], value: '5' }, selector: '.plus-field__control', rootSelector: '.plus-select-wrapper', expected: bodyDefault },
      { name: 'Checkbox', props: { label: 'Notify tutor' }, selector: '.plus-form-checkbox-label', rootSelector: '.plus-form-checkbox-wrapper', expected: bodyDefault },
      { name: 'Radio', props: { label: 'Weekly', value: 'weekly' }, selector: '.plus-form-radio-label', rootSelector: '.plus-form-radio-wrapper', expected: bodyDefault },
      { name: 'Switch', props: { label: 'Reminders' }, selector: '.plus-switch-label', rootSelector: '.plus-switch-wrapper', expected: bodyDefault },
    ];

    const byName = new Map(
      Object.keys(MODULES).map((jsxPath) => {
        const compName = jsxPath.split('/').pop().replace(/\.jsx$/, '');
        return [compName, load(jsxPath, compName)];
      }),
    );
    // CountTag and StatusTag are the PLUS numeric badge and status lozenge.
    byName.set('Badge', byName.get('CountTag'));
    byName.set('Lozenge', byName.get('StatusTag'));

    const hostile = document.createElement('div');
    // docs-literal: hostile-container test fixture for non-product font inheritance
    hostile.style.font = '700 11px "Nunito Sans"';
    canvasElement.appendChild(hostile);

    const failures = [];
    const checkComputed = (label, el, expected) => {
      const cs = getComputedStyle(el);
      const family = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
      if (family !== expected.family) {
        failures.push(`${label}: fontFamily is "${family}", expected "${expected.family}"`);
      }
      if (cs.fontSize !== expected.fontSize) {
        failures.push(`${label}: fontSize is "${cs.fontSize}", expected "${expected.fontSize}"`);
      }
      if (cs.fontWeight !== expected.fontWeight) {
        failures.push(`${label}: fontWeight is "${cs.fontWeight}", expected "${expected.fontWeight}"`);
      }
      if (cs.lineHeight !== expected.lineHeight) {
        failures.push(`${label}: lineHeight is "${cs.lineHeight}", expected "${expected.lineHeight}"`);
      }
    };

    try {
      for (const c of cases) {
        const Component = byName.get(c.name);
        if (!Component) {
          failures.push(`${c.name}: component module not found`);
          continue;
        }
        const slot = document.createElement('div');
        // Mount inside a parent `.plus-*` wrapper too so nested components are proven to reset.
        slot.className = 'plus-hostile-parent';
        // docs-literal: hostile-container test fixture for nested component inheritance
        slot.style.font = '700 11px "Nunito Sans"';
        hostile.appendChild(slot);
        const root = createRoot(slot);
        try {
          flushSync(() => root.render(React.createElement(Component, c.props)));
          const targets = [c.selector, c.rootSelector].filter(Boolean);
          for (const sel of targets) {
            const el = slot.querySelector(sel);
            if (!el) {
              failures.push(`${c.name}: selector "${sel}" did not match`);
              continue;
            }
            checkComputed(`${c.name} (${sel})`, el, c.expected);
          }
        } finally {
          flushSync(() => root.unmount());
          slot.remove();
        }
      }

      // Link is inline: it inherits surrounding size and family inside small text and
      // inside a heading, and inside the hostile Nunito container it still computes to
      // the product family through the shared mechanism without a pinned size.
      const Link = byName.get('Link');
      for (const [contextName, parentFont, expected] of [
        ['small text', 'var(--body-sm)', bodySm],
        ['heading', 'var(--heading-lg)', headingLg],
      ]) {
        const parent = document.createElement('div');
        parent.style.font = parentFont;
        hostile.appendChild(parent);
        const root = createRoot(parent);
        try {
          flushSync(() => root.render(React.createElement(Link, { href: '#report' }, 'View report')));
          const linkEl = parent.querySelector('.plus-link');
          const parentCs = getComputedStyle(parent);
          const parentRead = {
            family: parentCs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
            fontSize: parentCs.fontSize,
            fontWeight: parentCs.fontWeight,
            lineHeight: parentCs.lineHeight,
          };
          checkComputed(`Link in ${contextName} (vs token)`, linkEl, expected);
          checkComputed(`Link in ${contextName} (vs parent)`, linkEl, parentRead);
        } finally {
          flushSync(() => root.unmount());
          parent.remove();
        }
      }

      const hostileLinkSlot = document.createElement('div');
      hostile.appendChild(hostileLinkSlot);
      const hostileLinkRoot = createRoot(hostileLinkSlot);
      try {
        flushSync(() => hostileLinkRoot.render(React.createElement(Link, { href: '#report' }, 'View report')));
        const linkEl = hostileLinkSlot.querySelector('.plus-link');
        const linkCs = getComputedStyle(linkEl);
        const hostileSize = getComputedStyle(hostile).fontSize;
        const family = linkCs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
        if (family !== bodyDefault.family) {
          failures.push(`Link in hostile container: fontFamily is "${family}", expected "${bodyDefault.family}"`);
        }
        if (linkCs.fontSize !== hostileSize) {
          failures.push(`Link in hostile container: fontSize is "${linkCs.fontSize}", expected inherited "${hostileSize}" (not pinned "${bodyDefault.fontSize}")`);
        }
      } finally {
        flushSync(() => hostileLinkRoot.unmount());
        hostileLinkSlot.remove();
      }
    } finally {
      hostile.remove();
    }

    expect(failures, failures.join('\n')).toEqual([]);
  },
};

