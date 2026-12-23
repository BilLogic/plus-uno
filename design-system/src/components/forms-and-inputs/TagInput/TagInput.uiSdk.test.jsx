import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { heard } from '@/lib/heard';
import TagInput from './TagInput';

const OPTIONS = [
    { value: 'prep', label: 'Session prep' },
    { value: 'goals', label: 'Goals' },
    { value: 'recall', label: 'Decision recall' },
];

const entry = () => screen.getByRole('combobox');
const remove = (name) => screen.getByRole('button', { name: `Remove ${name}` });
const tag = (name) => remove(name).closest('.plus-tag');
const names = () => screen.queryAllByRole('button', { name: /^Remove / }).map((button) => button.getAttribute('aria-label').slice(7));

const setup = (props) => {
    render(<TagInput label="Topics" options={OPTIONS} defaultValue={OPTIONS} {...props} />);
    return userEvent.setup();
};

describe('TagInput, reaching the tags from the entry', () => {
    it('Left and Right move between the tags and the entry', async () => {
        const user = setup();
        await user.click(entry());
        await user.keyboard('{ArrowLeft}');
        expect(tag('Decision recall')).toHaveFocus();
        await user.keyboard('{ArrowLeft}');
        expect(tag('Goals')).toHaveFocus();
        await user.keyboard('{ArrowRight}{ArrowRight}');
        expect(entry()).toHaveFocus();
    });

    it('has no way in while the tags cannot change', async () => {
        const user = setup({ value: OPTIONS });
        await user.click(entry());
        await user.keyboard('{ArrowLeft}{Backspace}');
        expect(entry()).toHaveFocus();
        expect(screen.getByRole('list', { name: 'Selected: Topics' })).toHaveTextContent('Decision recall');
    });
});

describe('TagInput, where focus goes when a tag is removed', () => {
    it.each(['{Delete}', '{Backspace}'])('%s on a tag moves to the one before it, else the one after, else the entry', async (key) => {
        const onRemove = vi.fn();
        const user = setup({ onRemove });
        await user.click(entry());
        await user.keyboard(`{ArrowLeft}{ArrowLeft}${key}`);
        expect(names()).toEqual(['Session prep', 'Decision recall']);
        expect(onRemove).toHaveBeenCalledWith(1, OPTIONS[1]);
        expect(tag('Session prep')).toHaveFocus();
        await user.keyboard(key);
        expect(tag('Decision recall')).toHaveFocus();
        await user.keyboard(key);
        expect(names()).toEqual([]);
        expect(entry()).toHaveFocus();
    });

    it.each(['{Enter}', ' '])('"%s" on a × moves to the tag beside it, so a second press removes nothing', async (key) => {
        const user = setup();
        remove('Session prep').focus();
        await user.keyboard(key);
        expect(tag('Goals')).toHaveFocus();
        await user.keyboard(key);
        expect(names()).toEqual(['Goals', 'Decision recall']);
    });

    it('a press on a × moves to the entry, ready to type', async () => {
        const user = setup();
        await user.click(remove('Goals'));
        expect(names()).toEqual(['Session prep', 'Decision recall']);
        expect(entry()).toHaveFocus();
    });

    it('Backspace in the empty entry stays there', async () => {
        const user = setup();
        await user.click(entry());
        await user.keyboard('{Backspace}');
        expect(names()).toEqual(['Session prep', 'Goals']);
        expect(entry()).toHaveFocus();
    });

    it('removes a tag the typed text has filtered out of the list', async () => {
        const user = setup();
        await user.type(entry(), 'goa');
        await user.keyboard('{Home}{ArrowLeft}{Delete}');
        expect(names()).toEqual(['Session prep', 'Goals']);
    });

    it('removes a tag that is not among the options', async () => {
        const user = setup({ defaultValue: ['Goals', 'Mine'] });
        await user.click(entry());
        await user.keyboard('{ArrowLeft}{Delete}');
        expect(names()).toEqual(['Goals']);
    });
});

describe('TagInput, one announcement for each removal', () => {
    it.each([
        ['Backspace in the entry', '{Backspace}'],
        ['Delete on a tag', '{ArrowLeft}{Delete}'],
    ])('%s', async (_, keys) => {
        const user = setup();
        await user.click(entry());
        await user.keyboard(keys);
        await waitFor(() => expect(heard()).toBe('Decision recall removed'));
    });
});

describe('TagInput in a form', () => {
    const inForm = (props) => {
        render(
            <form data-testid="form">
                <TagInput label="Topics" name="topics" options={OPTIONS} defaultValue={OPTIONS.slice(0, 2)} {...props} />
                <button type="reset">Reset</button>
            </form>,
        );
        return { user: userEvent.setup(), sent: () => new FormData(screen.getByTestId('form')).getAll('topics') };
    };

    it('submits the picked tags, not the text being typed', async () => {
        const { user, sent } = inForm();
        await user.type(entry(), 'half');
        expect(sent()).toEqual(['prep', 'goals']);
    });

    it('submits nothing while disabled', () => {
        expect(inForm({ disabled: true }).sent()).toEqual([]);
    });

    it('goes back to its starting tags on reset', async () => {
        const { user, sent } = inForm();
        await user.click(remove('Goals'));
        await user.type(entry(), 'half');
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        await waitFor(() => expect(sent()).toEqual(['prep', 'goals']));
        expect(entry()).toHaveValue('');
    });
});

describe('TagInput, leaving the entry', () => {
    it('keeps the typed text, and ui-sdk has nothing to warn about', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        try {
            const user = setup({ defaultValue: [] });
            await user.type(entry(), 'goa');
            await user.tab();
            expect(entry()).toHaveValue('goa');
            await waitFor(() => expect(entry()).toHaveAttribute('aria-expanded', 'false'));
            expect(warn).not.toHaveBeenCalled();
        } finally {
            warn.mockRestore();
        }
    });

    it('stays closed when focus comes and goes at once', async () => {
        render(<><TagInput label="Topics" options={OPTIONS} /><button type="button">Next</button></>);
        await act(async () => {
            entry().focus();
            screen.getByRole('button', { name: 'Next' }).focus();
        });
        expect(entry()).toHaveAttribute('aria-expanded', 'false');
    });
});

describe('TagInput, a tag that saves', () => {
    it('keeps focus on the tag when its save finishes', async () => {
        let save;
        const onValueChange = vi.fn();
        const user = setup({ defaultValue: [], onValueChange, onCreate: () => new Promise((resolve) => { save = resolve; }) });
        await user.type(entry(), 'Ratios{Enter}');
        await user.keyboard('{ArrowLeft}');
        expect(tag('Ratios')).toHaveFocus();
        await act(async () => save('topic-42'));
        expect(onValueChange.mock.lastCall[0][0].value).toBe('topic-42');
        expect(tag('Ratios')).toHaveFocus();
    });
});
