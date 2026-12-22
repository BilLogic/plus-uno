---
embodiment: all
disclosure: reference
summary: The PLUS component to use for each thing a person needs to do, the needs PLUS has no component for, and what to use for a ui-sdk component no PLUS component is built on.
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
| See progress or an amount | `ProgressBar` |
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

<!-- ide-only -->
## What imports can't say

These ui-sdk components have no twin in the generated table, or one that would
mislead: use what this table names. A capitalized name is one export whose need
differs from the rest of its component's.

| ui-sdk component | Use |
|---|---|
| `alert-dialog` | `Modal` with `type="confirm"`, on ui-sdk's `dialog` |
| `avatar` | `Avatar`, written by hand |
| `date-input` | `DatePicker`, `DateTimePicker` |
| `drawer` | `Panel`, on ui-sdk's `dialog`: a drawer leaves the `Frame` for the window's edge, takes the window's full height and slides in, and all it adds is a swipe to close on touch |
| `field`, `label` | The PLUS field itself, which draws its own label and errors; `Fieldset` for a group; around a control PLUS has no field for, such as a list that stays open, **not wrapped** |
| `file-input` | `FileUpload` |
| `listbox` | `Select` or `PopupSelect` for a list that opens; one that stays open is **not wrapped** |
| `MenuContextTrigger` | **not wrapped**: no PLUS menu opens on a right-click |
| `pagination` | `Pagination`, written by hand |
| `preferences`, `resizable`, `toolbar` | **not wrapped**, as the rows above say |
| `scroll-area` | The container that owns the region, or `ScrollBar` |
| `time-input` | `TimePicker`, a searchable list on ui-sdk's `combobox` |
| `toggle` | `Toggle` |
| `ToggleGroup` | `ToggleGroup` |
| `token-input` | `TagInput` |
| `trigger-menu` | `PromptInput` for writing to the AI; in any other text, **not wrapped** |

`scripts/ui-sdk-parts.test.mjs` fails when a name here is not a PLUS component,
or when the installed ui-sdk ships a component neither table places.
<!-- /ide-only -->
