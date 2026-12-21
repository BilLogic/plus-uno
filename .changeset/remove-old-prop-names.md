---
"plus-ds": major
---

**Breaking:** Remove deprecated `is…` boolean prop aliases, `resolveLegacyProps`, and `warnRenamed` from all PLUS components, templates, hooks (`useTagOpen`, `useOpenState`), `TagContext`, `Pagination.Navigator`, option shapes, and trigger render functions. Remove deprecated open and close prop aliases (`show`, `defaultShow`, `onToggle`) from `Modal`, `Popup`, and `Tooltip`, so `open`, `defaultOpen`, and `onOpenChange` are the only way to say it. Remove `@base-ui/react` completely; every interactive component and docs surface now runs on `@ui-sdk/react` / `@ui-sdk/core` (React `>=19.0.0` remains the peer requirement, unchanged from before).

### Upgrade table

| Old name | New name | Scope |
|---|---|---|
| `isDisabled` | `disabled` | Components, `Pagination.Navigator`, `TagContext`, `TagGroup`, `Tabs.Tab`, `MenuGroup` rows, option objects (`Select`, `PopupSelect`, `Cascader`, `TreeSelect`, `FilterMenu`, `CheckboxGroup`, `RadioGroup`, `SegmentedControl`), `SettingRow` control reads |
| `isReadOnly` | `readOnly` | Components (`Checkbox`, `CheckboxGroup`, `ChoiceGrid`, `DatePicker`, `DateTimePicker`, `FileItem`, `FileUpload`, `Radio`, `RadioGroup`, `RichTextEditor`, `TextArea`, `TextField`, `TimePicker`, `Toggle`), `SettingRow` control reads |
| `isRequired` | `required` | Components (`Checkbox`, `CheckboxGroup`, `Fieldset`, `FileUpload`, `InlineEditableTextfield`, `Radio`, `RadioGroup`, `Rating`, `TextArea`, `TextField`) |
| `isOpen` | `open` | Components (`DateTag`, `DropdownMenu`, `FilterMenu`, `InlineMessage`, `PanelOverlay`, `PopupSelect`, `Spotlight`, `StatusTag`), trigger render args (`DatePicker`, `FilterMenu`, `PopupSelect`) |
| `isChecked` | `checked` | Components (`Checkbox`, `Radio`, `Toggle`) |
| `isInvalid` | `invalid` | Components (`Checkbox`, `CheckboxGroup`, `Radio`, `RadioGroup`, `TextArea`, `TextField`) |
| `isInboxOpen` | `inboxOpen` | `Sidebar`, `SidebarAccount` |
| `show` | `open` | `Modal`, `Popup`, `Tooltip` |
| `defaultShow` | `defaultOpen` | `Popup` |
| `onToggle` | `onOpenChange` | `Popup` |
