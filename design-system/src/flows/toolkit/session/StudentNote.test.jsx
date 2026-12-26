import React, { useState } from 'react';
import { act, cleanup, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Button } from '@/components';

import { REFLECTION_SESSION, WORKING_RECORDED } from '../fixtures.js';
import { SUBMITTED_REFLECTION_ANSWERS } from '../reflection/ReflectionFlow.fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import useSessionView from './useSessionView.js';

/**
 * The student pop-up in the session view: Notes and goals opens it on the
 * row's student, closing hands focus back to that row, and Today's note is
 * kept with the session, per student, and arrives in Reflect as that
 * student's Session note.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

/** A host that keeps the sessions, as the app does, and shows Open session while the view is closed. */
const Host = ({ initial, ...props }) => {
    const view = useSessionView(initial);
    const [open, setOpen] = useState(true);
    return open
        ? <SessionFlow view={view} onLeave={() => setOpen(false)} {...props} />
        : <Button text="Open session" onClick={() => setOpen(true)} />;
};

const renderHost = (props = {}) => render(<div style={{ blockSize: '100vh' }}><Host {...props} /></div>);
const atWork = { [REFLECTION_SESSION.id]: { stage: 'work-with-students', recorded: WORKING_RECORDED } };

const nav = () => screen.getByRole('navigation', { name: 'Main' });
const stage = (name) => within(within(nav()).getByRole('list', { name: 'Session stages' }))
    .getByRole('button', { name: new RegExp(`^${name}`) });
const footer = () => screen.getByRole('group', { name: 'Session stages' });
const title = (name) => screen.findByRole('heading', { level: 1, name });
const rowAction = (name) => screen.getByRole('button', { name: `Notes and goals, ${name}` });
const popup = (name) => screen.findByRole('dialog', { name });
const noteField = (dialog) => within(dialog).getByRole('textbox', { name: 'Today’s note' });
const switchTo = async (user, name) => {
    await user.click(within(nav()).getByRole('button', { name: /^Switch session/ }));
    await user.click(await screen.findByRole('menuitem', { name }));
};
/** Closes the pop-up and waits for the page behind it to come back. */
const closePopup = async (user, dialog) => {
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
};

describe('Flows › Toolkit › Session view › Student pop-up', () => {
    it('opens one pop-up on the row\'s student, makes the page behind it inert, and Close hands focus back to the row', async () => {
        const user = userEvent.setup();
        const onOpenStudent = vi.fn();
        renderHost({ initial: atWork, onOpenStudent });
        await title('Work with students');
        await user.click(rowAction('Tobias Kerr'));
        const dialog = await popup('Tobias Kerr');
        expect(screen.getAllByRole('dialog')).toHaveLength(1);
        expect(within(dialog).getByText('Check due')).toBeInTheDocument();
        expect(onOpenStudent).toHaveBeenCalledWith(expect.objectContaining({ id: 'tobias-kerr' }));
        expect(noteField(dialog)).toHaveFocus();
        expect(screen.getByRole('navigation', { name: 'Main', hidden: true }).closest('[inert]'), 'the page behind is inert').not.toBeNull();
        expect(dialog.closest('[inert]')).toBeNull();

        await closePopup(user, dialog);
        expect(rowAction('Tobias Kerr')).toHaveFocus();
        expect(nav().closest('[inert]')).toBeNull();
    });

    it('hands focus back to the row after Escape', async () => {
        const user = userEvent.setup();
        renderHost({ initial: atWork });
        await title('Work with students');
        await user.click(rowAction('Iris Calloway'));
        await popup('Iris Calloway');
        await user.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(rowAction('Iris Calloway')).toHaveFocus();
    });

    it('keeps Today’s note per student across closing, stages, sessions and Save and exit', async () => {
        const user = userEvent.setup({ delay: null });
        renderHost({ initial: atWork });
        await title('Work with students');
        await user.click(rowAction('Iris Calloway'));
        await user.type(noteField(await popup('Iris Calloway')), 'Quiet during word problems.');
        await closePopup(user, screen.getByRole('dialog'));

        await user.click(rowAction('Mateo Brandt'));
        expect(noteField(await popup('Mateo Brandt')), 'each student has their own note').toHaveValue('');
        await closePopup(user, screen.getByRole('dialog'));

        await user.click(within(footer()).getByRole('button', { name: 'Back: Get ready' }));
        await title('Get ready');
        await switchTo(user, '2:15 PM · Mr. Okafor');
        await title('Get ready');
        await switchTo(user, '3:30 PM · Ms. Whitaker');
        await title('Get ready');
        await user.click(within(footer()).getByRole('button', { name: 'Save and exit' }));
        await user.click(screen.getByRole('button', { name: 'Open session' }));
        await title('Get ready');
        await user.click(stage('Work with students'));
        await title('Work with students');
        await user.click(rowAction('Iris Calloway'));
        expect(noteField(await popup('Iris Calloway'))).toHaveValue('Quiet during word problems.');
    }, 15000);

    it('carries Today’s note into Reflect as that student’s Session note, and only what was written there', async () => {
        const user = userEvent.setup({ delay: null });
        renderHost({
            initial: { [REFLECTION_SESSION.id]: { ...atWork[REFLECTION_SESSION.id], draft: { screen: 'students' } } },
        });
        await title('Work with students');
        await user.click(rowAction('Iris Calloway'));
        await user.type(noteField(await popup('Iris Calloway')), 'Quiet during word problems.');
        await closePopup(user, screen.getByRole('dialog'));

        await user.click(stage('Reflect'));
        await title('How did each student do?');
        const iris = within(await screen.findByRole('region', { name: /^Iris Calloway/ }));
        expect(iris.getByRole('textbox', { name: /Session note/ })).toHaveValue('Quiet during word problems.');

        // A change made in Reflect is the same note: the pop-up shows it.
        await user.type(iris.getByRole('textbox', { name: /Session note/ }), ' Needed the first step read out loud.');
        await user.click(stage('Work with students'));
        await title('Work with students');
        await user.click(rowAction('Iris Calloway'));
        expect(noteField(await popup('Iris Calloway'))).toHaveValue('Quiet during word problems. Needed the first step read out loud.');
    }, 15000);

    it('saves through onSaveNote with the student\'s id', async () => {
        const user = userEvent.setup({ delay: null });
        const onSaveNote = vi.fn(() => Promise.resolve());
        renderHost({ initial: atWork, onSaveNote });
        await title('Work with students');
        await user.click(rowAction('Wren Haddad'));
        await user.type(noteField(await popup('Wren Haddad')), 'New today.');
        await waitFor(() => expect(onSaveNote).toHaveBeenCalledWith('wren-haddad', 'New today.'));
        expect(await screen.findByText('Saved')).toBeInTheDocument();
    });
});

describe('Flows › Toolkit › Session view › Sharing a note', () => {
    it('posts the polished note under the tutor’s name once the reflection is submitted', async () => {
        const user = userEvent.setup();
        const draft = { screen: 'wrap-up', answers: SUBMITTED_REFLECTION_ANSWERS };
        const Probe = () => {
            const view = useSessionView({ [REFLECTION_SESSION.id]: { stage: 'reflect', recorded: { ...WORKING_RECORDED, 'wren-haddad': { attendance: 'Present', engagement: 'Fully engaged' } }, draft, notes: { 'iris-calloway': REFLECTION_SESSION.students[0].note.text } } });
            return (
                <>
                    <SessionFlow view={view} initialStage="reflect" />
                    <output>{JSON.stringify(view.postedNotes('iris-calloway'))}</output>
                </>
            );
        };
        render(<Probe />);
        const shown = (await screen.findByTestId('shared-notes-section')).querySelector('[data-shared-note="iris-calloway"] p').textContent;
        expect(document.querySelector('output').textContent, 'nothing is shared before Submit').toBe('[]');
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        await waitFor(() => expect(document.querySelector('output').textContent).toContain(JSON.stringify(shown).slice(1, -1)));
    });
});

describe('Flows › Toolkit › Session view › Only what Wrap-up listed is shared', () => {
    const rough = REFLECTION_SESSION.students[0].note.text;
    const posted = () => JSON.parse(document.querySelector('output').textContent);
    const Probe = ({ recorded, notes }) => {
        const draft = { screen: 'wrap-up', answers: SUBMITTED_REFLECTION_ANSWERS };
        const view = useSessionView({ [REFLECTION_SESSION.id]: { stage: 'reflect', recorded, draft, notes } });
        return (
            <>
                <SessionFlow view={view} initialStage="reflect" />
                <output>{JSON.stringify(view.postedNotes('iris-calloway'))}</output>
            </>
        );
    };

    it('lists the note of a student marked Absent, and posts it as listed, never raw', async () => {
        const user = userEvent.setup();
        const absent = { ...WORKING_RECORDED, 'iris-calloway': { attendance: 'Absent' }, 'wren-haddad': { attendance: 'Present', engagement: 'Fully engaged' } };
        render(<Probe recorded={absent} notes={{ 'iris-calloway': rough }} />);
        const listed = (await screen.findByTestId('shared-notes-section')).querySelector('[data-shared-note="iris-calloway"] p').textContent;
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        await waitFor(() => expect(posted().map((n) => n.text)).toEqual([listed]));
    });

    it('posts no note for a report of a session that did not happen', () => {
        const { result } = renderHook(() => useSessionView());
        act(() => result.current.saveNote(REFLECTION_SESSION.id, 'iris-calloway', rough));
        // The report's answers hold no Students step, so there is no list to post from.
        act(() => result.current.markReflected(REFLECTION_SESSION.id, undefined));
        expect(result.current.postedNotes('iris-calloway')).toEqual([]);
    });
});
