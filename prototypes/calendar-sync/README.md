# Calendar sync — hi-fi prototype

Toolkit › Sessions with a **Calendar sync** button in the page header, which
opens the subscribe-only **Calendar sync** Modal: Copy link, Open in Google and
Open in Apple.

- PRD (Card 1986): https://app.notion.com/p/396b7cca498281ec92bbe61fcb3ef594
- Handoff Spec: https://app.notion.com/p/3b4b7cca49828112af4ff16b2bfcf98a
- Figma reference (old DS, layout only): Web App Specs `W0qzhXWxFsMwSJzkdV2yal`, node `10338-211817`

## Run it

```bash
npx vite --config prototypes/calendar-sync/vite.config.js
```

Open http://localhost:3001 (the port the scaffold picked; Vite takes the next free one if it is busy). Engineer-only states:

| URL | State |
|---|---|
| `/` | Default. Copy link and Open in Google copy the feed link and show the Google state; Open in Apple hands `webcal://` to the OS. |
| `/?clipboard=denied` | Copy link with no clipboard permission: the feed link in a read-only field. |
| `/?webcal=fail` | Open in Apple where no handler fires: falls back to Copy link. |

A browser that refuses the clipboard shows the `clipboard=denied` state on its
own. Open in Apple counts as handled when the page loses focus within 1.5 s.

## Brief (confirmed with the designer, 14 Dec 2026)

| | |
|---|---|
| Goal and audience | Reduce engineering ambiguity and validate usability. Engineers first, then three tutors in a quick usability check. |
| Designer's words | "The Sessions page with the Calendar Sync button and the modal on our new design system, clickable end to end: copy the link, see the Google state, open in Apple. Polished enough to put in front of tutors." |
| Fidelity | Visual high · Interaction high · Breadth low–mid · Depth mid · Data/Content mid–high |
| Deliverable | Hi-fi build on the design system |
| Won't include | Other entry points (header button only) · a real feed or token · screens outside PLUS · token regeneration · the PRD's non-goals · invented copy |

The designer's answers reached this session relayed by the session that started it.

## Decisions taken in the plan (defaults the designer confirmed)

1. **Entry label "Calendar sync"**, sentence case (design lead ruling, 15 Dec). The PRD says "Sync All".
2. **Page name "Sessions"**, as the built flow has it. The PRD and Handoff Spec say "Your Sessions" / "My Sessions".
3. **Delay caveat as visible text** under each calendar's name (design lead ruling, 15 Dec), never a tooltip. This meets Handoff Spec acceptance criterion 6.
4. **Modal title "Calendar sync"**, sentence case (design lead ruling, 15 Dec).

## Open questions (copy the PRD left unwritten)

Each shows in the build as an orange `[Copy pending: …]` marker.

1. Clipboard denied: the read-only field's label, and what the tutor does with the link.
2. Open in Apple did not open Apple Calendar: what the message tells an Apple user. The title reuses "Link copied" because the link was copied.
3. The Google-state copy ("Link copied" / "Paste into Google Calendar to finish setup") exists only in old-DS Figma; it is used word for word.
4. Calendar artwork: none. The Modal offers plain Buttons, no logo tiles (design lead ruling, 15 Dec).
5. The feed host and token are open for dev ("Open before build" in the Handoff Spec). The link here is `<this origin>/calendar/feed/demo-tutor-token.ics`.

## Noticed in grounding, outside this build

- uno-blueprint has a `live` Back Stage Touchpoints cell "Reminder emails" (no evidence) under Pre-session › Standard Scheduling › Views schedule & syncs calendar, while the PRD and Handoff Spec (Nov 20) say no per-session reminder email exists. A uno-maintain intake.
- At 1024 wide with the docked Sidebar, Open to you's "School and period" header collapses into a vertical column. It happens on `main` without this change.

## ds-lens (validation pass)

No checker escapes. Eight judgement findings:

- **Folded in (build choices):**
  - The Modal is 6-col, so the three actions and both caveats fit at 1024.
  - The gaps use the template roles `--modal-stack-md`, `--modal-inline-md` and `--card-stack-md`.
  - The clipboard-denied link is selectable plain text (`Code`, wrapping), not a read-only TextField that clipped it.
- **Settled by the design lead (15 Dec):** a Passive Modal (Close only, no footer) with three body actions; the Google state is a SectionMessage that stays in the Modal, with no auto-dismiss; each caveat is visible text; sentence case throughout.

## Files

- `src/App.jsx` — the page and the Modal's open state.
- `src/components/CalendarSyncModal.jsx` — the Modal (6-col, Passive): two choices, one message slot, the Google state that stays.
- `src/components/CalendarChoice.jsx` — local component, used twice: name, visible caveat, action Buttons.
- `src/feed.js` — the placeholder feed link, clipboard and `webcal://` hand-off, forced states.
- `design-system/src/flows/toolkit/sessions/SessionsPage.jsx` — new optional `actions` prop on the page's PageHeader (test in `SessionsPage.test.jsx`).

## Manifest

hi-fi build · Visual high, Interaction high, Breadth low–mid, Depth mid, Data/Content mid–high · Vite + PLUS DS (Frame, Page, PageHeader, Modal, Button, Heading, Link, SectionMessage, Code) · PRD https://app.notion.com/p/396b7cca498281ec92bbe61fcb3ef594 · issue: Card 1986 (no GitHub issue) · `check:ds-usage` clean (0 escapes, 0 warnings) · `validate-prototype.sh` 3 pass, 1 warning (no `package.json`, by design) · Sessions flow tests 142 pass, 3 skipped · `check:flow-views` and `check:ds-index` pass · browser at 1440, 1024 and 768: every state, keyboard focus, tooltips, Esc and focus return, console clean · Storybook MCP unavailable (ECONNREFUSED), so no story test-run · next: `skills/uno-review`.
