/** Component -> old prop -> the name to use now. Data only, so `ds check` can ship it. */
export const RENAMED_PROPS = {
  Accordion: { alwaysOpen: 'multiple' },
  AiNoteCleanup: { onChange: 'onValueChange' },
  Calendar: { viewDate: 'month', onViewDateChange: 'onMonthChange', selected: 'value', rangeStart: 'value', rangeEnd: 'value', minDate: 'min', maxDate: 'max', onPick: 'onValueChange' },
  Carousel: { defaultIndex: 'defaultPage', onSlideChange: 'onPageChange' },
  Cascader: { onChange: 'onValueChange' },
  Checkbox: { onChange: 'onCheckedChange' },
  CheckboxGroup: { onChange: 'onValueChange' },
  ChoiceGrid: { values: 'value', onChange: 'onValueChange' },
  DatePicker: { onChange: 'onValueChange' },
  DateTimePicker: { onChange: 'onValueChange' },
  DynamicTable: { onSetPage: 'onPageChange' },
  Flag: { onDismiss: 'onOpenChange' },
  Modal: { onClose: 'onOpenChange' },
  PopupSelect: { onChange: 'onValueChange' },
  PromptInput: { onChange: 'onValueChange' },
  Radio: { onChange: 'onCheckedChange' },
  RadioGroup: { onChange: 'onValueChange' },
  Range: { onChange: 'onValueChange' },
  Rating: { onChange: 'onValueChange' },
  RichTextEditor: { onChange: 'onValueChange' },
  SegmentedControl: { onChange: 'onValueChange' },
  Select: { onChange: 'onValueChange', defaultSearchTerm: 'defaultQuery', isMulti: 'multiple' },
  Spotlight: { onDismiss: 'onOpenChange' },
  TagInput: { tags: 'value', defaultTags: 'defaultValue', onChange: 'onValueChange' },
  Toggle: { onChange: 'onCheckedChange' },
  TreeSelect: { onChange: 'onValueChange', isMulti: 'multiple' },
  TreeTable: { expandedIds: 'expanded', defaultExpandedIds: 'defaultExpanded' },
};

/** The name a component's renamed prop has now, or null. */
export const newNameOf = (component, prop) =>
  (Object.hasOwn(RENAMED_PROPS, component) && Object.hasOwn(RENAMED_PROPS[component], prop) ? RENAMED_PROPS[component][prop] : null);
