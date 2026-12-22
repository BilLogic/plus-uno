---
embodiment: ide
summary: The PLUS component to use for each thing a person needs to do and each ui-sdk component, including those PLUS has no version of.
---

# What a person needs to do → the PLUS component

PLUS's version of the component table in the `ui-sdk` skill's
`references/build-interface.md`. Use the PLUS component wherever one is named;
read its page with `npm run ds -- get <Name>`. A row marked **not wrapped** is a
gap: build it by `docs/engineering/ui-sdk.md` § Pick the path. The last column
is the closest match, so a component can be found by its ui-sdk name;
`npm run ds -- get <Name> --section behavior` says what a component runs on.

| The person needs to | PLUS component | Nearest ui-sdk component |
|---|---|---|
| Run an action, or keep a button pressed | `Button`, `IconButton` | `button`, `toggle` |
| Choose an action from a button | `DropdownMenu`, `SplitButton` | `menu` |
| Use an application menu bar | Menubar, on the `DropdownMenu` page | `menubar` |
| Use grouped tools with one tab stop | `RichTextEditor` for text; otherwise **not wrapped** | `toolbar` |
| Turn a setting on or off | `Toggle` | `switch` |
| Choose one or more options, all visible | `Checkbox`, `CheckboxGroup` | `checkbox` |
| Choose one of a few options, all visible | `RadioGroup`, `ChoiceGrid`, `SegmentedControl` | `radio`, `segmented-control` |
| Choose from a list that opens | `Select`, `PopupSelect` | `select`, `combobox`, `listbox` |
| Choose through nested levels | `Cascader`, `TreeSelect` | `popover`, `tree` |
| Filter content | `FilterButton`, `FilterMenu` | `button`, `popover` |
| Type text, a number or a password | `TextField`, `TextArea` | `input`, `textarea`, `number-input`, `password-input` |
| Search with suggestions | `SearchField` | `autocomplete` |
| Edit text where it is read | `InlineEdit` | `field` |
| Label a control and show its errors | Built into every PLUS field; `Fieldset` for a group | `field`, `label` |
| Enter several values as tags | `TagInput` | `token-input`, `combobox` |
| Enter a one-time code | `OneTimeCode` | `otp-input` |
| Enter a date or a time | `DatePicker`, `TimePicker`, `DateTimePicker` | `date-picker`, `date-input`, `time-input` |
| Pick days from a month | `Calendar` | `calendar` |
| Pick a number by dragging | `Range` | `slider` |
| Give a score | `Rating` | `rating` |
| Pick a color | `ColorPicker` | `color-picker` |
| Add files | `FileUpload` | `file-input` |
| Crop a picture | `ImageCropper` | `image-cropper` |
| Search for a command and run it | `CommandMenu` | `command` |
| Write to the AI, with `/` and `@` lists | `PromptInput` | `trigger-menu` |
| Confirm, or finish a short task, before going on | `Modal` | `dialog`, `alert-dialog` |
| Work beside the page | `Panel` | `dialog`, `drawer` |
| See or edit something beside its trigger | `Popup` | `popover`, `hover-card` |
| Read a short hint | `Tooltip` | `tooltip` |
| Notice a passing message | `Flag` | `toast` |
| Be shown a feature once | `Spotlight` | `popover` |
| Move between views | `Tabs` | `tabs` |
| Move around the site | `Sidebar`, `NavigationMenu` | `navigation-menu`, `collapsible` |
| Move through pages of results | `Pagination` | `pagination` |
| Open and close sections | `Accordion`, `Section` | `accordion`, `collapsible` |
| Follow steps | `ProgressTracker` | `stepper` |
| See progress or an amount | `ProgressBar` | `progress`, `meter` |
| Browse things that nest | `Tree`, `TreeTable` | `tree` |
| Sort, select or act on rows | `DynamicTable` | `@ui-sdk/core` |
| Draw only the rows in view of a long list | `Select`, `PopupSelect`, `TagInput` do it past 100 options | `@ui-sdk/core` (`createVirtualizer`) |
| Put a list in order | `SortableList` | `@ui-sdk/core` (`createReorder`) |
| Follow events or timings | `Timeline`, `Waterfall` | `timeline`, `waterfall` |
| Page through items sideways | `Carousel` | `carousel` |
| Tell people apart | `Avatar`, `AvatarGroup` | `avatar` |
| Separate content | `Separator` | `separator` |
| Scroll inside a region | The container that owns the region, or `ScrollBar` | `scroll-area` |
| Resize two areas against each other | `Frame` resizes its docked `Panel`; otherwise **not wrapped** | `resizable` |
| Keep a display preference | **not wrapped** | `preferences` |
| Drag on a canvas, connect, draw or select an area | **not wrapped** | `@ui-sdk/core` (`bindDrag`, `createConnect`, `createLasso`, `createArea`) |

`scripts/ui-sdk-parts.test.mjs` fails when a name here is not a PLUS component,
or when the installed ui-sdk ships a component this table does not place.
