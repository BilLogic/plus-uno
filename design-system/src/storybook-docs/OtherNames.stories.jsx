/**
 * Names people search for that no PLUS component carries. The sidebar search
 * matches story and page names only, so each word here is a story that links to
 * the component covering it. Every word is also in
 * `agent-views/_aliases.json`, where `ds_find` reads it; `aliases.test.mjs`
 * keeps the two in step. A new component with another name adds to both.
 */
import React from 'react';
import { Link } from '@/components';

export default {
    title: 'Get started/Other names',
    tags: ['!autodocs'],
};

/** The pointer a story draws: the searched word and a link to the component's docs page. */
const pointTo = (word, component, page) => () => (
    <p>
        PLUS covers {word} with{' '}
        <Link target="_top" href={`./?path=/docs/${page}--docs`}>{component}</Link>.
    </p>
);

// Each `name` is written out: Storybook reads it from the source, and the sidebar search matches it.
export const AlertDialog = {
    name: 'Alert dialog (Modal)',
    render: pointTo('alert dialog', 'Modal', 'components-containers-modal'),
};
export const Autocomplete = {
    name: 'Autocomplete (SearchField)',
    render: pointTo('autocomplete', 'SearchField', 'components-forms-and-inputs-search-field'),
};
export const Combobox = {
    name: 'Combobox (Select)',
    render: pointTo('combobox', 'Select', 'components-forms-and-inputs-select-select'),
};
export const FileInput = {
    name: 'File input (FileUpload)',
    render: pointTo('file input', 'FileUpload', 'components-forms-and-inputs-file-upload-file-upload'),
};
export const HoverCard = {
    name: 'Hover card (Popup)',
    render: pointTo('hover card', 'Popup', 'components-containers-popup'),
};
export const Meter = {
    name: 'Meter (ProgressBar)',
    render: pointTo('meter', 'ProgressBar', 'components-progress-and-loading-progress-bar'),
};
export const Popover = {
    name: 'Popover (Popup)',
    render: pointTo('popover', 'Popup', 'components-containers-popup'),
};
export const ScrollArea = {
    name: 'Scroll area (ScrollBar)',
    render: pointTo('scroll area', 'ScrollBar', 'components-utilities-scrollbar'),
};
export const Toast = {
    name: 'Toast (Flag)',
    render: pointTo('toast', 'Flag', 'components-messaging-flag'),
};
export const TokenInput = {
    name: 'Token input (TagInput)',
    render: pointTo('token input', 'TagInput', 'components-forms-and-inputs-tag-input'),
};
