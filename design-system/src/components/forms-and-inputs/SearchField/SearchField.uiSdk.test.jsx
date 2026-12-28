import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { Modal } from '@/components';
import SearchField from './SearchField';

/** What SearchField gets from ui-sdk: loading after a pause, Escape, leaving the panel, and form reset. */

const field = () => screen.getByPlaceholderText('Search students');
const panel = () => screen.queryByRole('listbox', { name: 'Suggestions' });
const tick = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const SCOPES = [{ value: 'math', label: 'Math' }];

describe('SearchField, loading', () => {
    it('aborts the request a newer text replaces, and the last one when the field goes away', async () => {
        const user = userEvent.setup();
        const signals = {};
        const loadResults = vi.fn((text, { signal }) => { signals[text] = signal; return new Promise(() => {}); });
        const { unmount } = render(<SearchField placeholder="Search students" loadResults={loadResults} />);
        await waitFor(() => expect(signals['']).toBeInstanceOf(AbortSignal));
        await user.type(field(), 'a');
        await waitFor(() => expect(signals.a).toBeDefined(), { timeout: 2000 });
        expect(signals[''].aborted).toBe(true);
        expect(signals.a.aborted).toBe(false);
        unmount();
        await waitFor(() => expect(signals.a.aborted).toBe(true));
    });

    it('waits for an input method to finish the word', async () => {
        const loadResults = vi.fn(async () => ({ results: [], total: 0 }));
        render(<SearchField placeholder="Search students" mode="focused" loadResults={loadResults} />);
        await waitFor(() => expect(loadResults).toHaveBeenCalledTimes(1));
        field().focus();
        fireEvent.compositionStart(field());
        fireEvent.input(field(), { target: { value: 'に' }, data: 'に', isComposing: true, inputType: 'insertCompositionText' });
        await tick(400);
        expect(loadResults).toHaveBeenCalledTimes(1);
        fireEvent.input(field(), { target: { value: '日本' }, data: '日本', isComposing: true, inputType: 'insertCompositionText' });
        fireEvent.compositionEnd(field(), { data: '日本' });
        await waitFor(() => expect(loadResults).toHaveBeenLastCalledWith('日本', expect.anything()), { timeout: 2000 });
        expect(loadResults).toHaveBeenCalledTimes(2);
    });

    it('asks at once for a new scope, and drops the answer for the old one', async () => {
        const answers = [];
        const loadResults = vi.fn((text, options) => new Promise((resolve) => { answers.push({ options, resolve }); }));
        const onResults = vi.fn();
        const props = { placeholder: 'Search students', scopes: SCOPES, loadResults, onResults };
        const { rerender } = render(<SearchField {...props} scope="all" />);
        await waitFor(() => expect(loadResults).toHaveBeenCalledTimes(1));
        rerender(<SearchField {...props} scope="math" />);
        await waitFor(() => expect(loadResults).toHaveBeenCalledTimes(2), { timeout: 150 });
        expect(answers[1].options.scope).toBe('math');
        answers[1].resolve({ results: ['new'], total: 1 });
        answers[0].resolve({ results: ['old'], total: 1 });
        await waitFor(() => expect(onResults).toHaveBeenCalledWith({ results: ['new'], total: 1 }));
        await tick(20);
        expect(onResults).toHaveBeenCalledTimes(1);
    });

    it('shows the spinner only while a request runs, not during the pause in typing', async () => {
        const user = userEvent.setup();
        render(<SearchField placeholder="Search students" loadResults={async () => ({ results: [], total: 0 })} />);
        await tick(50);
        await user.type(field(), 'a');
        await tick(100);
        expect(screen.queryByText('Searching')).toBeNull();
    });

    it('asks once at first in StrictMode', async () => {
        const loadResults = vi.fn(async () => ({ results: [], total: 0 }));
        render(<React.StrictMode><SearchField placeholder="Search students" loadResults={loadResults} /></React.StrictMode>);
        await tick(400);
        expect(loadResults).toHaveBeenCalledTimes(1);
    });
});

describe('SearchField, Escape order', () => {
    it.each([
        ['focused', { mode: 'focused', recent: ['Ada'] }],
        ['suggestions', { suggestions: ['Ada', 'Alan'] }],
    ])('closes the panel, then clears the text, then closes the Modal: %s', async (_, props) => {
        const user = userEvent.setup();
        const onClose = vi.fn();
        render(<Modal open onOpenChange={onClose} title="Find student"><SearchField placeholder="Search students" {...props} /></Modal>);
        await user.type(field(), 'a');
        await waitFor(() => expect(panel()).toBeInTheDocument());
        await user.keyboard('{Escape}');
        await waitFor(() => expect(panel()).toBeNull());
        expect(field()).toHaveValue('a');
        await user.keyboard('{Escape}');
        expect(field()).toHaveValue('');
        expect(onClose).not.toHaveBeenCalled();
        // Clearing leaves the field focused, which in `focused` mode shows recent searches again.
        if (panel()) await user.keyboard('{Escape}');
        await waitFor(() => expect(panel()).toBeNull());
        expect(onClose).not.toHaveBeenCalled();
        await user.keyboard('{Escape}');
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});

describe('SearchField, leaving the panel', () => {
    it.each([
        ['focused', { mode: 'focused' }],
        ['suggestions', { suggestions: ['Ada', 'Alan'] }],
    ])('closes it when Tab or a press goes elsewhere: %s', async (_, props) => {
        const user = userEvent.setup();
        render(<><SearchField placeholder="Search students" {...props} /><button type="button">After</button></>);
        await user.type(field(), 'a');
        await waitFor(() => expect(panel()).toBeInTheDocument());
        await user.click(screen.getByRole('button', { name: 'After' }));
        await waitFor(() => expect(panel()).toBeNull());
        await user.type(field(), 'l');
        await waitFor(() => expect(panel()).toBeInTheDocument());
        await user.tab();
        await waitFor(() => expect(panel()).toBeNull());
    });
});

describe('SearchField, form reset', () => {
    it.each([
        ['active', {}],
        ['suggestions', { suggestions: ['Ada', 'Alan'] }],
    ])('goes back to its starting text and reports it: %s', async (_, props) => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<form data-testid="form"><SearchField placeholder="Search students" name="q" defaultValue="ad" onValueChange={onValueChange} {...props} /><button type="reset">Reset</button></form>);
        await user.type(field(), 'a');
        expect(field()).toHaveValue('ada');
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        await waitFor(() => expect(onValueChange).toHaveBeenLastCalledWith('ad', expect.anything()));
        expect(field()).toHaveValue('ad');
        expect(new FormData(screen.getByTestId('form')).get('q')).toBe('ad');
    });

    it('leaves text the page holds alone', async () => {
        const user = userEvent.setup();
        const Held = () => {
            const [text, setText] = useState('ada');
            return <form><SearchField placeholder="Search students" value={text} onValueChange={setText} /><button type="reset">Reset</button></form>;
        };
        render(<Held />);
        await user.click(screen.getByRole('button', { name: 'Reset' }));
        await tick(20);
        expect(field()).toHaveValue('ada');
    });
});
