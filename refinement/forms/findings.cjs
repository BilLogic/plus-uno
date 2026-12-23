const F = 'components-forms-and-inputs-';
const click = (sel, wait = 700) => async (page) => { await page.locator(sel).first().click(); await page.mouse.move(0, 0); await page.waitForTimeout(wait); };
const blur = async (page) => { await page.evaluate(() => document.activeElement?.blur()); await page.mouse.move(0, 0); };
const openWithKeys = async (page) => { await page.locator('#storybook-root button').first().focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(700); };
const one = (css, name = 'Proposed') => [{ name, css }];

const gap = (name, step) => ({ name, css: `.plus-checkbox-group-inline .plus-checkbox-group-options,.plus-radio-group-inline .plus-radio-group-options{column-gap:var(--inline-${step})}.plus-radio-group-scale{gap:var(--inline-${step})}.plus-filter-menu__categories{column-gap:var(--inline-${step})}` });

module.exports = [
    {
        n: '01', name: 'selected-check-too-close-to-the-edge',
        title: 'The check on a selected answer sits too close to the edge',
        caption: 'Today the check is 5 from the right edge while the words are 13 from the left. Proposed: both 13.',
        scenes: [
            { title: 'Checkbox', id: `${F}checkbox-checkbox--soft`, at: '.plus-choice-soft', real: [-12, -12, 424, 148], zoom: [290, -4, 118, 50] },
            { title: 'Radio', id: `${F}radio-radio-group--soft`, base: '#storybook-root{width:400px}', at: '.plus-choice-soft', real: [-12, -12, 424, 215] },
        ],
        proposed: one('#storybook-root .plus-choice-soft .plus-choice-soft-check{padding-inline-start:0}'),
    },
    {
        n: '02', name: 'menu-checkbox-differs-from-form-checkbox',
        title: 'A checkbox in a menu is not the checkbox in a form',
        caption: 'Today a menu draws its own: a thinner box, a thinner check, a bigger radio dot. Proposed: the same box, check and dot as the form ones shown at the top of each picture.',
        scenes: [
            { title: 'In a form, for reference', id: `${F}checkbox-checkbox--states`, real: [-8, -6, 300, 100], zoom: [-4, -2, 104, 64] },
            { title: 'In a menu: Select', id: `${F}select-select--multi`, setup: click('.plus-select-multi .plus-field'), at: '.plus-listbox--floating', real: [-8, -6, 300, 180], zoom: [6, 4, 104, 100] },
            { title: 'In a menu: Popup select', id: `${F}popup-select--interactive`, setup: click('#storybook-root button'), at: '.plus-popup-select', real: [-8, -6, 300, 118], zoom: [6, 4, 104, 64] },
        ],
        proposed: one(`.plus-option-row-check.plus-option-row-check,.plus-select-all-mark{border-width:var(--border-width-selected)}
.plus-option-row-check--checkbox.is-checked{position:relative}.plus-option-row-check--checkbox.is-checked i{visibility:hidden}
.plus-option-row-check--checkbox.is-checked::after{content:'';position:absolute;inset:0;background:var(--ds-icon-inverse);clip-path:polygon(26% 43%,14% 57%,49% 85%,90% 26%,75% 16%,46% 59%)}
.plus-option-row-check--radio.is-checked::before{width:50%!important;height:50%!important}`),
    },
    {
        n: '03', name: 'field-labels-in-two-sizes',
        title: 'Field labels come in two sizes in one form',
        caption: 'Today most fields have a 12 label, but File upload, Date time picker, Rating and Rich text editor have 14, and "Date" and "Time" are heavier than the label over them. Proposed: every field label is 12. The question over a group of choices stays 14.',
        scenes: [
            { title: 'A form', id: `${F}label-association--explicit-ids`, viewport: { width: 640, height: 1500 }, base: '#storybook-root{width:400px}', setup: blur, real: [-8, 200, 416, 610], zoom: [-4, 203, 104, 116] },
            { title: 'Rich text editor', id: `${F}rich-text-editor--filled`, base: '#storybook-root{width:400px}', real: [-8, -6, 416, 112] },
        ],
        proposed: [{
            name: 'Proposed', css: `
.plus-file-upload-label,.plus-datetime-label,.plus-datetime-section-label,.plus-rating-label,.plus-rating-comments-label,.plus-rich-text-editor-label,.plus-form-range-label{font:var(--body-sm);letter-spacing:var(--body-sm-tracking)}
.plus-datetime-section{gap:var(--stack-sm)}.plus-datetime-section-label{margin-bottom:0}`,
        }],
    },
    {
        n: '04', name: 'side-by-side-choices-run-together',
        title: 'Choices side by side run together',
        caption: 'Today a label is 8 from its own box and only 10 to 12 from the next one, so it is hard to tell which box a word belongs to. Proposed: 16, twice the inner gap. The alternative is 24.',
        scenes: [
            { title: 'Checkbox group', id: `${F}checkbox-checkbox-group--option-tooltip`, setup: blur, real: [-8, -4, 462, 66], zoom: [90, 24, 110, 34] },
            { title: 'Radio group', id: `${F}radio-radio-group--linear-scale`, setup: blur, real: [-8, -4, 462, 66] },
            { title: 'Filter menu', id: `${F}filter-menu--interactive`, viewport: { width: 760, height: 480 }, setup: click('#storybook-root button'), at: '.plus-filter-menu', real: [-12, -8, 462, 232] },
        ],
        proposed: [gap('Proposed: 16 (my pick)', 'xl'), gap('Alternative: 24', '2xl')],
    },
    {
        n: '05', name: 'blank-row-under-tags',
        title: 'A Select with tags can end in a blank row',
        caption: 'Today the hidden typing box wraps to a row of its own when the last row of tags is nearly full, so the field looks half empty. Proposed: at rest it takes no room. It comes back when you type, as in Tag input.',
        scenes: [{ id: `${F}select-select--multi`, base: '#storybook-root{width:343px}', setup: blur, at: '.plus-select-multi .plus-field', real: [-8, -20, 359, 94], zoom: [-4, -4, 116, 78] }],
        proposed: one('.plus-select-multi .plus-field:not(:focus-within) .plus-tag-group~.plus-select-input,.plus-select-multi .plus-field:not(:focus-within) .plus-field__content:has(.plus-tag) .plus-select-input{position:absolute;width:0;min-width:0}'),
    },
    {
        n: '06', name: 'text-area-cuts-letters-inside-the-box',
        title: 'A long note is cut before it reaches the edge of its box',
        caption: 'Today letters are sliced 11 inside the border, with an empty band above and below. Proposed: the words scroll all the way to the border, and the first and last lines keep the same 12 of space at rest.',
        scenes: [{ id: `${F}text-area--overflow`, setup: async (page) => { await page.locator('textarea').evaluate((t) => { t.scrollTop = 0; }); await page.locator('textarea').hover(); await page.mouse.wheel(0, 30); await page.waitForTimeout(400); await page.mouse.move(0, 0); }, real: [-8, -4, 300, 262], zoom: [-4, 14, 110, 60] }],
        proposed: one('.plus-field--multiline{padding-block:0}.plus-field--multiline .plus-text-area__control{box-sizing:content-box;padding-block:calc(var(--pad-x-md) - var(--border-width-default))}'),
    },
    {
        n: '07', name: 'radio-dot-is-not-round',
        title: 'The dot in a selected radio is not round',
        caption: 'Today the dot is 42% of the circle, which lands between pixels, so it draws as an oval, or as a dash in a small Choice grid. Proposed: 6 in a 16 radio and 4 in the smaller ones, which land on whole pixels.',
        scenes: [
            { title: 'Radio group', id: `${F}radio-radio-group--linear-scale`, setup: blur, real: [-8, -4, 400, 66], zoom: [186, 22, 100, 36] },
            { title: 'Choice grid, sizes 12 and 14', id: `${F}radio-choice-grid--size`, base: '#storybook-root{width:380px}', real: [-8, 0, 400, 240], zoom: [176, 60, 100, 36] },
        ],
        proposed: one('.plus-form-radio-indicator{width:round(up,50%,2px);height:round(up,50%,2px)}'),
    },
    {
        n: '08', name: 'errors-look-three-ways',
        title: 'An error message looks three different ways',
        caption: 'Today a field shows a circle, File upload a triangle (the sign for a warning everywhere else) in another red, a group of choices no sign at all, and beside a message that wraps the sign floats between the lines. Proposed: the circle, one red, level with the first line.',
        scenes: [
            { title: 'Text field, no change', id: `${F}text-field--field-invalid`, base: '#storybook-root{width:320px}', real: [-8, -4, 340, 88] },
            { title: 'File upload', id: `${F}file-upload-file-upload--invalid`, base: '#storybook-root{width:320px}', real: [-8, 88, 340, 58], zoom: [-4, 116, 106, 24] },
            { title: 'Radio group', id: `${F}radio-radio-group--invalid`, base: '#storybook-root{width:320px}', real: [-8, -4, 340, 118], zoom: [-4, 84, 106, 24] },
            { title: 'Setting row', id: `${F}setting-row--error-state`, base: '#storybook-root{width:320px}', setup: blur, at: '.plus-setting-row', real: [-8, 0, 340, 112], zoom: [-4, 62, 106, 44] },
        ],
        proposed: [{
            name: 'Proposed',
            css: '.plus-file-upload-validation-invalid i{color:inherit}.plus-fieldset-error{display:flex;gap:var(--stack-sm)}.plus-fieldset-error i{font-size:var(--icon-sm)}#storybook-root :is(.plus-fieldset-error,.plus-file-upload-validation,.plus-setting-row__error){align-items:flex-start}:is(.plus-fieldset-error,.plus-file-upload-validation,.plus-setting-row__error) i{height:1lh;line-height:1lh!important;display:inline-flex;align-items:center}:is(.plus-fieldset-error,.plus-file-upload-validation,.plus-setting-row__error) i::before{line-height:1}',
            js: () => {
                document.querySelectorAll('.plus-file-upload-validation-invalid i').forEach((i) => i.classList.replace('fa-triangle-exclamation', 'fa-circle-exclamation'));
                document.querySelectorAll('.plus-fieldset-error').forEach((e) => { const i = document.createElement('i'); i.className = 'fa-solid fa-circle-exclamation'; e.prepend(i); });
            },
        }],
    },
    {
        n: '09', name: 'menu-notes-out-of-line',
        title: 'Notes in a menu are out of line with its options',
        caption: 'Today the line at the top or bottom of a list starts 4 to the left of the options. Proposed: it starts where the options start.',
        scenes: [
            { title: 'Select', id: `${F}select-select--long-list`, setup: click('.plus-field'), at: '.plus-listbox--floating', real: [-12, -8, 424, 150], zoom: [-2, -2, 106, 64] },
            { title: 'Tag input', id: `${F}tag-input--overview`, setup: click('.plus-field'), at: '.plus-listbox--floating', real: [-12, -8, 424, 170] },
        ],
        proposed: one('.plus-listbox-message,.plus-select-hint,.plus-tag-input__hint{padding-inline:calc(var(--dropdown-menu-pad) + var(--pad-x-md))}'),
    },
    {
        n: '10', name: 'popup-select-browser-ring',
        title: 'Popup select opens with the browser\'s own black outline',
        caption: 'Today, opened from the keyboard, the list gets the browser\'s black (white in dark) outline with square corners. Proposed: the PLUS ring, as every other list has.',
        scenes: [{ id: `${F}popup-select--interactive`, setup: openWithKeys, at: '.plus-popup-select', real: [-8, -46, 300, 160], zoom: [-6, -6, 110, 60] }],
        proposed: one('.plus-popup-select [role=listbox]:focus-visible{outline:var(--focus-ring-width) solid var(--ds-border-focused);outline-offset:calc(var(--dropdown-menu-pad) - var(--focus-ring-width));border-radius:var(--radius-control-md)}'),
    },
    {
        n: '11', name: 'clear-and-arrow-in-two-sizes',
        title: 'The clear × and the arrow come in two sizes',
        caption: 'Today the × is 12 in Select and the date fields but 16 in Search, and Color picker has a wider arrow than Select. Proposed: one × and one arrow, at the size Select uses.',
        scenes: [
            { title: 'Select, no change', id: `${F}select-select--filled`, base: '#storybook-root{width:240px}', setup: blur, at: '.plus-field', real: [-8, -8, 260, 56], zoom: [156, 4, 90, 32] },
            { title: 'Search field', id: `${F}search-field--filled`, setup: blur, at: '.plus-field', real: [-8, -8, 260, 56], zoom: [156, 4, 90, 32] },
            { title: 'Color picker', id: `${F}color-picker--closed`, base: '#storybook-root{width:240px}', setup: blur, at: '.plus-field', real: [-8, -8, 260, 56], zoom: [156, 4, 90, 32] },
        ],
        proposed: [{ name: 'Proposed', css: '#storybook-root .plus-search-field .plus-field__trailing .plus-btn :is(i,.plus-btn-visual){font-size:var(--icon-sm)}', js: () => document.querySelectorAll('.plus-color-picker__field .fa-chevron-down,.plus-color-picker__control .fa-chevron-down').forEach((i) => i.classList.replace('fa-chevron-down', 'fa-angle-down')) }],
    },
    {
        n: '12', name: 'filter-menu-cut-off-on-a-phone',
        title: 'The filter menu runs off a phone screen',
        caption: 'Today at 375 wide the last column and the Apply button are cut at the edge of the screen. Proposed: the menu is never wider than the screen, with 8 clear on each side, and long labels wrap.',
        scenes: [{ id: `${F}filter-menu--interactive`, viewport: { width: 375, height: 520 }, setup: click('#storybook-root button'), at: 'body', real: [0, 60, 375, 330], zoom: [255, 110, 120, 90], wait: 2500 }],
        proposed: one('.plus-popup.plus-popup--3-col.plus-filter-menu--side-by-side{min-width:0;max-width:calc(100vw - 2 * var(--inline-md))}'),
    },
    {
        n: '13', name: 'stepper-buttons-uneven',
        title: 'The − and + buttons sit unevenly, and so do their signs',
        caption: 'Today there is 10 between the buttons and 4 around them, and each sign sits 2 left of the middle of its button. Proposed: 4 all around, and signs in the middle.',
        scenes: [{ id: `${F}text-field--number-steppers`, base: '#storybook-root{width:320px}', setup: blur, real: [-8, -4, 340, 72], zoom: [220, 16, 106, 50] }],
        proposed: one('.plus-field .plus-field__trailing:has(> .plus-field-stepper){gap:var(--stack-sm)}.plus-field .plus-field-stepper.plus-btn,.plus-field .plus-field-stepper .plus-btn-content{gap:0}'),
    },
    {
        n: '14', name: 'switch-beside-a-label-that-wraps',
        title: 'A switch floats beside a label that wraps',
        caption: 'The look you approved for checkboxes and radios on 23 December, on Switch: it lines up with the first line. One-line labels do not move.',
        scenes: [
            { id: `${F}switch--overflow`, real: [-8, -6, 300, 156], zoom: [-4, 0, 115, 90] },
            { title: 'One line, no change', id: `${F}switch--content`, real: [-8, -6, 300, 74] },
        ],
        proposed: one('.plus-switch-wrapper.plus-switch-row{align-items:flex-start}.plus-switch-row>.plus-switch,.plus-switch-row>.plus-switch-spinner{margin-block-start:calc((var(--control-sm) - var(--_switch-track-h)) / 2)}.plus-switch-row>.plus-switch-label{padding-block:calc((var(--control-sm) - 1lh) / 2)}'),
    },
    {
        n: '15', name: 'switch-jumps-while-saving',
        title: 'A switch jumps left while it saves',
        caption: 'Today the spinner takes the end of the row and pushes the switch 24 to the left, then it jumps back. Proposed: the spinner goes before the switch, and the switch stays put.',
        scenes: [
            { title: 'Not saving', id: `${F}setting-row--rest`, base: '#storybook-root{width:440px}', setup: blur, at: '.plus-setting-row', real: [-8, 0, 456, 68], zoom: [330, 4, 114, 40] },
            { title: 'Saving', id: `${F}setting-row--saving`, base: '#storybook-root{width:440px}', setup: blur, at: '.plus-setting-row', real: [-8, 0, 456, 68], zoom: [330, 4, 114, 40] },
        ],
        proposed: one('.plus-setting-row__end>.plus-switch-wrapper{flex-direction:row-reverse}'),
    },
    {
        n: '16', name: 'focus-ring-hits-the-field-edge',
        title: 'The focus ring of a button inside a field runs into the field\'s edge',
        caption: 'Today the ring covers the border and the line under the toolbar. Proposed: inside a field the ring hugs the button, so 2 of clear space is left all around.',
        scenes: [
            { title: 'Search field', id: `${F}search-field--filled`, setup: async (page) => { await page.locator('.plus-field input').focus(); await page.keyboard.press('Tab'); }, at: '.plus-field', real: [-8, -8, 260, 56], zoom: [150, -6, 100, 52] },
            { title: 'Rich text editor', id: `${F}rich-text-editor--filled`, base: '#storybook-root{width:320px}', setup: async (page) => { await page.locator('.plus-rich-text-editor-toolbar button').first().focus(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft'); }, at: '.plus-rich-text-editor-box', real: [-8, -8, 340, 90], zoom: [-4, -4, 100, 56] },
        ],
        proposed: one('#storybook-root .plus-field__trailing .plus-btn:focus-visible,#storybook-root .plus-rich-text-editor-toolbar .plus-btn:focus-visible{outline-offset:0}'),
    },
    {
        n: '17', name: 'labels-stay-bold-over-disabled-fields',
        title: 'Some labels stay dark when their field is disabled',
        caption: 'Today most labels turn pale with their field, but Date time picker, File upload, Rating, and checkbox and radio groups keep a dark or half-dark one. Proposed: every label turns pale. A caption that gives the reason stays readable.',
        scenes: [
            { title: 'Time picker, then Date time picker', id: `${F}disabled-text--disabled`, viewport: { width: 760, height: 1800 }, at: '.plus-datetime-wrapper', real: [-8, -84, 344, 300], zoom: [-4, -80, 86, 130] },
            { title: 'Radio group', id: `${F}radio-radio-group--disabled`, real: [-8, -4, 344, 122] },
            { title: 'Rating', id: `${F}rating--disabled-numeric`, real: [-8, -4, 344, 110] },
        ],
        proposed: one(`.plus-datetime-wrapper:has(input:disabled) :is(.plus-datetime-label,.plus-datetime-section-label),.plus-datetime-wrapper:has(:disabled) :is(.plus-datetime-label,.plus-datetime-section-label),
.plus-fieldset:is(:disabled,:has([data-disabled])):not(:has([role]:not([data-disabled],[aria-disabled=true],[role=radiogroup],[role=group]))) .plus-fieldset-legend,.plus-rating-disabled :is(.plus-rating-label,.plus-rating-item-label,.plus-rating-comments-label),.plus-file-upload-label-disabled{color:var(--ds-text-disabled)!important}`),
    },
    {
        n: '18', name: 'scale-breaks-in-two-on-a-phone',
        title: 'A 1 to 5 scale breaks in two on a phone',
        caption: 'Today at 375 wide the 5 drops to a second row, so the scale no longer reads as a line. Proposed: the five answers stay on one row, and the words at the ends wrap.',
        scenes: [{ id: `${F}radio-radio-group--linear-scale`, base: '#storybook-root{width:343px}', setup: blur, real: [-8, -4, 359, 92], zoom: [76, 24, 118, 62] }],
        proposed: one('.plus-radio-group-scale .plus-radio-group-options{flex-wrap:nowrap;flex-shrink:0}'),
    },
    {
        n: '19', name: 'inline-edit-buttons-corners',
        title: 'The box around Confirm and Cancel has tighter corners than its buttons',
        caption: 'Today the outer corner is 4 and the buttons inside are 8, and the box touches the focus ring. Proposed: the outer corner is 12, which follows the buttons, and the box sits 4 clear of the ring.',
        scenes: [{ id: `${F}inline-edit--starts-open`, base: '#storybook-root{width:320px}', real: [-8, -4, 344, 122], zoom: [232, 34, 104, 82] }],
        proposed: one('#storybook-root .plus-inline-edit__actions{border-radius:calc(var(--radius-control-md) + var(--stack-sm));inset-block-start:var(--stack-md)}'),
    },
    {
        n: '20', name: 'slider-handle-hangs-out',
        title: 'A slider\'s handle hangs outside its field',
        caption: 'Today at the lowest and highest value the handle sticks out 10 past the label and the fields around it. Proposed: it stops at the edge.',
        scenes: [{ id: `${F}range--positions`, base: '#storybook-root{width:320px;margin-inline:16px}', setup: blur, real: [-20, -4, 364, 190], zoom: [-14, -2, 100, 54] }],
        proposed: one('.plus-form-range-control{box-sizing:border-box;padding-inline:calc(var(--range-dot-size-default) / 2)}.plus-form-range-track{background:none}.plus-form-range-track::before{content:"";position:absolute;inset-block:0;inset-inline:calc(var(--range-dot-size-default) / -2);border-radius:var(--radius-full);background:var(--ds-background-neutral)}.plus-form-range-indicator::before{content:"";position:absolute;inset-block:0;inset-inline-start:calc(var(--range-dot-size-default) / -2);inset-inline-end:0;border-radius:var(--radius-full);background:var(--ds-background-selected-bold)}'),
    },
    {
        n: '21', name: 'tags-in-a-field-two-gaps',
        title: 'Tags in a field have two different gaps',
        caption: 'Today tags are 4 apart in a Select and 8 apart in a Tag input. Proposed: 8 in both, which is also what a Tag group uses. The alternative is 4 in both, which slices the last row of a full Tag input.',
        scenes: [
            { title: 'Select', id: `${F}select-select--multi-rows`, setup: blur, at: '.plus-select-multi .plus-field', real: [-8, -8, 340, 150], zoom: [4, 2, 104, 60] },
            { title: 'Tag input', id: `${F}tag-input--collapses-without-focus`, setup: async (page) => { await page.keyboard.press('Escape'); await page.locator('.plus-field').click(); await page.keyboard.press('Escape'); }, base: '.plus-listbox--floating{display:none!important}', at: '.plus-field', real: [-8, -8, 340, 150], zoom: [4, 2, 104, 60] },
        ],
        proposed: [
            { name: 'Proposed: 8 (my pick)', css: '.plus-select-wrapper .plus-field__content.plus-field__content,.plus-select-wrapper .plus-tag-group{gap:var(--stack-md)}' },
            { name: 'Alternative: 4', css: '.plus-tag-input__content.plus-tag-input__content,.plus-tag-input__content .plus-tag-group{gap:var(--stack-sm)}' },
        ],
    },
    {
        n: '22', name: 'drag-handle-jumps',
        title: 'The drag handle grows and shifts on the row you point at',
        caption: 'Today the six dots go from 12 to 16 and move 2 to the left as you go down the list. Proposed: same size, same place on every row.',
        scenes: [{ id: `${F}tag-input--option-menu-deletes`, at: '.plus-listbox--floating', wait: 3500, real: [-8, -6, 340, 144], zoom: [4, 26, 104, 96] }],
        proposed: one('.plus-tag-input__grip.plus-btn{margin-inline-start:var(--pad-y-sm)}.plus-tag-input__grip.plus-btn :is(i,.plus-btn-visual){font-size:var(--icon-sm)!important}'),
    },
    {
        n: '23', name: 'two-tone-first-day',
        title: 'The first day of a range is two-tone when it can\'t be picked',
        caption: 'Today a first or last day that is out of bounds shows two grays with a seam down the middle. Proposed: one gray, with the rounded end of the range.',
        scenes: [{ id: `${F}date-time-picker-date-picker--range-popup-preset-bounds`, viewport: { width: 900, height: 600 }, wait: 3000, at: '.plus-date-range-popup__calendar', real: [-8, -4, 240, 250], zoom: [104, 82, 104, 62] }],
        proposed: one('.plus-calendar-cell[data-disabled] .plus-calendar-day--selected.plus-calendar-day--disabled{background:none}.plus-calendar-cell[data-disabled].plus-calendar-cell--range-start::before{left:calc((var(--plus-calendar-cell) - var(--plus-calendar-day)) / 2)!important;border-start-start-radius:var(--_calendar-day-radius);border-end-start-radius:var(--_calendar-day-radius)}.plus-calendar-cell[data-disabled].plus-calendar-cell--range-end::before{right:calc((var(--plus-calendar-cell) - var(--plus-calendar-day)) / 2)!important;border-start-end-radius:var(--_calendar-day-radius);border-end-end-radius:var(--_calendar-day-radius)}'),
    },
];
