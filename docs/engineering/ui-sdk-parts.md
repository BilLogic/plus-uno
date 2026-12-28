---
embodiment: all
disclosure: reference
summary: The PLUS component to use for each thing a person needs to do, the needs PLUS has no component for, what to use for a ui-sdk component no PLUS component is built on, and the behavior PLUS keeps of its own, with the reason.
---

# What a person needs to do → the PLUS component

PLUS's version of the component table in the `ui-sdk` skill's
`references/build-interface.md`. Use the PLUS component wherever one is named;
read its page with `npm run ds -- get <Name>`. A row marked **not wrapped** is a
gap: build it by `docs/engineering/ui-sdk.md` § Pick the path. To start from a
ui-sdk component's name, use the generated table in `docs/engineering/ui-sdk.md`
§ Use ours instead.

| The person needs to | PLUS component |
|---|---|
| Run an action | `Button`, `IconButton` |
| Choose an action from a button | `DropdownMenu`, `SplitButton` |
| Use an application menu bar | Menubar, on the `DropdownMenu` page |
| Use grouped tools with one tab stop | `RichTextEditor` for text; otherwise **not wrapped** (ui-sdk `toolbar`) |
| Turn a setting on or off | `Switch` |
| Keep a button pressed, alone or in a row | `Toggle`, `ToggleGroup` |
| Choose one or more options, all visible | `Checkbox`, `CheckboxGroup` |
| Choose one of a few options, all visible | `RadioGroup`, `ChoiceGrid`, `SegmentedControl` |
| Choose from a list that opens | `Select`, `PopupSelect` |
| Choose through nested levels | `Cascader`, `TreeSelect` |
| Filter content | `FilterButton`, `FilterMenu` |
| Type text, a number or a password | `TextField`, `TextArea` |
| Search with suggestions | `SearchField` |
| Edit text where it is read | `InlineEdit` for one line, `TextArea` with `appearance="subtle"` for more |
| Label a control and show its errors | Built into every PLUS field; `Fieldset` for a group |
| Enter several values as tags | `TagInput` |
| Enter a one-time code | `OneTimeCode` |
| Enter a date or a time | `DatePicker`, `TimePicker`, `DateTimePicker` |
| Pick days from a month | `Calendar` |
| Pick a number by dragging | `Range` |
| Give a score | `Rating` |
| Pick a color | `ColorPicker` |
| Add files | `FileUpload` |
| Crop a picture | `ImageCropper` |
| Search for a command and run it | `CommandMenu` |
| Write to the AI, with `/` and `@` lists | `PromptInput` |
| Confirm before going on | `Modal` with `type="confirm"` |
| Finish a short task before going on | `Modal` |
| Work beside the page | `Panel` |
| See or edit something beside its trigger | `Popup` |
| Read a short hint | `Tooltip` |
| Notice a passing message | `Flag` |
| Be shown a feature once | `Spotlight` |
| Move between views | `Tabs` |
| Move around the site | `Sidebar`, `NavigationMenu` |
| Move through pages of results | `Pagination` |
| Open and close sections | `Accordion`, `Section` |
| Follow steps | `ProgressTracker` |
| See progress or an amount | `ProgressBar`; `ProgressRing` in an icon-sized slot |
| Browse things that nest | `Tree`, `TreeTable` |
| Sort, select or act on rows | `DynamicTable` |
| Draw only the rows in view of a long list | `Select`, `PopupSelect`, `TagInput` do it past 100 options |
| Put a list in order | `SortableList` |
| Follow events or timings | `Timeline`, `Waterfall` |
| Page through items sideways | `Carousel` |
| Tell people apart | `Avatar`, `AvatarGroup` |
| Separate content | `Separator` |
| Scroll inside a region | The container that owns the region, or `ScrollBar` |
| Resize two areas against each other | `Frame` resizes its docked `Panel`; otherwise **not wrapped** (ui-sdk `resizable`) |
| Keep a display preference | **not wrapped** (ui-sdk `preferences`) |
| Drag on a canvas, connect, draw or select an area | **not wrapped** (`@ui-sdk/core`: `bindDrag`, `createConnect`, `createLasso`, `createArea`) |
| Move or resize blocks on a calendar or timeline, or a box anywhere | **not wrapped** (`@ui-sdk/core`: `createSpans`, `createMove`, `createResize`) |

<!-- ide-only -->
## What imports can't say

These ui-sdk components have no twin in the generated table, or one that would
mislead: use what this table names. A capitalized name is one export whose need
differs from the rest of its component's.

| ui-sdk component | Use |
|---|---|
| `alert-dialog` | `Modal` with `type="confirm"`, on ui-sdk's `dialog` |
| `button` | `Button` |
| `date-input` | `DatePicker`, `DateTimePicker` |
| `drawer` | `Panel`, on ui-sdk's `dialog`: a drawer leaves the `Frame` for the window's edge, takes the window's full height and slides in, and all it adds is a swipe to close on touch |
| `field`, `label` | The PLUS field itself, which draws its own label and errors; `Fieldset` for a group; around a control PLUS has no field for, such as a list that stays open, **not wrapped** |
| `file-input` | `FileUpload` |
| `listbox` | `Select` or `PopupSelect` for a list that opens; one that stays open is **not wrapped** |
| `MenuContextTrigger` | **not wrapped**: no PLUS menu opens on a right-click |
| `preferences`, `resizable`, `toolbar` | **not wrapped**, as the rows above say |
| `scroll-area` | The container that owns the region, or `ScrollBar` |
| `slider` | `Range` for one value; a start and an end on one track is **not wrapped** |
| `time-input` | `TimePicker`, a searchable list on ui-sdk's `combobox` |
| `toggle` | `Toggle` |
| `ToggleGroup` | `ToggleGroup` |
| `token-input` | `TagInput` |
| `trigger-menu` | `PromptInput` for writing to the AI; in any other text, **not wrapped** |

`scripts/ui-sdk-parts.test.mjs` fails when a name here is not a PLUS component,
or when the installed ui-sdk ships a component neither table places.

## What PLUS keeps, and why

Behavior PLUS writes itself in components that otherwise run on ui-sdk. When an
update to ui-sdk removes a reason, move that piece. A change that keeps a new
piece adds its row.

| Kept behavior | Where | Why |
|---|---|---|
| Folding when there is no room: tabs into More, tags into `+n`, filters into one button, site links into a menu | `Tabs`, `TagGroup`, `Section`, `NavigationMenu` | ui-sdk folds only the chips inside its combobox |
| Arrow keys through the More tab, and the view menu opening on the checked view | `Tabs` | ui-sdk's arrow keys know only its own tabs, and its menu puts focus on the first row or on the menu |
| Opening below when neither side has room, and staying inside a `container` | `@/lib/overlay` | ui-sdk tries only the opposite side, and measures only against the window |
| One Modal at a time, an agent's question as a step in the open Modal, and everything else waiting for the answer | `Modal`, `@/lib/overlay` | A PLUS rule; ui-sdk stacks a dialog on a dialog |
| One press outside closing one layer, and still reaching what it landed on | `@/lib/overlay`, `Modal`, `Panel`, `Frame` | ui-sdk closes a popup and the dialog under it on one press; its `modal="pointer"` stops at the popup, and keeps the press from the control it landed on |
| Escape from the page beside a floating Panel or a raised Sidebar, and an Inbox opened from the Sidebar closing before it | `@/lib/overlay`, `Frame`, `Panel` | ui-sdk's non-modal dialog takes Escape only while focus is inside it |
| An Escape that closed a Tooltip closing the layer around it too | `@/lib/overlay`, `Tooltip`, `Section`, `Frame` | A PLUS rule, because nobody asked for the tip; ui-sdk stops Escape at the tip |
| A Modal closing a floating Sidebar | `@/lib/overlay`, `Frame` | A PLUS rule; ui-sdk leaves a non-modal dialog open under a modal one |
| A Modal that covers one part of the page | `Modal` | ui-sdk makes the whole document inert, not one part |
| Docking, floating, and the peek on hover | `Frame`, `Sidebar` | ui-sdk has no page shell that decides by the width left |
| Resizing the docked Panel: its keys, its width in pixels, the pull past a limit | `Frame` | ui-sdk's `resizable` shares one space between two panels in percent and stops dead at a limit. The drag is ui-sdk's `bindDrag` |
| Space, Page Up, Page Down, Home, End and the arrows scrolling the Page when nothing has focus | `Frame` | The browser scrolls only what is around the focus, and ui-sdk's shortcuts would list these keys as the app's own |
| Tab leaving a Panel that shares the page | `Panel`, `Frame` | ui-sdk sends Tab at either end back to the opener, which makes a loop |
| Tab from a typed field into its popup, Tab onward inside a Modal, and focus after a press outside | `DatePicker`, `TreeSelect`, `Cascader` | ui-sdk moves Tab only from a trigger button, which would take Space and Enter from typing |
| Right and Left between columns | `Cascader` | ui-sdk has no part for a list that opens beside a list |
| Picks held until the list closes, and the pick limit | `Select` | ui-sdk reports each pick at once, and only its combobox has a limit |
| Home and End in an empty field, Delete to clear, Enter to open | `Select` | People had these keys before the move; ui-sdk's combobox has none of the three, and its select has no Delete |
| Typed text saved as what it means, or kept with the reason it can't be | `Select`, `TimePicker` | `Select` takes `readTyped`. ui-sdk's `allowCustomValue` saves the text itself, so `1430` stays `1430` and `99:99` is saved too, and Enter still takes the highlighted first match, 12:30 for `2:30` |
| Up and Down from the rename field into the choices under it | `TagInput` | ui-sdk's menu holds no text field, and the popover its docs suggest has no arrow keys |
| Tab from the field to the highlighted row's handle and "…", and back | `TagInput` | In ui-sdk's combobox, Tab closes the list and moves on |
| One field for a range, a year checked for four digits, typing while the calendar is open, and Apply | `DatePicker` | ui-sdk uses two fields, reads `10/21/202` as the year 202, moves focus into the days, and has no Apply |
| A save that waits for an answer, and Tab to the confirm and cancel buttons | `InlineEdit` | ui-sdk asks for a yes or no at once, and saves on Tab |
| Editing in a subtle field | `TextField`, `TextArea` | ui-sdk puts an input in place of text and saves when focus leaves; here the input is always there, a save can fail with the typed text kept, and a TextArea stays open |
| Escape to clear and to fold, the clear button, and a spinner only while a request runs | `SearchField` | ui-sdk's Escape does neither, its clear button works only inside its autocomplete, and its loading state starts with the first key |
| Formatting text | `RichTextEditor` | ui-sdk has the toolbar and no text editor |
| Enter to send, and Backspace to remove the skill | `PromptInput` | ui-sdk's `trigger-menu` handles only its lists |
| Saying nothing when files a field already refused are dropped | `FileUpload`, `PromptInput` | ui-sdk announces every refused file, and the field looked disabled while they were over it |
| Saying that a typed color was not one | `ColorPicker` | ui-sdk puts the old color back without a word |
| A status line of their own | `AiChat`, `AiNoteCleanup`, `AiQuestionBlock` | ui-sdk's announcer holds one message, so an upload, a second note or a second question would replace the first |
| Focus into the follow-up question, and back to the rating on Send | `FeedbackRating` | ui-sdk's `collapsible` has one trigger and leaves focus on it; here two ratings open the question |
| Focus from the note to the changes and back | `AiNoteCleanup` | ui-sdk's focus recovery answers for a part that goes away, not for one view that replaces another |
| Scrolling a focused control out from under pinned cells | `Table` | The browser stops it under them, and what ui-sdk scrolls into view (a tab, a menu row, a tree row) takes no account of pinned cells |
| Row keys that open and close a branch | `TreeTable` | ui-sdk has no tree table; its roving focus moves between the rows |
| A tip that opens over a checkbox or radio's label | `@/components/forms-and-inputs/optionTooltip` | ui-sdk opens a tip from its trigger and describes only that trigger, so a label as the trigger takes the description from the control. Its delay is for the trigger, so the label has a timer |
| A tip, and a tab stop, only while text is clipped | `@/lib/ClippedTooltip`, `@/lib/useIsTruncated` | ui-sdk's recipe cancels the tip as it opens, which leaves a button and a tab stop on text that fits |
| A radio on its own | `Radio` | ui-sdk's radio takes its value from a group, so PLUS gives it a group of one |
| Busy while saving, instead of read-only | `Switch` | ui-sdk's switch has no loading state, and read-only would be announced |
| Neighbors hidden from a screen reader | `Carousel` | ui-sdk keeps a slide that shows by half readable, with no way to turn it off |
| An action that leaves the flag open | `Flag` | ui-sdk closes it by default, and closing commits what Undo takes back |
| Escape closing an open part of the page | `Section`, `NavigationMenu` | ui-sdk's `collapsible` has no Escape |
| Delete to close an open tab | `Sidebar` | The rows are links in ui-sdk's `collapsible`, which has no part to remove |
| A name for the whole set | `Accordion` | ui-sdk's accordion has no label slot, so PLUS's takes a `label` and becomes a named group |
| Scrolling to a spot with focus on it, and going back to the row and the scroll position a page was opened from | `@/lib/navigationMotion` | ui-sdk has no page navigation, and its focus recovery answers for a part that goes away |
| Showing the first missing field after a blocked submit: clear of pinned bars, its message read once, its tip kept shut | `@/lib/blockedSubmit`, `@/lib/groupError`, `Tooltip` | ui-sdk only focuses the first invalid control: it takes no account of pinned bars, opens the control's tip, and has no error for a group, so a group's message would describe the group and not the control with focus |
| Springs, the clean fade and their reduced forms | `@/lib/overlayMotion`, `@/lib/swapMotion`, `@/lib/heightMotion`, `@/lib/listMotion` | ui-sdk waits for an exit to end and draws no motion |
| A press beside a field that leaves focus in it | `@/lib/pressKeepsFocus` | ui-sdk does this for its own parts and doesn't export it |
| Focus on the next row, after a row goes | `@/lib/useFocusRecovery` | ui-sdk's `createFocusRecovery` says when focus was lost and asks where it goes |
<!-- /ide-only -->
