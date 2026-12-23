# What was tested

For [#4241](https://github.com/BilLogic/plus-uno/issues/4241). The failures are in [failures.md](failures.md).

- **23 components**, every folder under `containers`, `navigation` and `messaging`
- **235 probes** with 653 checks, on small pages that nest the real components (`lab/`)
- **751 stories** opened in a built Storybook; 32 of them only as they first draw, because their steps need the test runner
- **4,230 random steps** with a fixed seed. They turned up F04 again and nothing new

The ten attacks: 1 nest it · 2 close it every way · 3 keyboard only · 4 rush it · 5 change it while in use · 6 extremes · 7 two at once · 8 touch at 375 and 200% zoom · 9 as an agent, and an agent with a person · 10 listen to it

## Containers

| Component | Attacks | Result | Skipped, and why |
|---|---|---|---|
| Card | all ten | F02 | — |
| Frame | all ten | F04 | — |
| Modal | all ten | F01, F04 | — |
| Page | 1, 3, 5, 6, 7, 8, 9, 10 | held up | 2, nothing to close; 4, nothing to press |
| Panel | all ten | held up | — |
| Popup | all ten | F01, F05, F13 | — |
| Section | all ten | F12 | — |

## Navigation

| Component | Attacks | Result | Skipped, and why |
|---|---|---|---|
| Breadcrumb | all ten | F01, F14, F15, F17, F19 | — |
| CommandMenu | all ten | held up | — |
| Link | 1, 3, 4, 5, 6, 7, 8, 9, 10 | held up | 2, nothing to close |
| NavigationMenu | all ten | F09 | — |
| Pagination | 1, 3, 4, 5, 6, 7, 8, 9, 10 | F18 | 2, nothing to close |
| Sidebar | all ten | F01, F04 | — |
| Tabs | all ten | F01, F06, F07, F08, F20 | — |

## Messaging

| Component | Attacks | Result | Skipped, and why |
|---|---|---|---|
| Banner | 1, 3, 5, 6, 7, 8, 9, 10 | held up | 2, nothing to close; 4, nothing to press |
| Dialog | all ten | held up | — |
| EmptyState | 1, 3, 5, 6, 7, 8, 9, 10 | held up | 2, nothing to close; 4, no controls of its own |
| Flag | all ten | F15 | — |
| InlineMessage | all ten | F13 | — |
| NotificationItem | 1, 3, 4, 5, 6, 7, 8, 9, 10 | F03, F11, F15 | 2, nothing to close |
| SectionMessage | all ten | F10, F15, F16 | — |
| Spotlight | all ten | held up | — |
| Tooltip | all ten | held up | — |

Frame includes the Panel splitter, and Sidebar includes its account row and tabs. A failure found through one component and caused by another is listed at both.

## Layers inside layers

| Nested | Checked | Result |
|---|---|---|
| Modal › Popup › menu, and Modal › Popup › Tooltip | Escape, outside press, focus back at each step | held up |
| Panel › menu, Panel › Popup › menu | the same | held up |
| Popup › Popup › Popup | the same, and Tab through | F05 |
| Menu row › Modal, Modal in place, a Modal asked for over a Modal | open, close, focus back | held up |
| Floating Sidebar › account menu › Modal | the same | F04 |
| Table cell and Accordion › menu, Popup › menu, InlineMessage, Tooltip; on the page and in a Modal | the same | held up |
| Card › menu, Card › Popup › button | which actions run | F02 |
| Modal › Breadcrumb menu, NavigationMenu panel, Spotlight, InlineMessage | the same | held up |
| Flag over a Modal, CommandMenu from anywhere, Spotlight with a menu | order and focus | held up |
| Any menu, opened by a held Enter | which actions run | F01 |

## Not tested

- **Screen readers themselves.** Attack 10 checks names, roles, states and what is put in live regions. Nobody listened to VoiceOver or NVDA.
- **A real phone.** Touch is Chrome's own touch emulation.
- **Browsers other than Chrome.** Out of scope in the spec.

## Run it again

```bash
node behavior/containers/probes/layers.mjs
```

```bash
node behavior/containers/coverage.mjs
```

The first runs one file of probes; the others sit beside it. The second prints the grid above from the probes' own tags. `sweep-stories.mjs` needs a built Storybook, with its address in `STORYBOOK`.

A probe marked `XX` isn't always a failure. 43 checks don't hold today. Each is either in `failures.md`, listed there as settled, or a wrong expectation in the probe itself, such as a control it couldn't find. Use the scripts in `failures/` to decide what is fixed.
