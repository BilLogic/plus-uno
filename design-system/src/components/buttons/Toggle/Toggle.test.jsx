import React, { useState } from 'react';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAgent } from '@ui-sdk/react/agent';
import { Toggle, ToggleGroup } from '@/components';

afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
});

const button = (name) => screen.getByRole('button', { name });
const pressed = () => screen.getAllByRole('button').filter((el) => el.getAttribute('aria-pressed') === 'true').map((el) => el.textContent);

describe('Toggle', () => {
    it('stays pressed after a press and lifts on the next', async () => {
        const user = userEvent.setup();
        const onPressedChange = vi.fn();
        render(<Toggle text="Pin" onPressedChange={onPressedChange} />);
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'false');
        await user.click(button('Pin'));
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'true');
        expect(onPressedChange).toHaveBeenLastCalledWith(true, expect.anything());
        await user.click(button('Pin'));
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'false');
        expect(onPressedChange).toHaveBeenLastCalledWith(false, expect.anything());
    });

    it('follows `pressed` when the page holds the state', async () => {
        const user = userEvent.setup();
        const Page = () => {
            const [on, setOn] = useState(false);
            return <><Toggle text="Pin" pressed={on} onPressedChange={() => {}} /><button type="button" onClick={() => setOn(true)}>Set</button></>;
        };
        render(<Page />);
        await user.click(button('Pin'));
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'false');
        await user.click(button('Set'));
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'true');
    });

    it.each(['{Enter}', ' '])('presses with %j', async (key) => {
        const user = userEvent.setup();
        render(<Toggle text="Pin" />);
        await user.tab();
        await user.keyboard(key);
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'true');
    });

    it('draws the Button, with the selected look while pressed', () => {
        render(<><Toggle text="Off" appearance="subtle" spacing="compact" /><Toggle text="On" defaultPressed /></>);
        expect(button('Off')).toHaveClass('plus-btn', 'plus-btn--subtle', 'plus-btn--compact');
        expect(button('Off')).not.toHaveClass('plus-btn--selected');
        expect(button('On')).toHaveClass('plus-btn--default', 'plus-btn--selected');
    });

    it('is named by `aria-label` when it is only an icon', () => {
        render(<Toggle iconBefore="star" aria-label="Favorite" />);
        expect(button('Favorite')).toHaveClass('plus-btn--icon-only');
    });

    it('stays silent while disabled', async () => {
        const user = userEvent.setup();
        const onPressedChange = vi.fn();
        render(<Toggle text="Pin" disabled title="Pin it" onPressedChange={onPressedChange} />);
        await user.click(button('Pin'));
        expect(onPressedChange).not.toHaveBeenCalled();
        expect(button('Pin')).not.toHaveAttribute('title');
    });

    it.each(['checked', 'defaultChecked', 'onCheckedChange', 'label', 'readOnly', 'size'])('sends a page that passes `%s` to Switch', (prop) => {
        const error = vi.spyOn(console, 'warn').mockImplementation(() => {});
        render(<Toggle text="Reminders" {...{ [prop]: prop.startsWith('on') ? () => {} : 'x' }} />);
        expect(error.mock.calls.flat().join(' ')).toMatch(/Toggle.*Switch/);
        expect(button('Reminders')).not.toHaveAttribute(prop.toLowerCase());
    });
});

describe('ToggleGroup', () => {
    const Format = (props) => (
        <ToggleGroup label="Text format" {...props}>
            <Toggle value="bold" text="Bold" />
            <Toggle value="italic" text="Italic" />
            <Toggle value="code" text="Code" />
        </ToggleGroup>
    );

    it('is a named group that keeps at most one pressed, and lets it go', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<Format onValueChange={onValueChange} />);
        const group = screen.getByRole('group', { name: 'Text format' });
        await user.click(within(group).getByRole('button', { name: 'Bold' }));
        await user.click(within(group).getByRole('button', { name: 'Italic' }));
        expect(pressed()).toEqual(['Italic']);
        expect(onValueChange).toHaveBeenLastCalledWith(['italic'], expect.anything());
        await user.click(button('Italic'));
        expect(pressed()).toEqual([]);
        expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
    });

    it('keeps several pressed with `multiple`', async () => {
        const user = userEvent.setup();
        render(<Format multiple defaultValue={['bold']} />);
        await user.click(button('Code'));
        expect(pressed()).toEqual(['Bold', 'Code']);
        expect(button('Code')).toHaveClass('plus-btn--selected');
    });

    it('is one tab stop, with arrow keys between the buttons', async () => {
        const user = userEvent.setup();
        render(<><Format /><button type="button">After</button></>);
        await user.tab();
        expect(button('Bold')).toHaveFocus();
        await user.keyboard('{ArrowRight}');
        expect(button('Italic')).toHaveFocus();
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(button('Code')).toHaveFocus();
        expect(pressed()).toEqual([]);
        await user.tab();
        expect(button('After')).toHaveFocus();
    });

    it('stops every press while disabled', async () => {
        const user = userEvent.setup();
        render(<Format disabled />);
        await user.click(button('Bold'));
        expect(pressed()).toEqual([]);
        expect(button('Bold')).toHaveAttribute('aria-disabled', 'true');
    });
});

describe('An agent on a Toggle and a ToggleGroup', () => {
    const run = (agent, ref, action, value) => agent.act({ steps: [{ ref, action, args: [value] }] });
    const shared = (agent, label) => agent.snapshot().find((item) => item.label === label);

    it('presses a Toggle by its name, an icon-only one too, and is refused while disabled', async () => {
        const agent = createAgent();
        const onPressedChange = vi.fn();
        render(
            <>
                <Toggle text="Pin" onPressedChange={onPressedChange} />
                <Toggle iconBefore="star" aria-label="Favorite" />
                <Toggle text="Off limits" disabled />
            </>,
        );
        expect(agent.snapshot().every((item) => item.label)).toBe(true);
        expect(shared(agent, 'Pin')).toMatchObject({ component: 'toggle', pressed: false });

        expect((await run(agent, 'Pin', 'setPressed', true)).ok).toBe(true);
        expect(onPressedChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ source: 'agent' }));
        expect(button('Pin')).toHaveAttribute('aria-pressed', 'true');
        expect((await run(agent, 'Favorite', 'setPressed', true)).ok).toBe(true);
        expect(button('Favorite')).toHaveAttribute('aria-pressed', 'true');

        expect((await run(agent, 'Off limits', 'setPressed', true)).ok).toBe(false);
        expect(button('Off limits')).toHaveAttribute('aria-pressed', 'false');
    });

    it('sets a ToggleGroup by its values, and needs a person where the group is marked', async () => {
        const agent = createAgent();
        const onValueChange = vi.fn();
        render(
            <>
                <ToggleGroup label="Text format" multiple onValueChange={onValueChange}>
                    <Toggle value="bold" text="Bold" />
                    <Toggle value="italic" text="Italic" />
                </ToggleGroup>
                <ToggleGroup label="Rating" data-agent-confirm="Rates this answer">
                    <Toggle value="good" text="Good" />
                </ToggleGroup>
            </>,
        );
        expect(agent.snapshot().every((item) => item.label)).toBe(true);
        expect((await run(agent, 'Text format', 'setValue', ['bold', 'italic'])).ok).toBe(true);
        expect(onValueChange).toHaveBeenLastCalledWith(['bold', 'italic'], expect.anything());
        expect(pressed()).toEqual(['Bold', 'Italic']);

        const refused = await run(agent, 'Rating', 'setValue', ['good']);
        expect(JSON.stringify(refused)).toContain('Needs a person');
        expect(pressed()).toEqual(['Bold', 'Italic']);
    });
});
