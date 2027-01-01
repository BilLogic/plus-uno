import React, { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';
import { px, probe, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { reduceMotionFor, restoreMotionRules } from '@/storybook-docs/lib/reduced-motion.js';
import { Button, Flag, FlagGroup, Select, StatusTag, Switch } from '@/components';
import SettingRow from './SettingRow';
import { groupArgTypes } from '@/lib/propGroups.js';
import { LONG_SENTENCE, LONG_SCHOOL, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';

const LEAD_TIME_OPTIONS = [
    { value: '15m', label: '15 minutes before' },
    { value: '1h', label: '1 hour before' },
    { value: '24h', label: '24 hours before' },
];

const containerStyle = {
    maxWidth: 'var(--card-min-width-lg)',
    width: '100%',
};

const groupHeadingStyle = {
    margin: '0 0 var(--stack-sm)',
    ...typeStyle('heading-sm'),
    color: 'var(--ds-text)',
};

export default {
    title: 'Components/Forms and inputs/Setting row',
    component: SettingRow,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'A setting row puts a setting’s name and one-line description at the start and its control at the end, dividing rows under a group heading with no card per row.',
            },
        },
    },
    argTypes: groupArgTypes(SettingRow, {
        control: { control: false, table: { category: 'Content' } },
        status: { control: false, table: { category: 'Content' } },
        style: { table: { disable: true } },
        className: { control: false, table: { disable: true, category: 'Development' } },
        id: { control: false, table: { disable: true, category: 'Development' } },
        testId: { control: false, table: { disable: true, category: 'Development' } },
        label: {
            control: 'text',
            table: { category: 'Content' },
        },
        description: {
            control: 'text',
            table: { category: 'Content' },
        },
        error: {
            control: 'text',
            table: { category: 'Validation' },
        },
        disabled: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
        readOnly: {
            control: 'boolean',
            table: { category: 'Behavior' },
        },
    }),
};

const OverviewExample = () => {
    const [reminders, setReminders] = useState(true);
    const [leadTime, setLeadTime] = useState('1h');
    const [connected, setConnected] = useState(true);

    return (
        <div style={containerStyle}>
            <h3 style={groupHeadingStyle}>Notifications and calendar</h3>
            <div>
                <SettingRow
                    id="overview-reminders"
                    label="Session reminders"
                    description="Send an email before each scheduled tutoring session."
                    control={(
                        <Switch
                            checked={reminders}
                            onCheckedChange={(checked) => setReminders(checked)}
                        />
                    )}
                />
                <SettingRow
                    id="overview-lead-time"
                    label="Reminder lead time"
                    description="How far ahead we send your session reminder email."
                    control={(
                        <Select
                            spacing="compact"
                            isSearchable={false}
                            options={LEAD_TIME_OPTIONS}
                            value={leadTime}
                            onValueChange={setLeadTime}
                        />
                    )}
                />
                <SettingRow
                    id="overview-calendar"
                    label="Google Calendar"
                    description="Sync upcoming tutoring sessions to your calendar."
                    status={(
                        <StatusTag appearance={connected ? 'success' : 'default'}>
                            {connected ? 'Connected' : 'Not connected'}
                        </StatusTag>
                    )}
                    control={(
                        <Button
                            appearance="default"
                            spacing="compact"
                            onClick={() => setConnected((prev) => !prev)}
                        >
                            {connected ? 'Disconnect' : 'Connect'}
                        </Button>
                    )}
                />
            </div>
        </div>
    );
};

export const Overview = {
    render: () => <OverviewExample />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const rows = canvasElement.querySelectorAll('.plus-setting-row');
        await expect(rows).toHaveLength(3);

        const padY = tokenLength(rows[0], '--setting-row-pad-y');
        await expect(padY, '--setting-row-pad-y resolves to 12px').toBe(12);
        await expect(px(getComputedStyle(rows[0]).paddingTop)).toBe(padY);
        await expect(px(getComputedStyle(rows[0]).paddingBottom)).toBe(padY);

        // First row has no top border; subsequent rows divide with a 1px line.
        await expect(px(getComputedStyle(rows[0]).borderTopWidth)).toBe(0);
        await expect(px(getComputedStyle(rows[1]).borderTopWidth)).toBe(1);
        await expect(px(getComputedStyle(rows[2]).borderTopWidth)).toBe(1);

        // Control sits at the end, top-aligned to the label row.
        const labelRow = rows[0].querySelector('.plus-setting-row__label-row');
        const endSlot = rows[0].querySelector('.plus-setting-row__end');
        await expect(endSlot.getBoundingClientRect().top).toBeCloseTo(labelRow.getBoundingClientRect().top, 0);

        await expect(canvas.getByRole('switch', { name: 'Session reminders' })).toHaveAttribute('aria-checked', 'true');
        await expect(canvas.getByRole('combobox', { name: 'Reminder lead time' })).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Disconnect Google Calendar' })).toBeInTheDocument();
    },
};

export const SwitchControl = {
    name: 'Control: Switch',
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                id="switch-setting"
                label="Session reminders"
                description="Send an email before each scheduled tutoring session."
                control={<Switch defaultChecked />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const control = canvas.getByRole('switch', { name: 'Session reminders' });
        await expect(canvasElement.querySelector('label'), 'Switch carries no duplicate label').toBeNull();
        await expect(control).toHaveAttribute('aria-checked', 'true');
        await userEvent.click(control);
        await expect(control).toHaveAttribute('aria-checked', 'false');
    },
};

const SelectControlExample = () => {
    const [leadTime, setLeadTime] = useState('1h');
    return (
        <div style={containerStyle}>
            <SettingRow
                id="select-setting"
                label="Reminder lead time"
                description="How far ahead we send your session reminder email."
                control={(
                    <Select
                        spacing="compact"
                        isSearchable={false}
                        options={LEAD_TIME_OPTIONS}
                        value={leadTime}
                        onValueChange={setLeadTime}
                    />
                )}
            />
        </div>
    );
};

export const SelectControl = {
    name: 'Control: Compact Select',
    render: () => <SelectControlExample />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const combobox = canvas.getByRole('combobox', { name: 'Reminder lead time' });
        await expect(combobox).toBeInTheDocument();
        await expect(combobox).toHaveTextContent('1 hour before');
    },
};

const ConnectionRowExample = () => {
    const [connected, setConnected] = useState(true);
    return (
        <div style={containerStyle}>
            <SettingRow
                id="connection-setting"
                label="Google Calendar"
                description="Sync upcoming tutoring sessions to your calendar."
                status={(
                    <StatusTag appearance={connected ? 'success' : 'default'}>
                        {connected ? 'Connected' : 'Not connected'}
                    </StatusTag>
                )}
                control={(
                    <Button
                        appearance="default"
                        spacing="compact"
                        onClick={() => setConnected((prev) => !prev)}
                    >
                        {connected ? 'Disconnect' : 'Connect'}
                    </Button>
                )}
            />
        </div>
    );
};

export const ConnectionRow = {
    name: 'Control: Button with status',
    render: () => <ConnectionRowExample />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const label = canvas.getByText('Google Calendar');
        const status = canvas.getByText('Connected');
        const endSlot = canvasElement.querySelector('.plus-setting-row__end');
        const button = canvas.getByRole('button', { name: 'Disconnect Google Calendar' });

        await expect(endSlot.contains(status), 'status never sits in the control slot').toBe(false);
        await expect(status.getBoundingClientRect().left).toBeGreaterThanOrEqual(label.getBoundingClientRect().right - 1);
        await expect(button.getBoundingClientRect().left).toBeGreaterThan(status.getBoundingClientRect().right);

        await userEvent.click(button);
        await expect(canvas.getByText('Not connected')).toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Connect Google Calendar' })).toBeInTheDocument();
    },
};

export const Rest = {
    name: 'State: Rest',
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                label="Weekly digest"
                description="Receive a Monday summary of completed sessions."
                control={<Switch defaultChecked={false} />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const label = canvasElement.querySelector('.plus-setting-row__label');
        const description = canvasElement.querySelector('.plus-setting-row__description');
        await expect(getComputedStyle(label).fontWeight).toBe('500');
        await expect(getComputedStyle(description).color).toBe(tokenColor(canvasElement, '--ds-text-subtle'));
        await expect(canvas.getByRole('switch', { name: 'Weekly digest' })).toHaveAttribute('aria-checked', 'false');
    },
};

export const Saving = {
    name: 'State: Saving',
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                label="Auto-record sessions"
                description="Start cloud recording automatically when a video session opens."
                control={<Switch checked isLoading />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const control = canvas.getByRole('switch', { name: 'Auto-record sessions' });
        await expect(control).toHaveAttribute('aria-busy', 'true');
        await expect(canvas.getByRole('status')).toHaveTextContent('Saving');
    },
};

const SavedExample = () => {
    const [checked, setChecked] = useState(false);
    const [digest, setDigest] = useState(true);
    const [flagTitle, setFlagTitle] = useState(null);

    const handleChange = (name, setter) => (next) => {
        setter(next);
        setFlagTitle(`${name} turned ${next ? 'on' : 'off'}`);
    };

    return (
        <div style={{ ...containerStyle, position: 'relative' }}>
            <SettingRow
                label="Session reminders"
                description="Send an email before each scheduled tutoring session."
                control={<Switch checked={checked} onCheckedChange={handleChange('Session reminders', setChecked)} />}
            />
            <SettingRow
                label="Weekly digest"
                description="Receive a Monday summary of completed sessions."
                control={<Switch checked={digest} onCheckedChange={handleChange('Weekly digest', setDigest)} />}
            />
            {flagTitle && (
                <FlagGroup containerPosition="absolute">
                    <Flag
                        appearance="success"
                        title={flagTitle}
                        open={Boolean(flagTitle)}
                        onOpenChange={(open) => !open && setFlagTitle(null)}
                    />
                </FlagGroup>
            )}
        </div>
    );
};

export const Saved = {
    name: 'State: Saved (Flag confirms)',
    render: () => <SavedExample />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const control = canvas.getByRole('switch', { name: 'Session reminders' });
        await expect(control).toHaveAttribute('aria-checked', 'false');
        await userEvent.click(control);
        await expect(control).toHaveAttribute('aria-checked', 'true');
        await expect(await canvas.findByText('Session reminders turned on')).toBeInTheDocument();
    },
};

export const ErrorState = {
    name: 'State: Error',
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                label="SMS alerts"
                description="Text me when a student cancels within two hours of a session."
                error="SMS alerts didn't save. Check your connection and try again."
                control={<Switch checked={false} onCheckedChange={() => {}} />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const description = canvas.getByText('Text me when a student cancels within two hours of a session.');
        const alert = canvas.getByRole('alert');
        const control = canvas.getByRole('switch', { name: 'SMS alerts' });

        await expect(alert).toHaveTextContent("SMS alerts didn't save. Check your connection and try again.");
        await expect(alert.getBoundingClientRect().top).toBeGreaterThanOrEqual(description.getBoundingClientRect().bottom - 1);
        await expect(getComputedStyle(alert).color).toBe(tokenColor(canvasElement, '--ds-text-danger'));
        await expect(control).toHaveAttribute('aria-invalid', 'true');
    },
};

export const DisabledWithReason = {
    name: 'State: Disabled with a reason',
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                label="Calendar invites"
                description="Connect Google Calendar above to send invites automatically."
                disabled
                control={<Switch checked={false} onCheckedChange={() => {}} />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const label = canvasElement.querySelector('.plus-setting-row__label');
        const description = canvasElement.querySelector('.plus-setting-row__description');
        const control = canvas.getByRole('switch', { name: 'Calendar invites' });

        await expect(control).toHaveAttribute('data-disabled', '');
        await expect(getComputedStyle(label).color).toBe(tokenColor(canvasElement, '--ds-text-disabled'));
        await expect(getComputedStyle(description).color, 'reason stays at full subtle contrast').toBe(
            tokenColor(canvasElement, '--ds-text-subtle')
        );
    },
};

export const ReadOnly = {
    name: 'State: Read-only',
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                label="Background check reminders"
                description="Managed by your program supervisor; required for active tutors."
                readOnly
                control={<Switch defaultChecked />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const control = canvas.getByRole('switch', { name: 'Background check reminders' });
        await expect(control).toHaveAttribute('aria-readonly', 'true');
        await expect(control).toHaveAttribute('aria-checked', 'true');
        await userEvent.click(control);
        await expect(control).toHaveAttribute('aria-checked', 'true');
    },
};

export const Motion = {
    render: () => (
        <div style={containerStyle}>
            <SettingRow
                label="Session reminders"
                description="Send an email before each scheduled tutoring session."
                control={<Switch defaultChecked={false} />}
            />
        </div>
    ),
    beforeEach: ({ canvasElement }) => () => restoreMotionRules(canvasElement.ownerDocument),
    play: async ({ canvasElement }) => {
        const row = canvasElement.querySelector('.plus-setting-row');
        await expect(getComputedStyle(row).transitionTimingFunction).toBe(
            probe(row, 'transitionTimingFunction', 'var(--ds-motion-appearance-fast)')
        );
        const control = within(canvasElement).getByRole('switch', { name: 'Session reminders' });
        await userEvent.click(control);
        await expect(control).toHaveAttribute('aria-checked', 'true');
        // The row itself has no reduced-motion rule; the Switch inside it does:
        // its thumb stops sliding and fades in place.
        const thumb = control.querySelector('.plus-switch-thumb');
        await reduceMotionFor(thumb);
        await expect(getComputedStyle(thumb).transitionProperty, 'no slide').toBe('none');
        await expect(getComputedStyle(thumb).animationName, 'the fade, checked').toBe('plus-reduced-fade-on');
    },
};

export const Interactive = {
    args: {
        label: 'Session reminders',
        description: 'Send an email before each scheduled tutoring session.',
        error: '',
        disabled: false,
        readOnly: false,
    },
    render: (args) => (
        <div style={containerStyle}>
            <SettingRow
                {...args}
                error={args.error || undefined}
                control={<Switch defaultChecked />}
            />
        </div>
    ),
};

/** Wrap: a long label and description take more lines at the start while the control keeps its size at the end. */
export const Overflow = {
    render: () => (
        <div style={{ width: '360px' /* demo frame */ }}>
            <SettingRow
                id="setting-overflow"
                label={LONG_SCHOOL}
                description={LONG_SENTENCE}
                status={<StatusTag appearance="success">Connected</StatusTag>}
                control={<Switch checked onCheckedChange={() => {}} />}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const row = canvasElement.querySelector('.plus-setting-row');
        await expectNoSilentClip(canvasElement);
        await expectInsideWell(row, canvasElement.firstElementChild);
        await expect(canvasElement).toHaveTextContent(LONG_SCHOOL);
        const control = within(canvasElement).getByRole('switch');
        await expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(row.getBoundingClientRect().right + 1);
        await expect(control.getBoundingClientRect().width).toBeGreaterThan(0);
    },
};
