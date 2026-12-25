import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, describe, it, expect, vi } from 'vitest';
import Icon from '../../images-and-icons/Icon';
import Tooltip from '../../messaging/Tooltip/Tooltip';
import Button, { BUTTON_APPEARANCES, BUTTON_SPACINGS } from './Button';

describe('Button', () => {
    it('carries no title while disabled or loading, and keeps it otherwise', () => {
        const { rerender } = render(<Button text="Save" title="Save the notes" />);
        expect(screen.getByRole('button')).toHaveAttribute('title', 'Save the notes');
        rerender(<Button text="Save" title="Save the notes" disabled />);
        expect(screen.getByRole('button')).not.toHaveAttribute('title');
        rerender(<Button text="Save" title="Save the notes" isLoading />);
        expect(screen.getByRole('button')).not.toHaveAttribute('title');
    });

    it('takes no click while disabled', () => {
        const onClick = vi.fn();
        render(<Button text="Save" onClick={onClick} disabled />);
        fireEvent.click(screen.getByRole('button'));
        expect(onClick).not.toHaveBeenCalled();
    });

    it('renders its text as the accessible name', () => {
        render(<Button text="Save notes" />);
        expect(screen.getByRole('button', { name: 'Save notes' })).toBeInTheDocument();
    });

    it('draws the default appearance at default spacing unless told otherwise', () => {
        render(<Button text="Plain" />);
        const button = screen.getByRole('button');
        expect(BUTTON_SPACINGS).toEqual(['default', 'compact', 'spacious']);
        expect(button).toHaveClass('plus-btn--default');
        expect(button).not.toHaveClass('plus-btn--compact');
        expect(button).not.toHaveClass('plus-btn--spacious');
    });

    it.each(['default', 'primary', 'subtle', 'warning', 'danger', 'discovery', 'ai', 'link', 'danger-link'])(
        'draws the %s appearance',
        (appearance) => {
            render(<Button appearance={appearance} text={appearance} />);
            expect(screen.getByRole('button')).toHaveClass(`plus-btn--${appearance}`);
        },
    );

    it('offers link and danger-link beside the filled appearances', () => {
        expect(BUTTON_APPEARANCES).toEqual(['default', 'primary', 'subtle', 'warning', 'danger', 'discovery', 'ai', 'link', 'danger-link']);
    });

    it('draws a link appearance on an anchor and keeps it disabled-aware', () => {
        const { rerender } = render(<Button appearance="link" text="Save and exit" href="#exit" />);
        expect(screen.getByRole('link', { name: 'Save and exit' })).toHaveClass('plus-btn--link');
        rerender(<Button appearance="danger-link" text="Delete" disabled />);
        const button = screen.getByRole('button', { name: 'Delete' });
        expect(button).toHaveClass('plus-btn--danger-link');
        expect(button).toBeDisabled();
    });

    it('draws the sparkle before an AI label and ignores any other leading icon', () => {
        const { container, rerender } = render(<Button appearance="ai" text="Generate summary" />);
        expect(screen.getByRole('button', { name: 'Generate summary' })).toBeInTheDocument();
        expect(container.querySelector('.plus-btn-visual--before svg')).not.toBeNull();
        rerender(<Button appearance="ai" text="Ask" iconBefore="wand-magic-sparkles" />);
        expect(container.querySelector('.plus-btn-visual--before i')).toBeNull();
        expect(container.querySelector('.plus-btn-visual--before svg')).not.toBeNull();
    });

    it('draws compact spacing', () => {
        render(<Button spacing="compact" text="Row action" />);
        expect(screen.getByRole('button')).toHaveClass('plus-btn--compact');
    });

    it('draws spacious spacing', () => {
        render(<Button spacing="spacious" text="Footer action" />);
        expect(screen.getByRole('button')).toHaveClass('plus-btn--spacious');
    });

    it('fills its container when asked', () => {
        render(<Button shouldFitContainer text="Wide" />);
        expect(screen.getByRole('button')).toHaveClass('plus-btn--fit-container');
    });

    it('calls onClick', () => {
        const onClick = vi.fn();
        render(<Button text="Go" onClick={onClick} />);
        fireEvent.click(screen.getByRole('button'));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('disables the button when disabled is set', () => {
        const onClick = vi.fn();
        render(<Button disabled text="Off" onClick={onClick} />);
        const button = screen.getByRole('button');
        expect(button).toBeDisabled();
        fireEvent.click(button);
        expect(onClick).not.toHaveBeenCalled();
    });

    it('stays focusable while disabled when focusableWhenDisabled is set, and still takes no press', () => {
        const onClick = vi.fn();
        render(<Button disabled focusableWhenDisabled text="Off" onClick={onClick} />);
        const button = screen.getByRole('button');
        expect(button).not.toHaveAttribute('disabled');
        expect(button).toHaveAttribute('aria-disabled', 'true');
        button.focus();
        expect(button).toHaveFocus();
        fireEvent.click(button);
        expect(onClick).not.toHaveBeenCalled();
    });

    it('marks the button selected and pressed when isSelected is set', () => {
        render(<Button isSelected text="Grid" />);
        const button = screen.getByRole('button');
        expect(button).toHaveClass('plus-btn--selected');
        expect(button).toHaveAttribute('aria-pressed', 'true');
    });

    it('leaves aria-pressed off a button that is not a toggle', () => {
        render(<Button text="Save" />);
        expect(screen.getByRole('button')).not.toHaveAttribute('aria-pressed');
    });

    it('keeps focus, blocks interaction and announces busy while loading', () => {
        const onClick = vi.fn();
        render(<Button isLoading text="Saving" onClick={onClick} />);
        const button = screen.getByRole('button');
        expect(button).toHaveClass('plus-btn--loading');
        expect(button).not.toHaveAttribute('disabled');
        expect(button).toHaveAttribute('aria-disabled', 'true');
        expect(button).toHaveAttribute('aria-busy', 'true');
        button.focus();
        expect(button).toHaveFocus();
        fireEvent.click(button);
        expect(onClick).not.toHaveBeenCalled();
    });

    it('turns pending when onClick returns a promise, showing the spinner and ignoring presses until settled', async () => {
        let resolve;
        const onClick = vi.fn(() => new Promise((r) => { resolve = r; }));
        const { container } = render(<Button text="Save" onClick={onClick} />);
        const button = screen.getByRole('button', { name: 'Save' });
        button.focus();
        fireEvent.click(button);

        await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
        expect(button).toHaveAttribute('aria-disabled', 'true');
        expect(button).toHaveClass('plus-btn--loading');
        expect(button).toHaveFocus();
        expect(container.querySelector('.plus-btn-spinner')).not.toBeNull();

        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);

        resolve();
        await waitFor(() => expect(button).not.toHaveAttribute('aria-busy'));
        expect(container.querySelector('.plus-btn-spinner')).toBeNull();
    });

    it('shows the spinner and keeps selected classes while a selected button is saving', async () => {
        let resolve;
        const onClick = vi.fn(() => new Promise((r) => { resolve = r; }));
        const { container } = render(<Button text="Pin" isSelected onClick={onClick} />);
        const button = screen.getByRole('button', { name: 'Pin' });
        button.focus();
        fireEvent.click(button);

        await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'true'));
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(button).toHaveClass('plus-btn--selected');
        expect(button).toHaveClass('plus-btn--loading');
        expect(container.querySelector('.plus-btn-spinner')).not.toBeNull();

        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);

        resolve();
        await waitFor(() => expect(button).not.toHaveAttribute('aria-busy'));
        expect(button).toHaveClass('plus-btn--selected');
        expect(button).not.toHaveClass('plus-btn--loading');
        expect(container.querySelector('.plus-btn-spinner')).toBeNull();
    });

    it('renders through as and forwards refs', () => {
        const ref = React.createRef();
        render(<Button ref={ref} as="span" text="Custom" />);
        const el = screen.getByRole('button', { name: 'Custom' });
        expect(el.tagName).toBe('SPAN');
        expect(ref.current).toBe(el);
    });

    it('renders Font Awesome glyphs from icon names and explicit small chevron Icon nodes', () => {
        const { container } = render(<Button text="Add" iconBefore="plus" iconAfter={<Icon name="chevron-right" size={12} />} />);
        expect(container.querySelector('.plus-btn-visual--before i')).toHaveClass('fa-solid', 'fa-plus');
        expect(container.querySelector('.plus-btn-visual--before i')).not.toHaveClass('plus-icon--size-12');
        expect(container.querySelector('.plus-btn-visual--after i')).toHaveClass('fa-solid', 'fa-chevron-right', 'plus-icon--size-12');
    });
});

describe('Button failures', () => {
    afterEach(() => vi.unstubAllGlobals());

    it.each([
        ['throws', () => { throw new Error('Save failed'); }],
        ['rejects', () => Promise.reject(new Error('Save failed'))],
    ])('reports an action that %s, and can be pressed again', async (_, action) => {
        const report = vi.fn();
        vi.stubGlobal('reportError', report);
        const onClick = vi.fn(action);
        render(<Button text="Save" onClick={onClick} />);
        fireEvent.click(screen.getByRole('button'));
        await waitFor(() => expect(report).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: 'Save failed' })));
        await waitFor(() => expect(screen.getByRole('button')).not.toHaveAttribute('aria-disabled', 'true'));
        fireEvent.click(screen.getByRole('button'));
        expect(onClick).toHaveBeenCalledTimes(2);
    });

    it('keeps its type when it is selected', () => {
        render(<Button type="submit" text="Send" isSelected />);
        expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
        expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
    });
});

describe('Button for agents', () => {
    it('reads a button, presses it, and sees a disabled one offer no action', async () => {
        const agent = createAgent();
        const onClick = vi.fn();
        render(
            <>
                <Button text="Save notes" onClick={onClick} />
                <Button text="Locked" disabled />
            </>
        );

        const enabled = agent.snapshot().find((c) => c.label === 'Save notes');
        expect(enabled).toMatchObject({ component: 'button', label: 'Save notes' });
        expect(enabled.actions).toContain('press');

        const disabled = agent.snapshot().find((c) => c.label === 'Locked');
        expect(disabled).toMatchObject({ component: 'button', label: 'Locked', disabled: true });
        expect(disabled.actions).toEqual([]);

        await agent.act({ steps: [{ ref: 'Save notes', action: 'press' }] });
        expect(onClick).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ source: 'agent' }));
    });

    it('reads whether a button is selected, and changes it', async () => {
        const agent = createAgent();
        const Pin = () => {
            const [on, setOn] = React.useState(false);
            return <Button text="Pin" isSelected={on} onClick={() => setOn(!on)} />;
        };
        render(<Pin />);
        const pin = () => agent.snapshot().find((c) => c.label === 'Pin');

        expect(pin().pressed).toBe(false);
        await agent.act({ steps: [{ ref: 'Pin', action: 'setPressed', args: [true] }] });
        expect(pin().pressed).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Pin' }));
        await waitFor(() => expect(pin().pressed).toBe(false));
    });

    it.each([
        ['on its own', (button) => button],
        ['inside a Tooltip', (button) => <Tooltip text="Keep at the top">{button}</Tooltip>],
    ])('gives onClick the click event when an agent selects it, %s', async (_, wrap) => {
        const agent = createAgent();
        const heard = vi.fn();
        const Pin = () => {
            const [on, setOn] = React.useState(false);
            return wrap(
                <Button
                    text="Pin"
                    data-key="pin"
                    isSelected={on}
                    onClick={(event) => {
                        event.stopPropagation();
                        heard(event.type, event.currentTarget.dataset.key);
                        setOn(!on);
                    }}
                />
            );
        };
        render(<Pin />);
        const press = (to) => agent.act({ steps: [{ ref: 'Pin', action: 'setPressed', args: [to] }] });

        expect(await press(true)).toMatchObject({ ok: true });
        expect(screen.getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'true');
        expect(heard).toHaveBeenCalledExactlyOnceWith('click', 'pin');

        // Asking for the state it already has presses nothing.
        await press(true);
        expect(heard).toHaveBeenCalledTimes(1);
        expect(await press(false)).toMatchObject({ ok: true });
        expect(screen.getByRole('button', { name: 'Pin' })).toHaveAttribute('aria-pressed', 'false');
        expect(heard).toHaveBeenCalledTimes(2);
    });

    it('keeps the caller ref on a selected button', () => {
        const ref = React.createRef();
        render(<Button ref={ref} text="Pin" isSelected />);
        expect(ref.current).toBe(screen.getByRole('button', { name: 'Pin' }));
    });
});
