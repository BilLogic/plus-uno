---
embodiment: ide
summary: The documentation IA contract — the shared tree Storybook titles, repo folders and Figma all speak, plus the MDX page shell.
---

<!-- Tier: 2 -->

# Documentation IA contract (2026-07)

One tree, spoken identically by Storybook titles, repo folders, and both Figma
files. Full rationale: `git show 7b0cea5ef:docs/plans/2026-07-12-001-feat-ds-docs-ia-upgrade-plan.md`.

`storybook.taxonomy.json` is the single source of truth for the Storybook
sidebar. `.storybook/main.js` reads the order from it, so restart Storybook after
editing it.

## The tree

- **Top level:** Get started · Foundations · Components · Patterns · AI UI · Data visualizations · Screens · Flows: the parts first, then what is made from them. Containers are the first category under Components, not a root (ADR-056); Screens come before Flows because a Flow is made of Screens. `npm run check:storybook-categories` holds the sort to that order, fails any page under `design-system/src/` titled under a root the sort does not list, and fails a page placed in the wrong one of Components/Containers, Patterns, Flows and Screens: the taxonomy's `rootSources` lists each title prefix's source folders.
- **Get started:** About, the one start page, with a route for each role · Develop · With AI. Develop is a folder: Overview, then Tech stack, which also says for Font Awesome, Highcharts and Motion what each is for, which component wraps it and what not to do, then ui-sdk, the one package with a page of its own. Building on ui-sdk, after ui-sdk, holds one working example. Their source is `design-system/src/storybook-docs/tech-stack/`, and Tech stack is one table of packages and versions read from `package.json`. About is the old Introduction page; the other three are short landing pages that point into the tree (`design-system/src/storybook-docs/landing/`).
- **Foundations,** in this order: **Overview**, then the groups **Brand** (Content · Logos · Illustrations) · **Visual** (Color · Typography · Iconography · Elevation, a page group of its own · Radius · Border) · **Layout** (Dimensions · Spacing · Grid) · **Expression** (Motion · Sound, each a page group of its own), then **Accessibility** as a single page and **Tokens** last, a group of the five collection pages (Color, Typography, Spacing and size, Elevation and layers, Motion) with the Library lookup after them, filed as `Tokens<Name>.mdx` and titled `Foundations/Tokens/<Name>`. The Library is the one list of tokens: a collection page says what its group holds and how it is named, and links to the Library filtered to it (`&collection=<name>`), with no token table of its own. Content is a group of three pages, Voice and tone, Language and Messages, titled `Foundations/Brand/Content/<Name>` and filed as `Content<Name>.mdx`. A page in a group is titled `Foundations/<Group>/<Name>` (`Foundations/Visual/Color`, id `foundations-visual-color--docs`); Overview and Accessibility are `Foundations/<Name>`; Elevation, Motion and Sound pages are `Foundations/Visual/Elevation/<Name>`, `Foundations/Expression/Motion/<Name>` and `Foundations/Expression/Sound/<Name>`. Storybook has no heading row that is not a title segment, so a heading is a group. A moved id keeps a `netlify.toml` redirect, and `scripts/storybook-id-redirects.test.mjs` holds each to a live page. Source lives in `design-system/src/styles/`. Elevation is a folder of pages filed as `Elevation<Page>.mdx`, backed by `Elevation.stories.jsx`. Motion is a folder of pages, each filed as `Motion<Page>.mdx` with its demos in `Motion<Page>.stories.jsx`; it draws with the illustration kit's motion layer, `design-system/src/storybook-docs/illustrations/motion.jsx`. The folder's Library page (`MotionLibrary.mdx`) is generated: it renders every row of the motion registry through `motion-library.jsx`, with its agent file at `design-system/agent-views/motion/library.md`, and holds no hand-written table. Sound is a folder of pages filed as `Sound<Page>.mdx`, its Sounds page backed by `SoundSounds.stories.jsx`. A foundation that also ships a component keeps guidance here and the component's API under Components: Iconography and `Components/Images and icons/Icon`, Illustrations and `Components/Images and icons/Illustration`.
- **Components › Containers,** the first Components category: Overview (the definition, the nesting order, and the Containers and patterns section: the three layers, the tie-break, Frame → Screen → Flow) · Frame · Page (its Heading outline is a section of the page) · Section · Card · Modal (its Blanket is a section of the page) · Panel · Popup, broadest first, titled `Components/Containers/<Name>`. A container is a component whose main job is holding and arranging other components: its main props are areas for other components, not items, rows or a label, so Table is a Text and data display component. Most systems mean a whole-page layout by "template", so this category is not called that. The other Components categories follow Atlassian's order, then Utilities (Scrollbar, Separator, Visually hidden). Sources live in `design-system/src/components/containers/` and `design-system/src/storybook-docs/containers/`. Each container page documents its own level only and links to the level above or below for the rest: how the Sidebar, the Page and the Panel share the window at each width is on Frame, and the Panel's own states, docking and floating are on Panel.
- **Patterns:** Overview, then one flat page each for Common actions, Forms, Filtering, Navigation, Search, Indicators and Notifications, then the States group (`Patterns/States/<Name>`: Empty, Loading, Errors, Overflow, Disabled, Read-only). The flat pages come first in the sidebar, States last. A pattern is code-free guidance whose examples are containers, and it holds a rule that applies across two or more containers. Sources live in `design-system/src/storybook-docs/patterns/`.
- **AI UI:** About AI UI, which opens with a playable demo of each mode · the four mode pages, named by what each does ("AI asks a question", "AI suggests, you decide", "AI and people write together", "You ask the AI"), each opening with its demo · AI interaction guidelines · Foundations (Look, which covers color, elevation and motion, and Voice and tone) · Components (Icon, Generative border, Prompt input, Prompt starters, Suggestion, AI message with AI sources and AI feedback nested, AI chat, AI question block, AI source trail, AI note cleanup, Evidence block, Feedback rating, Provenance indicator), kept as reference and named as the Figma AI dividers name them. Everything AI sits here, as on the Figma AI pages. Guidance for the AI Button is on the Button page and for the skills tag on the Prompt input page. A page with nothing defined yet says so in one line rather than being left out. An AI component is listed in the taxonomy's `aiComponents`, titled `AI UI/Components/<name>`, and lives under `design-system/src/components/ai/`. Its pages live in `design-system/src/storybook-docs/ai/`. A page that governs how components are used, "AI suggests, you decide" (`ai/AiSuggestions/`), lives in a folder of its own there, carries the `manifest` tag and has a generated agent file under `design-system/agent-views/ai/`; the other pages have none.
- **Test harnesses** such as `DocumentedContract.stories.jsx` carry the `!dev` tag: the Storybook tests run them and the sidebar leaves them out. A docs page never carries `!dev`, and one attached to a story file says `tags={['dev']}` on its `<Meta of>`, because it otherwise takes that file's `!dev`: every docs page shows in the sidebar, in `storybook dev` and in the build. The generators and checks behind the docs are listed on Get started › Develop. After a rename or reorder, `node scripts/verify-docs-link-ids.mjs <built storybook>/index.json` lists every `?path=` href and DocsLink id that names no entry.
- **Components groups** are the categories `componentGroups` lists in `storybook.taxonomy.json`, each named for its parts' main job (`categoryJobs`), in the order `storySortOrder` gives. Each has a kebab-case folder under `design-system/src/components/` (`forms-and-inputs`, `text-and-data-display`), plus `ai/` for the components titled under `AI UI/Components/`. The Storybook group is the category in sentence case. A story outside `components/` may also sit in a group: Logo, whose source is in `design-system/src/assets/`, is under Images and icons, and the Navigation system (the Sidebar, source in `design-system/src/components/navigation/Sidebar/`) is under Navigation with Sidebar tab nested in it, as on the Figma page list. Undocumented internal composites live in `_internal/` until they graduate; a story there may sit in any category. `npm run check:storybook-categories` holds folders, titles and the taxonomy to this.
- **Pages follow the Core library's page list.** Inside each group the sidebar shows Figma's pages in Figma's order, named as Figma names them. A Figma page that holds several components becomes a folder of the same name, with one docs page per component in the page's section order: `Button/` (Button, Close button), `Status, count & tag/` (Status, Count, Tag, Tag group), `Loading/` (Spinner, Skeleton). A Figma page with no code has no Storybook page; the gap is recorded where the change is reviewed, not as an empty page. Foundations follow Figma's foundation pages the same way.
- **Data viz** lives in `design-system/src/dataviz/<purpose>/` — comparison, correlation, distribution, flow-and-relationships, part-to-whole, temporal.
- **Flows and Screens** are our own two shelves, built from Core and set out in [Flows and Screens](#flows-and-screens): Flows by blueprint phase, Screens by app area and tab. Phase and area names are Title Case as the product groups them; Flow, Screen and Part names are sentence case. There is no Specs root: Flows replaced the Specs set, and the retired code is on the `archive/legacy-ds` branch (`prototypes/README.md` points there).
- **Naming:** sentence-case display names in titles ("Button group"), using the display name people say ("Text field" for `TextField`); the label family keeps its own names (Status, Count, Tag, Tag group, Suggestion). PascalCase code exports never change with the display name. A flow composes core components; a local organism reached from 2+ areas gets promoted into `components/` instead of being re-implemented.

## Flows and Screens

Two questions sort everything in our product documentation:

- **When in the tutor's journey does it happen?** The blueprint phase. It groups Flows.
- **Where in the app does it live?** The app area. It groups Screens and their Parts.

### The three kinds of page

1. **Flow:** one user story as a sequence of Screens that reaches a goal. Grouped by phase (Application, Onboarding, Pre-session, In-session, Post-session, Program Administration), then by blueprint scenario, titled `Flows/<Phase>/<Scenario>/<Flow>`, sourced in `design-system/src/flows/<phase>/` (`pre-session/`, `program-administration/`).
2. **Screen:** what one page in the app shows across all its states. Home and Login are `Screens/<Area>/<Page>`. Training, Toolkit and Admin add the tab: `Screens/<Area>/<Tab>/<Page>`. Files stay in `design-system/src/screens/<area>/<screen>/`; the title is the shelf. One Screen can serve Flows in several phases: the Lesson screen serves "Take a required lesson" in Onboarding and "Take a lesson" in Post-session. The Screen's component code lives under `design-system/src/flows/<area>/`, where the Screen page imports it.
3. **Part:** a building block of one Screen. It sits after those Screens, titled `Screens/<Area>/<Part>` or `Screens/<Area>/<Tab>/<Part>`. A Part shared by two or more Screens of a tabbed area sits in that area's `Shared parts`, titled `Screens/<Area>/Shared parts/<Part>`. Home and Login have no folders, so their shared Part is a page titled `Screens/<Area>/<Part>`.

`design-system/agent-views/flows/index.md` lists all three: every Flow by phase and scenario, every Screen by area. A name it does not list does not exist. Each entry links its agent view, generated by `npm run generate:flow-views` from `src/flows/` and `src/screens/`: `<Phase>/<Flow>.md` and `Screens/<Area>/<Page>.md`, or `Screens/<Area>/<Tab>/<Page>.md` for a tab. `npm run check:flow-drift` verifies that every Flow record carries a scenario and its page is titled in that scenario's folder, that Flow steps name offered Screen states and owned Parts, that Screen states match their prefix and picker, and that every Part has an owning Screen.

### Finding one

- A goal in words ("call off a session"), or a series of screens: a Flow. A brief-shaped `ds_find` query returns the nearest Flow as its worked example.
- One page, its states or a piece of it: a Screen or Part. The `<area>/` is required when two areas share a name (Sessions).
- Call shapes for `ds_guide`: `docs/connectors/ds-mcp.md`.
- Without the lookup, open `flows/index.md` and then the linked view.

### What each page holds

- **Flow page:** in order, the title and user story; the blueprint scenario and path; the kind (Happy path, Variant or Exception) and the role; "Starts from" (the Screen the first step opens); numbered steps that each link their Parts and show the Screen live in the state the step reaches; "Done when"; "Play the walk" when a walk is recorded; "What changes for others" when the record names it; and "Related Flows" (the other Flows on the same scenario and path). A block with no source in the record is left out, not filled. Every Flow, Screen and Part page shows a Resources card that opens its frame or section in the Figma Flows and screens file: a Flow record carries `figmaNode`, a Screen or Part page passes it as a prop, and `design-system/src/storybook-docs/flow-parts/flowsFigmaLink.js` builds the URL. `npm run check:flow-figma` fails a page with no node; a record not drawn yet goes in `design-system/src/flows/figma-exempt.json` as `{ kind, title, reason }`.
- **Screen page:** its purpose, the live Screen with a grouped state picker (Default, Empty, Loading, Errors, then the moments Flows reach), its Parts, and the Flows that cross it. One page per Screen. State stories share that title, tagged `!dev` and `!autodocs` in the states file's meta, so the sidebar has no Docs, States or state entry.
- **Part page:** one sentence saying what the Part is (the first of its component's description), then The part, Rules, Anatomy, Built from and Properties. Where used appears only on a Shared part. The page is the Part's one sidebar entry: its page story and every state story carry `!dev`, so the states render on the page and the Part never opens as a folder (`check:storybook-categories`).
  1. **The part**: the Part rendered live, one of its own states at a time, the first to start, with a "Flow-local" or "Core component" tag. Two or more states share one picker; a Part that never changes shows no picker. A picked state is written to the address as `&state=<export>`, on Screen pages too, so it can be linked.
  2. **Rules**: short authored rules for the Part.
  3. **Anatomy**: the live Part with numbered markers and a numbered legend. Marker targets and labels are authored beside the Part.
     A marker's box is the part's visible element, cut to the figure and to any scrolling ancestor; an element with no box (`display: contents`) or hidden names nothing, so target the element that draws. A selector may match many elements (a cell in every row): each part takes the first one its gutter has room beside, so cells of one row land on neighboring rows. A part that renders only in some states gets no marker in the default one and says so in its legend. A Part page's play asserts the figure with `anatomyFigureIsSound` (`storybook-docs/lib/anatomy-asserts.js`).
  4. **Built from**: the Core components, containers and patterns the Part uses. Computed from its imports and the Screen's declared patterns.
  5. **Where used**: only on a Shared part. The Screens that render it. Computed.
  6. **Properties**: the props table. Computed from prop types.

A block with nothing to show prints a gap row ("No rules declared") rather than disappearing (except "Play the walk", which shows only when a walk is recorded). No Do/Don't block. No third-party design system named. Computed data is written to `design-system/src/flows/flow-parts.json` by `npm run generate:flow-parts` and guarded by `check:flow-parts` in `check:harness`.

### Sidebar shape

- **Flows:**
  - `Overview`: the one overview of the shelf. How to read a Flow; for each of the six phases in blueprint order, what happens in it, its scenarios with their Flows, and its not-built Flows by name and role (no page); and the three kinds (Happy path, Variant, Exception). No phase has an overview page of its own.
  - The six phases in blueprint order, each holding only scenario folders.
  - One folder per blueprint scenario inside a phase, one level only. A scenario with a single Flow still gets its folder. Flows with no scenario sit last, in "No blueprint scenario". The path within a scenario ("12+ hours ahead") is printed on the Flow page, never made a folder.
  - One page per Flow, in its scenario's folder, named for the goal as a verb phrase in sentence case ("Call off a session"), completing "I want to…". Each Variant and Exception is its own Flow page. A Flow only one role does carries that role in brackets after its name: "Manage a session (Lead tutor)". Tutor is the default and gets none; inside Admin and Research, where every Flow is an admin's or a researcher's, the bracket is dropped. An Exception Flow is named as the way out: "Log back in after a timeout".
- **Screens:**
  - `Overview`: a picture picker of every area, tab, Screen and Part, built from Storybook's index. No area has an Overview of its own.
  - The six areas, in this order: Home, Login, Training, Toolkit, Admin, Research. Research is for researchers and developers, so its screens stay out of Admin. App holds no screen of its own: log out and the Profile menu live in the Sidebar foot and file under Home.
  - Home and Login hold pages. Training, Toolkit, Admin and Research hold tabs, named with the tab label the app shows. Inside a tab, Overview is the tab's main screen, Detail is the item opened from it, and any other Screen keeps its own name. Parts come last, flat, in on-screen order. A name does not repeat its parent. Shared parts sit at the end of a tabbed area.

### Adding a component

1. Check the existence index first (`design-system/agent-views/components/index.md`); a component already there is extended, not added again. Propose a new one rather than assert it.
2. Pick the category by main job, from `categoryJobs` in `storybook.taxonomy.json`. Declare it twice: the story is titled `Components/<Category>/<Name>`, and the name is listed under that category in `componentGroups`. The folder is `design-system/src/components/<category in kebab case>/<Name>/`. An AI part is titled `AI UI/Components/<Name>` and lives under `components/ai/`; a chart sits under Data visualizations.
3. If you think it is a container, it must pass both halves of the container check (ADR-056): it draws its own box, and it takes different kinds of things. Otherwise it goes by its main job, and a group of one kind sits with that kind.
4. One docs page per part. A sub-part (Menubar, Link preview) is a section of its parent's page, not a page of its own.
5. No component shares a name with a chart, a pattern or an AI part. "Waterfall" beside "Waterfall chart" is two names; the same word twice is a clash, unless `sharedNames` in `scripts/exceptions.json` records why.
6. Add its search words to `design-system/agent-views/_aliases.json`, and if it is interactive, its row to `docs/engineering/ui-sdk-parts.md`.
7. Run `npm run regenerate`, never hand-edit a generated file, and pass `npm run check:harness`. `check:storybook-categories` enforces steps 2 and 5 and names each miss.

### Adding a Flow

1. Add the Flow's record to the phase's records file, `design-system/src/flows/<phase>/<phase>Flows.js` (`preSessionFlows.js`). A record has `id`, `docsId`, `name`, `story`, `role`, `kind` (`Happy path`, `Variant` or `Exception`), `scenario` and `path` (the blueprint scenario and the path within it, from the Flow map; `path` is `null` when the scenario has none, and `scenario` is "No blueprint scenario" when the map names none), numbered `steps`, `doneWhen` and `walk`; optionally `changesForOthers`, a sentence on what the Flow changes for other roles, set only when its source says so. A step has `number`, `text`, `screen`, `state` and `parts`. `screen` is the Screen's shelf id, the title path without `Screens/` (`Toolkit/Sessions/Overview`, `Home/Overview`), because two areas can share a page name; `state` is a state the Screen offers; `parts` are Parts that Screen owns. `walk` is the playable story, `null` until one is recorded.
2. Add `<PascalFlow>.stories.jsx` beside it: title `Flows/<Phase>/<Scenario>/<Flow>`, the docs page rendered by `FlowPage`, the Screen's states and links passed in (`CallOffASession.stories.jsx` is the pattern to copy).
3. A Variant or Exception is a second record and a second story, never a section of the Happy path page.
4. Add the Flow to its scenario in `storybook.taxonomy.json` (then restart Storybook), and remove it from `design-system/src/flows/notBuiltFlows.js` if it was listed there.
5. Run `npm run regenerate`, then `npm run check:flow-drift`. `check:storybook-categories` fails a Flow page titled directly in its phase folder, a Screen or Part with a visible child story, `check:flow-drift` a record with no scenario.

### Adding a Screen state

1. Export the state as a story of the states file beside the Screen, in `design-system/src/screens/<area>/<screen>/`. That file's title is the Screen page's title, and its meta tags are `['!dev', '!autodocs']`. Every export is a state, except a story tagged `!dev` or `test`, which is a test and stays out of the picker. A state a Flow step names carries neither tag. A Screen that loads data has at least Default, Empty, Loading and Error; its records come from the area's shared fixtures, so one person or session reads the same on every page.
2. A Screen page that passes `stateKeys` offers only those states; add the new key there.
3. The Screen's `*_STATES_PREFIX` constant (`SESSIONS_STATES_PREFIX`) is the Storybook id of the Screen page (`screens-toolkit-sessions-overview`); the Flow steps read it.
4. Run the same generate and `check:flow-drift` commands as for a Flow.

### Naming standard for Screens and Parts

Tab labels match the app: Sessions, Students, Lessons, Onboarding. Detail is the lesson, the session, the reflection, or the tutor record. Other Screens keep Before you start, No-show, and Report what happened. A name does not repeat its parent: the Home screen is Overview. Parts come last, flat, in on-screen order. Two Sessions tabs are told apart by their area.

A Part reads like a component name: sentence case, `<subject> <kind>`, kind last, and the display name is the export name in sentence case, one to one (`CallOffModal` is "Call-off modal"; renaming one renames the other).

- Subject: a product noun, not a task ("Call-off modal", not "Call off").
- Kind: the design-system piece its outer box is: modal, card, table, panel, section, menu, flag, message or row.
- A Part only one role sees carries the role in brackets, as Flow names do: "Today card (Lead tutor)" (export `TodayLeadCard`).
- A design-system component used as a Part keeps its own name ("AI question block").
- A Part used by one Screen sits in that Screen's tab, after the Screens. A Part two or more Screens of a tabbed area share sits in that area's `Shared parts`; in Home and Login it is a page of the area, still marked `shared` so its page lists where it is used. A Part used across areas is proposed for Core, not moved there.

### Redirects for moved pages

A moved page keeps a redirect, as the tree's Foundations rule above sets out.

## Writing

The text on a docs page is written for a designer who is new to the system and
scanning for two things: which one to use, and what not to do. The references,
in order: Uber Base and Material 3, then IBM Carbon and Atlassian. Use them for
how to write; no page cites, links or names them. Where they differ, the first
pair wins, and the choices below settle the rest.

**Sentences**
- One idea each. Aim for 14 words; split anything over 25.
- Every sentence makes sense on its own. State the condition ("When a row is removed, …"); never lean on "such", "still" or a bold label to carry it.
- Tell the reader what to do with a verb first: "Use one primary button per area."
- Describe the component in the present tense and active voice. The person using the product is "people" or the role ("the tutor"). No "we".
- Give a reason only when the rule is not obvious, in one short clause.
- No "simply", "easy", "just", or words that praise the component.

**Who reads what**
- Usage and Examples are for choosing and designing. Props, code, state shapes and developer behavior go in Code.
- Say what a person sees before what the code calls it. Outside Code, Parts and Tokens, print a number as a number; keep its constant in the MDX expression, out of the text.
- Explain a team term on first use or link it.

**Page**
- Open with one or two sentences: what the thing is and what people do with it.
- Say each fact once per page. One demo per variant or state.
- Choosing between components that overlap takes a table, with a limit that decides it.
- Three or more options compared by "use when" go in a table, not in prose.
- Say when not to use it, and name what to use instead.
- A variant's description says when to use it, a state's says when it happens, and each is one sentence. A demo with nothing to add has no description.
- Accessibility lists keys in a table (Key, Result) when the component takes more than Tab, Enter and Space.
- A heading is a short noun phrase. A rule heading is a command of eight words or fewer.
- A Do or Don't caption is one sentence of about 15 words, and it instructs.

### What each tab holds

The four tabs and their order were agreed on 31 December 2026. Component pages only. Base and Material have no Code tab or snippet, so Code and demos follow Atlassian and Carbon.

- **Above the tabs.** At most two lines where a component is easy to confuse: "Use it when…" and "Use something else when…", with links.
- **Examples.** One demo per variant or state, each with one short sentence on when to use it ("Use X for Y"). Every variant and size is named here, so someone checking properties needs no other tab.
- **Usage.** A do and don't picture pair near the top (a rule that lends its pair keeps a sentence), then when and when not, rules, anatomy, content and accessibility. A rule's text does not repeat its captions. Fold what most readers skip, such as state tables and agent behavior.
- **Code.** The import and one snippet of the common case that can be copied as it is, then props, then keyboard and screen reader behavior, then tokens and other developer detail. No usage advice.
- **Harness.** The same words as the other tabs, generated. A rule written on any tab reaches the agent file; a fact is never only in a picture.

## The structure benchmark: Atlassian

atlassian.design is the structure benchmark for every Figma and Storybook docs
page; wording follows [Writing](#writing). Take Atlassian's structure, guidance
and do and don'ts, then adapt them to
PLUS: the tutoring context, PLUS component names, our tokens. Read the
benchmark silently — the page never cites atlassian.design, links to it, or
names it.

- **Order:** code and Storybook first. The component and its Storybook MDX are
  built to Atlassian best practice on the Core docs-parts template structure
  (Component, Pattern, Foundation, AI, Overview, Index). The Figma page in the
  BS4 library is backfilled from the shipped code afterwards, one family at a
  time through the single-writer Figma queue.
- **One standard:** the same sections, in the same order and voice, on every
  page. The MDX carries the Core docs-parts sections; Figma's section list is
  `figma/page-documentation.md` § The Docs frame, and the backfilled page
  mirrors the MDX one-to-one.

## The MDX page shell

Every docs page uses the same skeleton:

```jsx
<Title />
{/* intro paragraph */}
<ResourcesBlock />
<div className="sb-ds-component-docs sb-ds-component-docs--page not-prose">
  {/* sb-ds-doc-section blocks, each led by an ### heading */}
</div>
```

Markdown pipe-tables do not parse in this MDX setup — use styled `<table>` JSX.
Build them from `DocsTable` (`design-system/src/storybook-docs/ds-docs-layout.jsx`),
except a component's Properties section, which is `<DocsProperties of={XStories} />`:
the table is generated from the story's `argTypes`, so descriptions and defaults
belong there, not in the page;
foundation pages use its `TokenTable` and `RefTable` wrappers and the `DoDont`
pair in `design-system/src/storybook-docs/foundation-blocks.jsx`.

## The four tabs

A component page has four faces below its title — **Examples · Usage · Code ·
Harness** — as tabs inside the page, not sidebar entries. Four entries per
component would fragment the sidebar, which is the one place the tree above is
spoken out loud.

**The component page template.** Every component page has the same four faces, in this order:

- **Examples:** one story per appearance, state and size, each as a `ComponentExample` (an h3 and a one-line description over the live canvas), then the interactive playground.
- **Usage:** the Usage spine below, with parts (anatomy and tokens) and content guidelines after its Usage section.
- **Code:** generated. The import line (from the `@/components` barrel) and the props table, read from the component's generated file, so neither is authored. A container page adds its Slots table between them.
- **Harness:** generated. The component's generated file, byte for byte — what agents read, with a raw-text view, Copy, and a "Report a problem" link that opens a GitHub issue. Author nothing for it: the page and the source are its inputs.

`Button/Button.mdx` is the reference page.

**Pattern pages take the same template.** A pattern in its own folder,
`patterns/<Name>/<Name>.mdx`, has the same four faces, and its Harness shows
the `design-system/agent-views/patterns/<Name>.md` the generator writes. A docs-only pattern page with no
component of its own (Containers, Popups) has no generated file, so it shows
Examples · Usage · Code. The flat reading pages directly under `patterns/` have no Usage spine and stay untabbed.

**One generated file per component is the agent's whole answer.** Agents read
`<Name>/index.md` (`<Name>.md` when filed flat), never the `.mdx`: one file per
question, the same bytes `ds_get` returns. Harness shows that file to the
designer, so a wrong sentence there is fixed on this page or in the source and
regenerated.

The tabs render inside the page from `design-system/src/storybook-docs/docs-tabs.jsx`
(ADR-025, ADR-040), and Harness reads the generated files through one raw
glob there; a page with no usage content, no props or no generated file shows
fewer.

## The Usage spine

The Usage tab holds the text designers and agents share: the page shows it, and
the generated `index.md` renders the same sentences for agents with rule ids
added. Five `##` sections carry it, in this order:

1. **Usage:** what the component is for, led by its glossary term: "Use `Modal` when the next step has to happen before anything else can."
2. **Alternatives:** one route per bullet, or one row of a `When you need` and `Use` table, each naming a component the components index lists: "For a short notice, use `Flag`." A route names the component to reach for instead.
3. **Best practices:** one rule per `###` heading, written as one sentence of glossary term, condition and rule. The heading's slug is the rule id (`### Give the Modal footer a button.` is `give-the-modal-footer-a-button`). The body under it explains the rule, and each picture there has its rule sentence. A number in a rule comes from a code constant imported into the page, or names that constant in backticks.
4. **Accessibility:** keyboard, focus and naming, as the component behaves today.
5. **Related:** one bullet per neighbor, each with its "use when": "`SectionMessage`: use when the message stays in the page."

Parts is anatomy: the labeled picture and its key. On Button, Modal and Table it comes straight after the Usage section, ahead of Alternatives, so Usage there holds only when to use it; its longer task sections come after Parts (agreed 31 December 2026; other component pages follow once these are approved). Those three pages also file their props table and playground under Options, State and Events (`src/lib/propGroups.js`); Examples headings keep their subject (Appearance, Types) for options and use State and Events for the rest.

Parts and Content guidelines sit after Usage. A container page whose Examples tab already has an Anatomy section (Frame, Modal, Page, Popup, Section) carries no separate `## Parts` in Usage; Card, Panel and Table keep one for the parts their Anatomy does not cover. Each section states current
behavior; a known gap lives in a GitHub issue, so the page carries no `TODO`,
`outdated` or `known stale` line.

`npm run check:ds-writing` holds every component page to this shape, and
`scripts/check-ds-writing.mjs` keeps each rule's reason. It warns on every page,
fails on a stale marker, and fails a page in its strict list (`STRICT_PAGES`,
`Modal` first) on every rule.

## Examples

This section owns how every docs example and drawing is made — Storybook pages,
Figma docs and the review checklists point here.

**Example fidelity.** Show the real component by default, for appearance, states, behavior, usage, wording and do/don't pairs, with believable content. Draw an illustration only for what a screen cannot show: one isolated property, a measurement, curve, grid, layer or relationship, followed by a real example where the idea appears in product UI. In a mixed figure keep the subject real and reduce surroundings to grey blocks. Illustrations are blocked-out shapes from the
illustration kit, with no words inside the figure.

**Full or cropped.** The default is whole. Never cut through text, a table
column or a control, and check the frame a reader sees first.

- A component is shown whole, centered in its frame with room around it.
- A screen is shown whole, scaled to the frame, when position or full-screen
  motion is the point: navigation, sidebar, docked panel, page scroll, dialog
  over a page.
- When only layering or position matters, draw the whole screen with its parts
  as grey blocks and keep the one moving part real.
- Crop only to enlarge a detail of a screen. Keep the screen's full width and
  let it run off the frame's own edge, usually the bottom, so it reads as
  continuing. A cut-off box floating inside a frame reads as a mistake.

**One illustration kit.** Every docs diagram and animation, abstract or
specific, is drawn from the shared illustration kit
(`design-system/src/storybook-docs/illustrations/`, the Illustration kit page in
Storybook). A shape the kit lacks is added to the kit the way its Contributing
section says — reuse or extend a primitive first, each part painted by its
real component's role token, one accent, correct in light and dark, with a
gallery entry and its story test green — in its own PR, which the containers and
patterns session, the kit's owner, reviews before merge. A figure on a page is
always a kit composition, so one-off SVGs and hand-drawn figures have no home.

## Do and Don't figures

Every Do and Don't goes through `Do`, `Dont`, `DoDont` or `DoDontPair`, and the card owns the frame: the sunken well with its radius, padding, height and centering, and the caption block under it. No border, ground or shadow goes around the two: one frame, not a box in a box. A page passes a figure and a caption, nothing else.

- The figure is a live PLUS component, or an illustration-kit drawing for what a screen cannot show (Examples, above). No `style`, `<svg>`, `<img>` or hex color on a figure. Several parts sit in `FigureRow` or `FigureStack`; a region, a bold ground or a narrow screen is `FigureBox`, `FigureGround` or `FigureScreen`. A figure whose subject is the styling itself (a Foundations page) is a named `*Figure` component, and only there may it carry an inline `style`; a pattern or component page has no such exemption.
- The caption is one sentence under the figure, saying what to do or not do. Do and Don't show the same component, so only the point differs; where a swap is the lesson, the caption says so.
- A pair sits side by side at docs width and stacks when narrow. `stacked` is for a figure that needs the full width, and its value says why.

`npm run check:dodont-figures` follows a `<XFigure />` helper to its definition in the same file and fails on a figure (or helper) with an inline style (except in a named `*Figure` helper on a Foundations page), an `<svg>`, an `<img>` or a hex color, on a missing or two-sentence caption, and on `stacked` with no reason.

**Printed examples.** A page's `*Examples.jsx` is the code a consumer copies. Its inline `style` may set layout on tokens (flex, grid, gap, alignment, size, margin, padding) and must not set color, type, radius or elevation. Text takes the type utility class (`.body-default`, `.heading-sm`, `.metric-md`), which brings its letter spacing along; subtle text adds `.color-secondary`, and a hairline comes from a border class (`.border-outline-variant`) with the unwanted sides set to `0`. A figure that needs more than layout (a fade, a hand-positioned stage) is staged in the page's `*Cases.jsx` and prints no Show code. `check:dodont-figures` reads every `*Examples.jsx` and fails on a `style` that sets one of those, whether written inline or named in the same file.

## Spacing

A docs page groups its content the way a PLUS page does, on the app's Page and Section token roles (Spacing foundation). The rules live in one file, `design-system/src/storybook-docs/docs-rhythm.css`, and apply to component, foundation and prose pages alike:

| Between | Token | Role |
|---|---|---|
| Page title and its lead | `--stack-sm` | title to description |
| Page header and the tabs or first section | `--page-stack-md` | page title to content |
| Anything and a section (h2) | `--page-stack-lg` | before a new topic |
| Anything and a subsection (h3) | `--page-stack-md` | between sections |
| A heading and its one-line description | `--stack-sm` | title to description |
| A heading and its body; blocks in one group | `--section-stack-md` | heading to body |

A heading is a real heading: a sub-topic is a `FoundationSubsection` or an `###`, never a bold paragraph, so it takes the subsection gap and appears in the page outline. Demos render inside their canvas (`Modal` `inline`, `FlagGroup containerPosition="static"`, or a frame); the Storybook tests fail a docs story whose demo covers the page.

## Which Foundations page owns what

One home per fact: the owning page states it, and every other page links to it. Restating a fact on a second page is how two pages come to disagree.

| Fact | Owner | Others |
|---|---|---|
| The three token tiers, their Figma collections and modes, the fallback rule | Tokens | Spacing, Grid, Color link to Tokens |
| The dimension ladder, its names, heights snapping to 4, core sizes and every size role | Dimensions | Everything else links |
| Pad, stack, inline and the per-container spacing tables | Spacing | Grid links for container sizes |
| Breakpoints, designed from 768 and working down to 320, gutter 16, page pad 24, content caps, the two grids | Grid | Everything else links |
| The focus ring's color, width and offset | Border | Accessibility, Color, Radius link; Radius owns the corner arithmetic (radius + 2) |
| The no-colored-side-stripe rule | Border | None restates it |
| Heading levels and the one `h1` per page | Typography | Accessibility links |
| How disabled looks | Color | Accessibility keeps the behavior rules (not a focus target, a visible reason) |
| Icon sizes 12 · 16 plain; 24 inside Tile and Avatar, half the width in Avatar 96 and 128 | Iconography | Typography, Dimensions link |
| Contrast pairs and chart color | Color | Accessibility links |
| Alt text for the logo | Logos, under Accessibility | None |

A rule that is not a status is shown as a neutral `Callout`, never a Banner; a do and don't pair is `DoDont`. Developer-only text (`check:*` commands, the token plan, SCSS mixins, test files) is kept off these pages, one short "In code" snippet at most, and lives in `docs/engineering/foundation-docs.md`.

## The landing

A covered Foundations, Containers or Patterns page opens with `<DocsLanding page eyebrow title purpose links />` (`design-system/src/storybook-docs/docs-landing/`), in this order: eyebrow, the page's one `h1`, its purpose, one row of quick links, then the hero. A page in a section with a tab strip (Motion, Sound) passes a `section` id in place of `links`, and the strip comes from the one registry, `docs-landing/sections.js`, so order and labels cannot drift. The hero is chosen by `page` from the hero registry (`hero-registry.jsx`), which also holds the sentence that is its accessible name; a hero draws no text. `npm run check:docs-landing` fails a covered page with no landing or no registry hero, and a later page joins by adding itself to `PAGES` in that script. The check also fails a landing page that still renders a body Contents block (the right rail lists the contents), and an overview card whose `hero` names no registry page.

The hero tile has no outline: its `--ds-surface-sunken` fill against the white page is the edge. The overview cards (`<TypeCard hero="<page id>">`) use the same tile through `HeroCard`: the registry drawing cropped to its 300 × 160-unit stage, never a separate thumbnail.

## Related

- `overview.md` — where design knowledge lives
- `docs/connectors/storybook-mcp.md` — reading the docs tree through the MCP endpoint
