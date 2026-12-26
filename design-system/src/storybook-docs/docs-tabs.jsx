/**
 * The component and pattern docs pages' tab strip — Examples · Code · Usage · Harness,
 * rendered INSIDE the page, below the title (ADR-025, ADR-040).
 *
 * WHY THIS IS NOT A STORYBOOK ADDON. It was, until #168's `types.TAB`
 * registrations were retired. Storybook's preview toolbar
 * (`section.sb-bar[data-testid="sb-preview-toolbar"]`) lives in the MANAGER
 * document; `<Title />` renders inside the preview iframe. Two documents, so no
 * CSS and no `previewTabs` config can place that toolbar below the title. The
 * order the design asks for — title, then tabs, then content — is only
 * reachable from in here.
 *
 * Two things came free with the move, both consequences of the toolbar being
 * manager chrome:
 *
 *   - Storybook filters TOOLS by their `match` and never tabs, so every entry in
 *     the sidebar got all four — a Colors foundation page offered a Usage tab
 *     because there was no mechanism to withhold one. A tab now exists only
 *     where its content does.
 *   - The manager is a browser bundle with no repo access, so Code and Usage
 *     could only ever be links out to GitHub. In the preview that constraint is
 *     gone, which is why Code renders a real props table.
 *
 * THE URL. The addon tabs put the active tab in the MANAGER's query string —
 * `?path=/docs/components-buttons-button--docs&tab=plus-usage`, with Examples
 * being the ABSENCE of the param. Measured, not assumed. Those URLs have been
 * shared, so this reads and writes that same param in that same window, and
 * `TABS` keeps the same `plus-*` ids. A `tab` value matching no registered addon
 * is passed through by Storybook and simply deselects its toolbar tabs, so old
 * links keep working after the retirement rather than erroring.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArgTypes, Markdown, useOf } from '@storybook/addon-docs/blocks';

import { Button, CodeBlock, LinkButton, Tabs } from '@/components';
import { AGENT_VIEW_MARKDOWN, GeneratedProps, importPathOf, useAgentEntry, useAgentText } from './generated-props.jsx';
import { holdsSection, onOpenSection, readAddress, tabHolding } from './lib/section-links.js';
import {
  TABS,
  agentViewMarkdown,
  componentIdentity,
  importLineFor,
  importSourceFor,
  reportProblemUrl,
  partOf,
} from './lib/component-tabs-contract.js';

/**
 * The window whose query string holds the tab — the manager's, normally.
 *
 * Both documents are served from one origin, so reaching `window.parent` is
 * allowed. The try/catch is for the case that is not a Storybook at all: opening
 * `iframe.html` directly, or an embed on another origin, where the docs page is
 * still expected to work and simply owns its own URL.
 */
function tabWindow() {
  try {
    if (window.parent && window.parent !== window && typeof window.parent.location.search === 'string') {
      return window.parent;
    }
  } catch {
    // Cross-origin parent: fall through and use our own window.
  }
  return window;
}

/** @returns {string | null} The `tab` query value, or null when absent or unreadable. */
function readTabParam(win) {
  try {
    return readAddress(win.location).tab;
  } catch {
    return null;
  }
}

/**
 * `replaceState`, not `pushState`: switching tabs is not a navigation, and
 * stacking history entries would make Back walk the tabs instead of leaving the
 * page. Failing to write the URL must never break the page, hence the catch.
 *
 * The section stays in the address only when the new tab holds it. Left behind,
 * it would send a reload back to the tab it is on.
 *
 * @param {(section: string) => boolean} holds
 */
function writeTabParam(win, id, holds) {
  try {
    // Edited as TEXT, not through `URLSearchParams`. Storybook writes
    // `?path=/docs/components-buttons-button--docs` with the slashes unencoded;
    // a round-trip through `URL` re-encodes them to `%2F`, and while the page
    // still loads, the link a reader copies stops matching the one Storybook
    // produced. Every parameter that is not `tab` keeps its exact bytes.
    const pairs = win.location.search
      .replace(/^\?/, '')
      .split('&')
      .filter((pair) => pair && !/^tab=/.test(pair));
    if (id) pairs.push(`tab=${id}`);
    const query = pairs.length ? `?${pairs.join('&')}` : '';
    const { section } = readAddress(win.location);
    const hash = section && holds(section) ? `#${win.location.hash.slice(1).split('&')[0]}` : '';
    win.history.replaceState(null, '', `${win.location.pathname}${query}${hash}`);
  } catch {
    // A read-only or cross-origin location: the tab still switches, it just
    // cannot be linked to.
  }
}

/**
 * A tab whose content is authored in MDX. Only `examples` and `usage` are ever
 * authored — Code is derived, so a page never declares it.
 *
 * This component renders nothing itself; `DocsTabs` reads its props off the
 * element and renders the active one. That is what makes tab membership
 * explicit and greppable, which
 * `design-system/tests/component-tabs-contract.test.js` then holds to.
 */
export function DocsTab({ children }) {
  return <>{children}</>;
}

/**
 * The wrapper an authored tab gets from its MDX, applied to the generated ones.
 *
 * Code builds its own markup, and it used to emit a bare
 * `.sb-ds-doc-section` with no `.sb-ds-component-docs` ancestor. The section
 * rules are scoped to that ancestor, so that tab fell outside them: its
 * `<h2>` rendered at 32px with a 16px top margin against 28px and zero for the
 * 289 authored ones. Same class, same tag, two appearances — which is precisely
 * what ADR-025 says must not happen.
 *
 * `not-prose` is deliberately absent: it appears on all 387 MDX pages and is
 * inert, because `@tailwindcss/typography` is not a dependency.
 */
function GeneratedTabBody({ children }) {
  return (
    <div className="sb-ds-component-docs sb-ds-component-docs--page">
      <div className="sb-ds-doc-section">{children}</div>
    </div>
  );
}

/**
 * The Code tab: the import line, then a container page's authored Slots table,
 * then the props table. The rest is generated.
 *
 * The import line names the generated file's component. The component's own `name`
 * will not do: the build shortens it to a letter. A page with no generated file
 * documents no export, so it has no import line.
 *
 * The props table is the one in the component's generated file, so designers and
 * agents read the same names, types and defaults. A page with no generated file,
 * or a part's page whose file is its parent's, shows Storybook's table, from the
 * story meta. The full source is
 * deliberately NOT inlined: it would put every component file into the docs
 * bundle to duplicate something GitHub already renders better, with history.
 */
function CodeTabPanel({ of, entry, hasProps, importName, importFrom, children }) {
  const importLine = importLineFor(importName, importFrom);
  return (
    <div className="sb-ds-component-docs sb-ds-component-docs--page">
      {importLine ? (
        <div className="sb-ds-doc-section">
          <h2>Import</h2>
          <pre className="sb-ds-code-import">
            <code>{importLine}</code>
          </pre>
        </div>
      ) : null}
      {children}
      {hasProps ? (
        <div className="sb-ds-doc-section">
          <h2>Props</h2>
          <GeneratedProps entry={entry} fallback={<ArgTypes of={of} />} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * The Harness tab: the component's generated file, exactly as agents read
 * it. Rendered as markdown by default for reading; "Show raw text" shows the
 * bytes themselves, and Copy puts them on the clipboard unchanged.
 *
 * The markdown renderer is Storybook's own `Markdown` docs block, already in the
 * docs bundle, so no package was added. It renders the file; the one change for
 * reading is a rule heading's `{#rule-id}`, drawn as a quiet id label
 * (`agentViewMarkdown`) and used as that heading's anchor (`agentViewSlug`).
 * The raw view and Copy keep the bytes.
 */
function AgentViewPanel({ entry }) {
  const { text, failed } = useAgentText(entry);
  const [raw, setRaw] = useState(false);
  const [copied, setCopied] = useState(false);

  const copy = useCallback(() => {
    if (text === null || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  }, [text]);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <GeneratedTabBody>
      <p className="sb-ds-agent-view__lead">
        What agents read about {entry.name}: <code>{entry.path}</code>, generated from this page and the source.
      </p>
      <div className="sb-ds-agent-view__actions">
        <Button
          appearance="default"
          spacing="compact"
          iconBefore={raw ? 'eye' : 'code'}
          text={raw ? 'Show rendered' : 'Show raw text'}
          onClick={() => setRaw((value) => !value)}
        />
        <Button
          appearance="subtle"
          spacing="compact"
          iconBefore={copied ? 'check' : 'copy'}
          text={copied ? 'Copied' : 'Copy text'}
          onClick={copy}
        />
        <LinkButton
          appearance="subtle"
          spacing="compact"
          iconBefore="flag"
          href={reportProblemUrl(entry.name, entry.path)}
          target="_blank"
          text="Report a problem"
        />
      </div>
      {failed ? <p>The generated file could not be loaded.</p> : null}
      {text === null || failed ? null : raw ? (
        <CodeBlock text={text} language="markdown" wrap showLineNumbers={false} />
      ) : (
        <div className="sb-ds-agent-view__rendered">
          <Markdown options={AGENT_VIEW_MARKDOWN}>{agentViewMarkdown(text)}</Markdown>
        </div>
      )}
    </GeneratedTabBody>
  );
}

/**
 * The tab strip and the active panel.
 *
 * @param {object} props
 * @param {unknown} [props.of] The story meta, as `<DocsTabs of={ButtonStories}>`.
 *   Supplies the props table.
 * @param {string} [props.examplesTitle] Renames the FIRST tab only, for a page
 *   whose first face is not examples ("All tokens" where Button reads
 *   "Examples"); Code, Usage and Harness mean the same thing on every page
 *   and are not renameable.
 * @param {React.ReactNode} props.children One `<DocsTab tab="examples">` and, when
 *   the page has usage content, one `<DocsTab tab="usage">`. A container page adds
 *   one `<DocsTab tab="code">` for its Slots table, drawn between the import line
 *   and the props table.
 */
export function DocsTabs({ of, examplesTitle, children }) {
  const authored = useMemo(() => {
    const found = {};
    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child) && child.props?.tab) found[child.props.tab] = child;
    });
    return found;
  }, [children]);

  const resolved = useOf(of || 'meta');

  /**
   * The generated file for this page, found through its Storybook meta:
   * Storybook records the stories file as the meta's `parameters.fileName`.
   * No file, no Harness tab.
   */
  const importPath = importPathOf(resolved);
  const agentEntry = useAgentEntry(resolved);
  const part = partOf({ importPath }, agentEntry);

  /**
   * Whether there is a props table to show at all: a component's generated file has
   * one, and a page without that file has the rows its story meta describes.
   *
   * `ArgTypes` renders "This story has no controls" rather than nothing when a
   * meta has none, and a tab whose whole content is that sentence is the empty
   * tab this component exists to avoid. Measured: the Design tokens page — which
   * is a page, not a component — produced exactly that, while Button produced 13
   * rows. Rows excluded from the table (`table.disable`) do not count, because
   * they are not rendered either.
   */
  const argCount = useMemo(() => {
    const argTypes = resolved?.preparedMeta?.argTypes ?? resolved?.argTypes ?? {};
    return Object.values(argTypes).filter((arg) => !arg?.table?.disable).length;
  }, [resolved]);

  const hasProps = argCount > 0 || Boolean(componentIdentity({ importPath }) && agentEntry);

  /**
   * Which tabs exist on THIS page. A tab with nothing to show is not rendered
   * empty, it is absent — 30 of the 48 component pages have no usage content.
   */
  const present = useMemo(
    () =>
      TABS.filter(({ key }) => {
        if (key === 'examples') return true;
        if (key === 'code') return hasProps || Boolean(authored.code);
        if (key === 'agent') return Boolean(agentEntry);
        return Boolean(authored[key]);
      }).map((tab) => (tab.key === 'examples' && examplesTitle ? { ...tab, title: examplesTitle } : tab)),
    [agentEntry, hasProps, authored, examplesTitle],
  );

  const win = useMemo(() => tabWindow(), []);
  const keyForId = useCallback(
    (id) => present.find((tab) => tab.id === id)?.key ?? 'examples',
    [present],
  );
  const [active, setActive] = useState(() => keyForId(readTabParam(win)));

  // The URL can change without us: Back/Forward, or the sidebar moving to
  // another component while a tab is open.
  useEffect(() => {
    const sync = () => setActive(keyForId(readTabParam(win)));
    win.addEventListener('popstate', sync);
    return () => win.removeEventListener('popstate', sync);
  }, [keyForId, win]);

  // A page whose usage content is removed should not keep showing a Usage tab
  // because the URL still names one.
  useEffect(() => {
    if (!present.some((tab) => tab.key === active)) setActive('examples');
  }, [active, present]);

  const select = useCallback(
    (key) => {
      const tab = present.find((entry) => entry.key === key);
      if (!tab) return;
      setActive(key);
      writeTabParam(win, tab.id, (section) => holdsSection(authored[key], section));
    },
    [authored, present, win],
  );

  // Notify the docs TOC enhancer when the active tab changes.
  useEffect(() => {
    try {
      window.dispatchEvent(new CustomEvent('plus-docs-tab-change', { detail: active }));
    } catch {}
  }, [active]);

  // A link to a section in a closed tab opens that tab.
  useEffect(
    () =>
      onOpenSection((id) => {
        // The Harness repeats most of Usage's sections under the same ids, once its file has loaded.
        if (active === 'agent' && !document.querySelector('.sb-ds-agent-view__rendered')) return false;
        const key = tabHolding(authored, id);
        if (!key || !present.some((tab) => tab.key === key)) return false;
        select(key);
        return true;
      }),
    [active, authored, present, select],
  );

  if (present.length <= 1) return <>{authored.examples ?? null}</>;

  const activeTab = present.find((tab) => tab.key === active) ?? present[0];

  return (
    <Tabs
      className="sb-ds-docs-tabs"
      overflow="scroll"
      value={activeTab.key}
      onValueChange={select}
    >
      {present.map((tab) => (
        <Tabs.Tab key={tab.key} value={tab.key}>
          {tab.title}
        </Tabs.Tab>
      ))}

      {/*
        Only the active panel is rendered. Keeping the others behind `display:
        none` would put every tab's worth of headings in one document — breaking
        the outline, colliding ids between tabs, and filling the "On this page"
        TOC with headings the reader cannot see.
      */}
      <Tabs.Panel key={activeTab.key} value={activeTab.key} tabIndex={0} className="sb-ds-docs-tabs__panel">
        {activeTab.key === 'code' ? (
          <CodeTabPanel
            of={of}
            entry={part ? null : agentEntry}
            hasProps={hasProps}
            importName={part ?? agentEntry?.name}
            importFrom={importSourceFor({ importPath }, Boolean(agentEntry))}
          >
            {authored.code?.props.children ?? null}
          </CodeTabPanel>
        ) : activeTab.key === 'agent' ? (
          <AgentViewPanel entry={agentEntry} />
        ) : (
          (authored[activeTab.key] ?? null)
        )}
      </Tabs.Panel>
    </Tabs>
  );
}
