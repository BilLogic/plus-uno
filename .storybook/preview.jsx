import React, { useEffect } from 'react';
// Design system: tokens, .plus-modal, and other globals for stories that import @/ components
import '../design-system/src/styles/main.scss';
import './storybook-overrides.css';
import '../design-system/src/storybook-docs/docs-rhythm.css';
import { TocDocsContainer } from './docs-toc.jsx';
import { mountDocsFab } from '../design-system/src/storybook-docs/chrome/mount-docs-fab.js';
import { keepDocsAtTop } from '../design-system/src/storybook-docs/lib/docs-open-at-top.js';
import { DocsOverlayBoundary } from '../design-system/src/storybook-docs/lib/docs-overlay-boundary.jsx';
import { keepEmbeddedStoryFromScrolling } from '../design-system/src/storybook-docs/lib/embedded-story.js';
import { mountInPageAnchors } from '../design-system/src/storybook-docs/lib/in-page-anchors.js';
import BrowserFrame from '../design-system/src/storybook-docs/chrome/BrowserFrame';
import { browserFor, ownsBrowserWindow } from '../design-system/src/storybook-docs/chrome/browserFor';
import { applyColorModes, COLOR_SCHEME_QUERY } from '../design-system/src/storybook-docs/lib/color-modes.js';

/**
 * Storybook preview configuration for PLUS Design System
 */

import { addons } from 'storybook/preview-api';
import { GLOBALS_UPDATED, SET_GLOBALS, STORY_CHANGED } from 'storybook/internal/core-events';
import { BACKGROUND_OPTIONS, DEFAULT_BACKGROUND } from './backgrounds.js';
import { assertContained } from '../design-system/src/storybook-docs/lib/contained-demos';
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

/** Applies the modes before the story renders, and tracks the OS while on auto. */
const ColorModes = ({ colorMode, contrastMode, children }) => {
  applyColorModes(colorMode, contrastMode);
  useEffect(() => {
    if (colorMode !== 'auto' || !window.matchMedia) return undefined;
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
const fromChannel = (payload) => {
  const globals = payload?.globals ?? payload?.userGlobals;
  if (!globals) return;
  applyColorModes(globals.plusColorMode || 'light', globals.plusContrastMode || 'no-preference');
};
if (addons.hasChannel?.()) {
  const channel = addons.getChannel();
  const previous = globalThis.__PLUS_COLOR_MODE_HANDLER__;
  for (const event of [SET_GLOBALS, GLOBALS_UPDATED]) {
    if (previous) channel.off(event, previous);
    channel.on(event, fromChannel);
  }
  globalThis.__PLUS_COLOR_MODE_HANDLER__ = fromChannel;
}

keepEmbeddedStoryFromScrolling();

/** @type { import('@storybook/react-vite').Preview } */
const preview = {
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

    options: {
      storySort: {
        // AUTO-GENERATED between the IA-SORT markers from storybook.taxonomy.json (the IA
        // single source of truth). Storybook statically parses this parameter, so the value
        // must be a literal — edit the taxonomy, then run: node scripts/sync-storybook-sort.mjs
        /* IA-SORT-START */
        order: [
          "Get started",
          [
            "Design",
            "Develop",
            "With AI",
            "About"
          ],
          "Foundations",
          [
            "Overview",
            "Brand",
            [
              "Content",
              [
                "Voice and tone",
                "Language",
                "Messages"
              ],
              "Logos",
              "Illustrations"
            ],
            "Visual",
            [
              "Color",
              "Typography",
              "Iconography",
              "Elevation",
              [
                "Overview",
                "Layer system",
                "Shadow ramp",
                "Usage",
                "Color",
                "Material",
                "Accessibility"
              ],
              "Radius",
              "Border"
            ],
            "Layout",
            [
              "Dimensions",
              "Spacing",
              "Grid"
            ],
            "Expression",
            [
              "Motion",
              [
                "Principles",
                "Physics",
                "Choreography",
                "Transitions",
                "Library",
                "Playground",
                "Stage never blank",
                "Engine speed"
              ],
              "Sound",
              [
                "Overview",
                "Sounds",
                "When to play",
                "With motion",
                "Settings and accessibility"
              ]
            ],
            "Accessibility",
            "Tokens",
            [
              "Color",
              "Typography",
              "Spacing and size",
              "Elevation and layers",
              "Motion",
              "Library"
            ]
          ],
          "Components",
          [
            "Forms and inputs",
            [
              "Button",
              [
                "Button",
                "Icon button",
                "Link button",
                "Link icon button",
                "Split button",
                "Filter button",
                "Button group",
                "Close button",
                "Footer actions"
              ],
              "Calendar",
              "Checkbox",
              [
                "Checkbox",
                "Checkbox group"
              ],
              "Comment",
              "Date time picker",
              [
                "Date time picker",
                "Date picker",
                "Time picker"
              ],
              "Dropdown menu",
              "Fieldset",
              "File upload",
              [
                "File upload",
                "File item"
              ],
              "Filter menu",
              "Form",
              "Popup select",
              "Radio",
              [
                "Radio",
                "Radio group",
                "Choice grid"
              ],
              "Range",
              "Rating",
              "Rich text editor",
              "Segmented control",
              "Select",
              [
                "Select",
                "Cascader",
                "Tree select"
              ],
              "Setting row",
              "Tag input",
              "Text area",
              "Text field",
              "Toggle"
            ],
            "Images and icons",
            [
              "Avatar",
              "Avatar group",
              "Icon",
              "Illustration",
              "Image",
              "Logo",
              "Object",
              "Tile"
            ],
            "Labels",
            [
              "Change tag",
              "Count tag",
              "Date tag",
              "Status tag",
              "Tag",
              [
                "Tag",
                "Competency tag"
              ],
              "Tag group"
            ],
            "Layout and structure",
            [
              "Accordion",
              "Carousel",
              "Page header",
              "Panel",
              "Scrollbar"
            ],
            "Loading",
            [
              "Progress bar",
              "Progress ring",
              "Skeleton",
              "Spinner"
            ],
            "Messaging",
            [
              "Banner",
              "Dialog",
              "Empty state",
              "Flag",
              "Inline message",
              "Notification item",
              "Section message",
              "Spotlight"
            ],
            "Navigation",
            [
              "Breadcrumbs",
              "Link",
              "Navigation system",
              [
                "Navigation system",
                "Sidebar tab"
              ],
              "Pagination",
              "Tabs"
            ],
            "Overlays and layering",
            [
              "Popup",
              "Tooltip"
            ],
            "Status indicators",
            [
              "Progress indicator",
              "Progress tracker"
            ],
            "Text and data display",
            [
              "Code",
              [
                "Code",
                "Code block"
              ],
              "Heading",
              "Inline edit",
              "Static table",
              "Dynamic table",
              "Tree table",
              "Visually hidden"
            ]
          ],
          "Patterns",
          [
            "Overview",
            "Common actions",
            "Forms",
            "Filtering",
            "Navigation",
            "Search",
            "Indicators",
            "Notifications",
            "States",
            [
              "Empty",
              "Loading",
              "Errors",
              "Overflow",
              "Disabled",
              "Read-only"
            ]
          ],
          "Templates",
          [
            "Overview",
            "Frame",
            "Page",
            "Section",
            [
              "Section"
            ],
            "Card",
            "Table",
            "Form",
            "Modal",
            [
              "Modal"
            ],
            "Panel",
            [
              "Panel"
            ],
            "Popup",
            [
              "Popup"
            ]
          ],
          "AI UI",
          [
            "About AI UI",
            "AI asks a question",
            "AI suggests, you decide",
            "AI and people write together",
            "You ask the AI",
            "AI interaction guidelines",
            "Foundations",
            [
              "Color",
              "Elevation",
              "Motion",
              "Voice and tone"
            ],
            "Components",
            [
              "Button",
              "Icon",
              "Illustration",
              "Generative border",
              "Prompt input",
              "Prompt starters",
              "Suggestion",
              "Skills tag",
              "AI message",
              [
                "AI message",
                "AI sources",
                "AI feedback"
              ],
              "AI chat",
              "AI question block",
              "AI source trail",
              "AI note cleanup",
              "Evidence block",
              "Feedback rating",
              "Provenance indicator"
            ]
          ],
          "Flows",
          [
            "Overview",
            "Application",
            [
              "Interview & Offer",
              [
                "Add tutors",
                "Fix the rows a CSV import skipped"
              ]
            ],
            "Onboarding",
            [
              "Employment & Access",
              [
                "Log in",
                "Accept the tutor agreements",
                "Try again after a failed log-in",
                "Ask for access when I have no invitation",
                "Try again when my agreement did not save",
                "Log back in after a timeout"
              ],
              "Onboarding Modules",
              [
                "Get started as a new tutor",
                "Finish my onboarding modules",
                "Complete lead tutor onboarding (Lead tutor)"
              ],
              "Session Sign Up",
              [
                "Finish onboarding to unlock sign-up"
              ],
              "No blueprint scenario",
              [
                "Try a demo",
                "Log out"
              ]
            ],
            "Pre-session",
            [
              "Session Sign Up",
              [
                "Sign up for a weekly slot",
                "Pick another slot when mine filled"
              ],
              "Standard Scheduling",
              [
                "See when my next session starts",
                "Try again when my sessions did not load",
                "See when the session I lead starts (Lead tutor)",
                "Check my schedule",
                "Sync sessions to my calendar",
                "Check today's sessions and fill-ins (Supervisor)"
              ],
              "Fill-in Request",
              [
                "Act on my latest notice",
                "Pick up a fill-in",
                "Find another fill-in when someone took mine first"
              ],
              "Call-off Request",
              [
                "Call off a session",
                "Call off a session at short notice",
                "Take back a call-off",
                "Ask for a swap",
                "Try again when call-offs did not load (Supervisor)",
                "Decide late call-offs",
                "Name a new lead before deciding a lead's call-off",
                "Decide weekly slot changes"
              ],
              "Session Prep & Resources",
              [
                "See how my students are doing",
                "See how the students in my groups are doing"
              ],
              "Supervisor Program Administration",
              [
                "Settle my To do list (Supervisor)"
              ]
            ],
            "In-session",
            [
              "Before Students Join",
              [
                "Get ready for a session",
                "Join my session on time",
                "Switch to another of today's sessions",
                "Read what works for a student"
              ],
              "Student Just Joined",
              [
                "Mark attendance and engagement",
                "Try again when my students did not load"
              ],
              "Goal Setting",
              [
                "Run a goal check-in",
                "Catch up goals for a student who missed last session"
              ],
              "Roster Changes",
              [
                "Add a student who joined unexpectedly",
                "Fix a student's preferred name",
                "Report a student in the wrong class"
              ],
              "Help Request",
              [
                "Ask the lead tutor for help"
              ],
              "Wrap-Up",
              [
                "Wrap up the session and go to Reflect"
              ],
              "No blueprint scenario",
              [
                "Take notes on a student"
              ]
            ],
            "Post-session",
            [
              "Session Reflection",
              [
                "See which reflections I owe",
                "Work through what I owe",
                "Write a reflection",
                "Save a reflection and finish it later",
                "Upload my session recording",
                "Retry a recording upload that failed",
                "Upload a recording after I submitted",
                "Say I did not record the session",
                "Report a session that did not happen",
                "Edit a reflection I submitted"
              ],
              "Call-off Request",
              [
                "Explain why I missed a session"
              ],
              "Reporting an Issue",
              [
                "Flag a concern about a student"
              ],
              "Roster Changes",
              [
                "Fix a student I could not find on the roster"
              ],
              "Personalized Coaching",
              [
                "Read my feedback",
                "Rate an AI feedback item",
                "Reply to my supervisor's feedback",
                "Look back at an earlier feedback period",
                "Claim and share my Certified Tutor certificate"
              ],
              "Continued learning",
              [
                "Find a lesson to take",
                "Take a lesson",
                "Go on when the AI feedback does not come",
                "Try again when my answer did not save",
                "Review a lesson I finished",
                "Browse session clips",
                "Save a clip for later"
              ],
              "Supervisor Program Administration",
              [
                "Review flagged recordings"
              ]
            ],
            "Program Administration",
            [
              "Supervisor Program Administration",
              [
                "Check whether tutors are keeping up (Supervisor)",
                "Find a tutor and open their record",
                "See a tutor's attendance",
                "Remove a tutor",
                "Remind tutors who owe work",
                "Export the tutor list",
                "Make a tutor a lead tutor",
                "Move a tutor to another supervisor"
              ],
              "Tutor Profile & Maintenance",
              [
                "Edit a tutor's profile"
              ],
              "No blueprint scenario",
              [
                "Read my updates in the Inbox",
                "Move between areas of the app"
              ]
            ]
          ],
          "Screens",
          [
            "Overview",
            "Home",
            [
              "Overview",
              "Today card",
              "Today card (Lead tutor)",
              "Notice message",
              "To do section",
              "To do section (Supervisor)",
              "Students card",
              "Inbox panel",
              "Profile menu",
              "*"
            ],
            "Login",
            [
              "Overview",
              "Before you start",
              "Try a demo",
              "Login card",
              "Login page",
              "*"
            ],
            "Training",
            [
              "Lessons",
              [
                "Overview",
                "Detail",
                "*"
              ],
              "Clips",
              [
                "Overview",
                "Clip library section",
                "*"
              ],
              "Onboarding",
              [
                "Overview",
                "Onboarding steps table",
                "Certificate card",
                "Onboarding module card (Lead tutor)",
                "*"
              ],
              "*"
            ],
            "Toolkit",
            [
              "Sessions",
              [
                "Overview",
                "Detail",
                "Sessions table",
                "Sign-up modal",
                "Call-off modal",
                "Fill-in flag",
                "Calendar sync modal",
                "Student table",
                "Student modal",
                "Checklist row",
                "Goal check-in section",
                "Roster changes section",
                "*"
              ],
              "Reflections",
              [
                "Overview",
                "Detail",
                "No-show",
                "Report what happened",
                "Reflections table",
                "Reflection charts card",
                "Reflection due card",
                "Session info card",
                "Student questions section",
                "Whole session section",
                "Form feedback section",
                "Roster recap section",
                "Recording upload section",
                "Submitted modal",
                "AI question block",
                "AI note cleanup",
                "No-show modal",
                "Report card",
                "*"
              ],
              "Students",
              [
                "Overview",
                "Students table",
                "*"
              ],
              "Feedback",
              [
                "Overview",
                "Feedback item",
                "Feedback streak",
                "*"
              ],
              "Shared parts",
              "*"
            ],
            "Admin",
            [
              "Tutors",
              [
                "Overview",
                "Detail",
                "Attendance strip",
                "*"
              ],
              "Sessions",
              [
                "Overview",
                "Approvals table",
                "*"
              ],
              "Coaching",
              [
                "Overview",
                "Flags table",
                "*"
              ],
              "*"
            ]
          ],
          "Data visualizations",
          [
            "Color",
            "Comparison",
            "Correlation",
            "Distribution",
            "Flow & relationships",
            "Part-to-whole",
            "Temporal"
          ],
          "Tech stack",
          [
            "Overview",
            "Base UI",
            "Font Awesome",
            "Highcharts",
            "Motion"
          ],
          "*"
        ],
        /* IA-SORT-END */
      },
    },

    actions: { argTypesRegex: '^on[A-Z].*' },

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
      config: {
        rules: [
          // axe-core 4.14, which addon-a11y 11 brings, turns this rule on by
          // default. It flags 400+ existing labels whose visible text is not a
          // contiguous part of their accessible name (WCAG 2.5.3). Held off so
          // the upgrade lands as an upgrade; fixing the labels is its own pass.
          { id: 'label-content-name-mismatch', enabled: false },
        ],
      },
      context: {
        // Base UI's own focus-sentinel spans (Menu, Popover): inert,
        // `aria-hidden`, briefly focusable on purpose to steer Tab around a
        // floating layer. Not a component defect to fix — excluded from the
        // scan the way any inert implementation detail would be.
        exclude: ['[data-base-ui-focus-guard]'],
      },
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
    (Story, context) => (
      <BrowserFrame browser={browserFor(context.parameters, context.globals)}>
        <Story />
      </BrowserFrame>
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
      // Docs-only: keep floating overlays inside their own example canvas, and
      // disable pointer interaction on static component examples so scroll stays
      // stable. Canvas / Interactive / Overview stay fully usable.
      if (context.viewMode === 'docs') {
        const staticComponentExample =
          context.name !== 'Interactive' &&
          context.name !== 'Overview' &&
          context.title.startsWith('Components/');
        return (
          <DocsOverlayBoundary
            disablePointerEvents={staticComponentExample}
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
  // Story animations settle before the a11y scan (afterEach runs in reverse order).
  afterEach: [
    assertContained,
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
    },
  ],
};

export default preview;
