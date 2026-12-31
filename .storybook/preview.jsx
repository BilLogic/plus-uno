import { generatedArgTypes, writtenActionArgs } from '../design-system/src/storybook-docs/lib/generated-arg-types.js';
import React, { useEffect } from 'react';
// Design system: tokens, .plus-modal, and other globals for stories that import @/ components
import '../design-system/src/styles/main.scss';
import './storybook-overrides.css';
import '../design-system/src/storybook-docs/docs-rhythm.css';
import { TocDocsContainer } from './docs-toc.jsx';
import { mountDocsFab } from '../design-system/src/storybook-docs/chrome/mount-docs-fab.js';
import { keepDocsAtTop } from '../design-system/src/storybook-docs/lib/docs-open-at-top.js';
import { DocsOverlayBoundary } from '../design-system/src/storybook-docs/lib/docs-overlay-boundary.jsx';
import { EMBEDDED_PARAM, keepEmbeddedStoryFromScrolling } from '../design-system/src/storybook-docs/lib/embedded-story.js';
import { mountInPageAnchors } from '../design-system/src/storybook-docs/lib/in-page-anchors.js';
import BrowserFrame from '../design-system/src/storybook-docs/chrome/BrowserFrame';
import { browserFor, ownsBrowserWindow } from '../design-system/src/storybook-docs/chrome/browserFor';
import { pageFor } from '../design-system/src/storybook-docs/chrome/pageFor';
import { FullPageStory, isFullPageStory } from '../design-system/src/storybook-docs/chrome/fullPageStory';
import { applyColorModes, COLOR_SCHEME_QUERY, followHostColorModes, ownGlobalsHandler } from '../design-system/src/storybook-docs/lib/color-modes.js';
import { newPress } from '../design-system/src/storybook-docs/lib/new-press.js';
import { startAgentBridge } from '../design-system/src/lib/agentBridge.js';

// Storybook and prototypes only (ADR-055): `window.agent` reads and sets the story's controls.
startAgentBridge();

/**
 * Storybook preview configuration for PLUS Design System
 */

import { addons } from 'storybook/preview-api';
import { GLOBALS_UPDATED, SET_GLOBALS, STORY_CHANGED } from 'storybook/internal/core-events';
import { BACKGROUND_OPTIONS, DEFAULT_BACKGROUND } from './backgrounds.js';
import { assertContained } from '../design-system/src/storybook-docs/lib/contained-demos';
import { assertIconsWhole } from '../design-system/src/storybook-docs/lib/drawn-glyph.js';
import { settleAnimations } from '../design-system/src/storybook-docs/lib/overlay-motion-plays';

// ---- Docs floating button (AI agent, Marketplace, Uno Blueprint) -----------------------
mountDocsFab();
mountInPageAnchors();

// ---- Console noise filters (Storybook-only) ---------------------------------
// Goal: keep the console clean for design review by hiding known, non-actionable
// warnings coming from Storybook internals / Highcharts.
//
// IMPORTANT: We only filter *specific* message substrings to avoid masking real
// errors during development.
const SUPPRESSED_CONSOLE_SUBSTRINGS = [
  // Storybook internal deprecation (doesn't break anything today)
  'The `active` prop on `Button` is deprecated and will be removed in Storybook 11.',
  // Highcharts accessibility module reminder (we’ll handle accessibility later)
  'Highcharts warning: Consider including the "accessibility.js" module',
];

const shouldSuppressConsoleMessage = (args) => {
  const text = args
    .map((a) => (typeof a === 'string' ? a : ''))
    .join(' ');
  return SUPPRESSED_CONSOLE_SUBSTRINGS.some((s) => text.includes(s));
};

// Patch console once (Vite HMR can re-run modules)
if (!globalThis.__PLUS_STORYBOOK_CONSOLE_PATCHED__) {
  globalThis.__PLUS_STORYBOOK_CONSOLE_PATCHED__ = true;

  const originalWarn = console.warn.bind(console);
  const originalError = console.error.bind(console);

  console.warn = (...args) => {
    if (shouldSuppressConsoleMessage(args)) return;
    originalWarn(...args);
  };

  console.error = (...args) => {
    if (shouldSuppressConsoleMessage(args)) return;
    originalError(...args);
  };
}

// A docs page opens at its top: an open-by-default demo must not scroll the page
// when it takes focus. Docs pages only; stories keep their real focus behavior.
// Re-armed whenever the manager moves the preview to another page.
if (typeof window !== 'undefined' && addons.hasChannel?.()) {
  keepDocsAtTop(window, (rearm) => addons.getChannel().on(STORY_CHANGED, rearm));
}

// ---- Color and contrast modes -----------------------------------------------
// The toolbar's Color mode and Contrast globals become attributes on <html>;
// see design-system/src/storybook-docs/lib/color-modes.js.

// A story embedded in a docs page (a Screen's or Flow step's live frame) is a
// preview of its own: it never hears the toolbar, and its globals stay light.
// It takes the docs page's modes instead of its own globals, and the docs page
// ignores the globals events the frame sends it (see ownGlobalsHandler).
const followsDocsPage =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has(EMBEDDED_PARAM) &&
  followHostColorModes(window) !== null;

/** Applies the modes before the story renders, and tracks the OS while on auto. */
const ColorModes = ({ colorMode, contrastMode, children }) => {
  if (!followsDocsPage) applyColorModes(colorMode, contrastMode);
  useEffect(() => {
    if (followsDocsPage || colorMode !== 'auto' || !window.matchMedia) return undefined;
    const query = window.matchMedia(COLOR_SCHEME_QUERY);
    const onChange = () => applyColorModes(colorMode, contrastMode);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, [colorMode, contrastMode]);
  return children;
};

// The decorator above only runs when a story renders, and a toolbar switch can
// reach the preview while no story render is there to take it: a docs page whose
// canvases have not mounted yet or are mid-render, or an MDX page with no story
// at all. The update then lands in the globals store and never on <html>, and the
// page keeps the old mode until something else re-renders it. So the preview also
// applies the modes straight from the channel's globals events. (Inferred from
// the symptom, a manager URL on dark with the preview on light, and confirmed by
// the fix: 20 of 20 check:docs-chrome runs against one server, where it had been
// failing about one in six.)
//
// Kept on globalThis and re-attached on every module run, so an HMR edit to this
// handler replaces the old one instead of leaving it listening.
if (addons.hasChannel?.()) {
  const channel = addons.getChannel();
  const previous = globalThis.__PLUS_COLOR_MODE_HANDLER__;
  const fromChannel = followsDocsPage ? () => {} : ownGlobalsHandler(channel);
  for (const event of [SET_GLOBALS, GLOBALS_UPDATED]) {
    if (previous) channel.off(event, previous);
    channel.on(event, fromChannel);
  }
  globalThis.__PLUS_COLOR_MODE_HANDLER__ = fromChannel;
}

keepEmbeddedStoryFromScrolling();

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
  argTypesEnhancers: [generatedArgTypes],
  argsEnhancers: [writtenActionArgs],

  parameters: {
    docs: {
      container: TocDocsContainer,
      toc: {
        title: 'On this page',
        /**
         * Storybook's default is `h3` alone. ADR-025 promoted the 49 component
         * docs pages' sections from `###` to `##` for the outline, and that
         * silently emptied their TOC — "On this page" listed only the `<h3>` the
         * ResourcesBlock renders. The other 338 MDX pages still write `###`, so
         * the selector has to span both rather than move.
         */
        headingSelector: 'h2, h3',
        /**
         * Storybook’s TOC uses Tocbot, which scrolls via `window.scrollTo` + `getBoundingClientRect`.
         * That path ignores CSS `scroll-padding-top` (see storybook-overrides.css). Defaults (±40px)
         * are too small for the preview chrome, so “Layout” stops mid-viewport and scrollspy
         * still marks the previous section active. Match our scroll-padding (6rem ≥768px; 5rem below).
         *
         * `collapseDepth: 2` collapses every list nested under an `h2` entry, so `h3` entries show only
         * under the `h2` the reader is in (Tocbot expands the active entry's list as the reader scrolls
         * and storybook-overrides.css hides the collapsed ones). Entries that are `h3` at the top level
         * on `###`-only pages are the root list, which is never collapsed.
         */
        unsafeTocbotOptions: {
          collapseDepth: 2,
          /**
           * Storybook's default is `.docs-story *, .skip-toc`. Live examples written straight into
           * the page (a Card's title, an EmptyState's header) sit in a Do/Don't card or a figure
           * helper rather than a story canvas; their headings are the example's, not the page's.
           * Mirrors `EXAMPLE_SELECTOR` in docs-toc.jsx.
           */
          ignoreSelector:
            '.docs-story *, .sb-ds-dodont-card *, .sb-ds-figure-row *, .sb-ds-figure-stack *, .sb-ds-figure-box *, .skip-toc',
          headingsOffset: 96,
          scrollSmoothOffset: -96,
        },
      },
      source: {
        type: 'code',
      },
      /**
       * Canvases show their code behind a "Show code" button rather than open or
       * absent: the code is one click away for a developer and out of a
       * designer's way. A page overrides it by naming `sourceState` on its own
       * Canvas (`none` where code would only distract).
       */
      canvas: {
        sourceState: 'hidden',
      },
    },

    controls: {
      exclude: ['id', 'className', 'name', 'defaultValue', 'onChange', 'onInput', 'onFocus', 'onBlur'],
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },

    backgrounds: {
      options: BACKGROUND_OPTIONS,
    },

    viewport: {
      // PLUS breakpoints — mirror the Figma foundations (Layout & Grid → Breakpoint set).
      // No mobile: the product targets md and up. Values match --breakpoint-*-min tokens.
      options: {
        md: {
          name: 'MD — medium (tablet, 768px)',
          styles: {
            width: '768px',
            height: '1024px',
          },
        },
        lg: {
          name: 'LG — large (desktop, 1024px)',
          styles: {
            width: '1024px',
            height: '768px',
          },
        },
        xl: {
          name: 'XL — extra large (HD, 1440px)',
          styles: {
            width: '1440px',
            height: '900px',
          },
        },
      },
    },

    a11y: {
      // Fail story tests / CI on accessibility violations (addon-a11y + addon-vitest).
      test: 'error',
    }
  },

  globalTypes: {
    plusBrowser: {
      description: 'Browser window chrome around full-page stories only (Chrome by default); blocks draw bare',
      toolbar: {
        title: 'Browser',
        icon: 'browser',
        items: [
          { value: 'chrome', title: 'Chrome' },
          { value: 'safari', title: 'Safari' },
          { value: 'edge', title: 'Edge' },
          { value: 'none', title: 'No browser' },
        ],
        dynamicTitle: true,
      },
    },
    plusColorMode: {
      description: 'Color mode, set as data-color-mode on <html>; auto follows the OS',
      toolbar: {
        title: 'Color mode',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
          { value: 'auto', title: 'Auto (follow the OS)' },
        ],
        dynamicTitle: true,
      },
    },
    plusContrastMode: {
      description: 'Contrast mode, set as data-contrast-mode on <html>; auto follows the OS',
      toolbar: {
        title: 'Contrast',
        icon: 'contrast',
        items: [
          { value: 'no-preference', title: 'Standard contrast' },
          { value: 'more', title: 'More contrast' },
          { value: 'auto', title: 'Auto (follow the OS)' },
        ],
        dynamicTitle: true,
      },
    },
  },

  decorators: [
    // Browser chrome from the toolbar, around full pages only: a story that sets
    // parameters.fullPage (a Frame-rooted screen) takes the toolbar's choice;
    // every other story, a block like a Section, Card or Table included, renders
    // bare. parameters.browserFrame ('chrome' | 'safari' | 'edge' | 'none') forces one.
    // The bar names the page from the story's title; parameters.browserPage ({ title, path }) overrides it.
    (Story, context) => (
      <BrowserFrame
        browser={browserFor(context.parameters, context.globals)}
        page={pageFor(context.title, context.parameters)}
      >
        <Story />
      </BrowserFrame>
    ),
    // The docs' floating button steps aside while a full page is open on its own.
    (Story, context) => (
      <FullPageStory active={isFullPageStory(context)}>
        <Story />
      </FullPageStory>
    ),
    // Color and contrast modes from the toolbar, on <html> (see applyColorModes).
    (Story, context) => (
      <ColorModes
        colorMode={context.globals.plusColorMode || 'light'}
        contrastMode={context.globals.plusContrastMode || 'no-preference'}
      >
        <Story />
      </ColorModes>
    ),
    (Story, context) => {
      // Docs-only: keep floating overlays inside their own example canvas. A
      // component example takes clicks, but its links and forms go nowhere and
      // it takes no focus on load. One that still cannot be tried safely sets
      // parameters.docs.clickable: false, with the reason beside it.
      if (context.viewMode === 'docs') {
        const component = context.title.startsWith('Components/');
        const componentExample =
          component && context.name !== 'Interactive' && context.name !== 'Overview';
        return (
          <DocsOverlayBoundary
            // Interactive and Overview were always clickable; they get the same guards.
            example={component}
            pageKeepsWheel={context.parameters?.docs?.pageKeepsWheel === true}
            disablePointerEvents={componentExample && context.parameters?.docs?.clickable === false}
            fit={context.parameters?.docs?.fit !== false}
          >
            <Story />
          </DocsOverlayBoundary>
        );
      }

      return <Story />;
    },
  ],

  initialGlobals: {
    backgrounds: {
      value: DEFAULT_BACKGROUND
    },
    plusBrowser: 'chrome',
    plusColorMode: 'light',
    plusContrastMode: 'no-preference',
  },

  tags: ['autodocs'],

  // A demo shown in the docs stays inside its canvas: no modal, Blanket or
  // fixed Flag stack over the docs page (test-only `!dev` stories are exempt).
  // One story's last press is no first half of the next one's.
  beforeEach: () => newPress(),
  // Story animations settle before the a11y scan (afterEach runs in reverse order).
  afterEach: [
    assertContained,
    // Every icon in every story is drawn whole and centered.
    assertIconsWhole,
    // A story that draws its own BrowserWindow is a full page already: the toolbar chrome would make two windows.
    async ({ canvasElement }) => {
      if (!canvasElement) return;
      const chrome = canvasElement.querySelector('.plus-browser-frame');
      if (chrome && ownsBrowserWindow(canvasElement)) {
        throw new Error('A story draws its own BrowserWindow and the toolbar browser chrome: set parameters.fullPage to false on it.');
      }
    },
    async ({ canvasElement, viewMode, globals, parameters }) => {
      if (viewMode !== 'story' || !canvasElement) return;
      if (
        globals?.ghostStories ||
        parameters?.a11y?.disable === true ||
        parameters?.a11y?.test === 'off' ||
        globals?.a11y?.manual === true
      ) return;
      await settleAnimations(canvasElement.ownerDocument?.body ?? canvasElement);
      // A box that scrolls measures itself in its first frame, and only then is a tab stop.
      const view = canvasElement.ownerDocument.defaultView;
      await new Promise((resolve) => { view.requestAnimationFrame(() => view.requestAnimationFrame(resolve)); });
    },
  ],
};

export default preview;
