import React from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, it, expect } from 'vitest';
import { StatePicker, groupAndLabel, buildGroupedOptions } from './StatePicker.jsx';
import { getScreenStoryId } from './ScreenPage.jsx';

describe('groupAndLabel', () => {
    it('returns Default group for missing or empty names', () => {
        expect(groupAndLabel('')).toEqual({ group: 'Default', label: 'Default' });
        expect(groupAndLabel(null)).toEqual({ group: 'Default', label: 'Default' });
        expect(groupAndLabel(undefined)).toEqual({ group: 'Default', label: 'Default' });
    });

    it('splits name on first colon into group and label', () => {
        expect(groupAndLabel('Call off: the form')).toEqual({ group: 'Call off', label: 'the form' });
        expect(groupAndLabel('Calendar: this week')).toEqual({ group: 'Calendar', label: 'this week' });
        expect(groupAndLabel('Sign up: one step')).toEqual({ group: 'Sign up', label: 'one step' });
    });

    it('matches priority groups without colon', () => {
        expect(groupAndLabel('Default')).toEqual({ group: 'Default', label: 'Default' });
        expect(groupAndLabel('empty')).toEqual({ group: 'Empty', label: 'empty' });
        expect(groupAndLabel('Loading')).toEqual({ group: 'Loading', label: 'Loading' });
        expect(groupAndLabel('error')).toEqual({ group: 'Errors', label: 'error' });
    });

    it('places names without colon under Other group when not a priority group', () => {
        expect(groupAndLabel('OpenToYouSchedule')).toEqual({ group: 'Other', label: 'OpenToYouSchedule' });
        expect(groupAndLabel('ScheduleMine')).toEqual({ group: 'Other', label: 'ScheduleMine' });
    });
});

describe('buildGroupedOptions', () => {
    it('returns options with no group property when every option is ungrouped', () => {
        const stories = {
            First: { name: 'First state' },
            Second: { name: 'Second state' },
        };
        const options = buildGroupedOptions(['First', 'Second'], stories);
        expect(options).toEqual([
            { value: 'First', label: 'First state' },
            { value: 'Second', label: 'Second state' },
        ]);
        expect(options[0]).not.toHaveProperty('group');
        expect(options[1]).not.toHaveProperty('group');
    });

    it('places ungrouped names under Other group when other groups exist', () => {
        const stories = {
            One: { name: 'Calendar: this week' },
            Two: { name: 'Call off: the form' },
            Three: { name: 'StandAloneState' },
        };
        const options = buildGroupedOptions(['One', 'Two', 'Three'], stories);
        expect(options).toEqual([
            { value: 'One', label: 'This week', group: 'Calendar' },
            { value: 'Two', label: 'The form', group: 'Call off' },
            { value: 'Three', label: 'StandAloneState', group: 'Other' },
        ]);
    });

    it('orders priority groups first, then custom groups, then Other', () => {
        const stories = {
            Empty: { name: 'Empty' },
            Custom: { name: 'Custom: detail' },
            Default: { name: 'Default' },
            OtherState: { name: 'OtherState' },
        };
        const options = buildGroupedOptions(['OtherState', 'Custom', 'Empty', 'Default'], stories);
        const groups = options.map((o) => o.group);
        expect(groups).toEqual(['Default', 'Empty', 'Custom', 'Other']);
    });

    it('does not leak leftovers (formatName, text, fullName, story) into returned options', () => {
        const stories = {
            StateA: { name: 'Group: state A', description: 'desc' },
        };
        const options = buildGroupedOptions(['StateA'], stories);
        expect(Object.keys(options[0]).sort()).toEqual(['group', 'label', 'value']);
    });
});

describe('Storybook CSF story IDs', () => {
    it('generates CSF-compliant story ids where TestTablesFitAt1280 ends in …at-1280', () => {
        const prefix = 'screens-toolkit-sessions-overview';
        const id = getScreenStoryId(prefix, 'TestTablesFitAt1280');
        expect(id).toBe('screens-toolkit-sessions-overview--test-tables-fit-at-1280');
        expect(id.endsWith('--test-tables-fit-at-1280')).toBe(true);
    });

    it('makes the id from the export, whatever name the story shows', () => {
        const prefix = 'screens-toolkit-sessions-overview';
        const id = getScreenStoryId(prefix, 'ScheduleCalendar');
        expect(id).toBe('screens-toolkit-sessions-overview--schedule-calendar');
    });
});

describe('a linked state', () => {
    const start = window.location.href;
    afterEach(() => {
        cleanup();
        window.history.replaceState(null, '', start);
    });
    const stories = { First: { name: 'First state' }, Second: { name: 'Second state' } };
    const draw = () => render(<StatePicker stories={stories} stateKeys={['First', 'Second']} renderFrame={(story) => <p>{`Showing ${story.name}`}</p>} />);

    it('opens on the state a docs address names, and writes the one picked', async () => {
        window.history.replaceState(null, '', '/iframe.html?viewMode=docs&state=Second');
        draw();
        expect(screen.getByText('Showing Second state')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('combobox', { name: 'State' }));
        await userEvent.click(await within(document.body).findByRole('option', { name: 'First state' }));
        expect(new URLSearchParams(window.location.search).get('state')).toBe('First');
    });

    it('leaves the address alone outside a docs page', () => {
        window.history.replaceState(null, '', '/iframe.html?viewMode=story&state=Second');
        draw();
        expect(screen.getByText('Showing First state')).toBeInTheDocument();
    });
});
