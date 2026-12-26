# Building with PLUS

PLUS is the design system of the PLUS tutoring platform. Everything is on `window.PlusDS`
(React). No provider or wrapper is needed: load `components/bundle.js` and `components/bundle.css`.

## Where things are
- `components/<Name>/README.md`: how to use that component. Read it before using one.
- `components/index.d.ts`: every component's props and allowed values. Use only declared props.
- `components/bundle.css` and `tokens.css`: tokens and component classes.

## Rules
- A full screen starts from a container: `Frame` (app shell, give it `sidebar={<Sidebar user="tutor" …/>}`),
  then `Page`, `Section`, `Card`, `Table`; overlays are `Modal`, `Panel`, `Popup`. Then fill slots with components.
- Use PLUS components before writing markup. A component not in `index.d.ts` or the list below does not exist.
- Style your own layout with tokens only, never literal colors or pixel values:
  - color by role: `var(--ds-text)`, `var(--ds-surface)`, `var(--ds-surface-raised)`, `var(--ds-border)`,
    `var(--ds-icon)`, `var(--ds-link)`, `var(--ds-background-…)`
  - space `var(--space-050)`, `var(--space-100)`, `var(--space-200)`, `var(--space-300)`
  - type as a whole shorthand: `font: var(--heading-md)`, `font: var(--body-default)`, `var(--body-sm)`
  - radius `var(--radius-sm)`, `var(--radius-md)`, `var(--radius-lg)`
  - never `--palette-*`
- Icons are Font Awesome Free (shipped): `<i className="fa-solid fa-calendar" aria-hidden="true" />`,
  or `iconBefore` / `iconAfter` props where declared.
- Color mode: `data-color-mode="light" | "dark" | "auto"` on `<html>`.
- Fonts are Google Sans Flex and Google Sans Code, loaded by the stylesheet.
- Charts (`BarChart`, `LineChart`, …) use Highcharts, which PLUS uses under its non-commercial license.

## Parts and helpers (exported, documented with their parent, no card of their own)
- Table: `TableRow`, `TableCell`, `HeadCell`, `ListRow`, `RowAction`, `RowLink`, `TableBulkActions`,
  `TableEmptyBox`, `TableFooter`, `TableFooterRow`, `TableMessageRow`, `TableSummaryRow`
- Panel: `PanelContainer`, `PanelHeader`, `PanelSubheader`, `PanelBody`, `PanelFooter`, `PanelDisclaimer`,
  `PanelActionGroup`, `PanelBackAction`, `PanelCloseAction`, `PanelDownAction`, `PanelUpAction`,
  `PanelMoreAction`, `PanelNewTabAction`, `PanelViewSwitcher`, `PanelOverlay`, `PanelProvider`
- DropdownMenu: `DropdownMenuSection`, `ButtonItem`, `CheckboxItem`, `RadioItem`, `LinkItem`, `CustomItem`, `Menubar`
- Spotlight: `SpotlightProvider`, `SpotlightTarget`, `SpotlightAction`
- Object icons: `GoalIcon`, `LessonIcon`, `NoteIcon`, `ReflectionIcon`, `SessionIcon`, `StudentIcon`
- Motion: `AreaStage`, `DrillStack`, `SlideViews`, `StepStage`, `SwapInPlace`, `PresenceSlot`, `LoadRevealSlot`, `LoadThenReveal`
- Others: `FlagGroup`, `FrameToggle`, `HeadingContextProvider`, `OpenTabsProvider`, `SidebarAccount`,
  `SearchFieldAction`, `InlineEditableTextfield`, `SoundProvider`, `TypingText`

## Example

```jsx
const { Frame, Page, Section, Button, TextField, Sidebar } = window.PlusDS;

<Frame sidebar={<Sidebar user="tutor" activeTabId="home" />}>
  <Page title="Sessions">
    <Section title="Find a session" actions={<Button appearance="primary" text="Book session" />}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-100)' }}>
        <TextField label="Student name" />
      </div>
    </Section>
  </Page>
</Frame>
```
