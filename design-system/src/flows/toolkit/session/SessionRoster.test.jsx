import React from 'react';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { PRE_SESSION_ROSTER, ROSTER_OUTCOMES, WALK_IN, WORKING_RECORDED } from '../fixtures.js';
import SessionFlow from './SessionFlow.jsx';
import useSessionView from './useSessionView.js';

/**
 * Name and roster changes in the session view: the pop-up's More menu, the
 * preferred name edited in place, a roster change reported to the
 * supervisor, the walk-in prompt and the next session's outcomes, and what
 * Reflect's wrap-up lists of them.
 */
afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

const title = (name) => screen.findByRole('heading', { level: 1, name });
const open = async (user, name) => {
    await user.click(screen.getByRole('button', { name: `Notes and goals, ${name}` }));
    return screen.findByRole('dialog', { name });
};
const more = async (user, dialog) => {
    await user.click(within(dialog).getByRole('button', { name: 'More' }));
    return screen.findAllByRole('menuitem');
};

const renderWorking = (props = {}) => render(
    <div style={{ blockSize: '100vh' }}>
        <SessionFlow initialStage="work-with-students" initialRecorded={WORKING_RECORDED} {...props} />
    </div>
);

const SESSION_ID = 'lincoln-middle-nov-18';
/** Renders the view on a store the test can read, as a host keeps it. */
const renderWithStore = (props = {}) => {
    const held = {};
    const Host = () => {
        held.view = useSessionView({ [SESSION_ID]: { stage: 'work-with-students', recorded: WORKING_RECORDED } });
        return <div style={{ blockSize: '100vh' }}><SessionFlow view={held.view} {...props} /></div>;
    };
    render(<Host />);
    return () => held.view.stateOf(SESSION_ID);
};
const openReport = async (user, name) => {
    const dialog = await open(user, name);
    await user.click((await more(user, dialog))[1]);
    return screen.getByRole('dialog', { name: `Report a roster change: ${name}` });
};
const editName = async (user, name) => {
    const dialog = await open(user, name);
    await user.click((await more(user, dialog))[0]);
    return dialog;
};

describe('Flows › Toolkit › Session view › Roster changes', () => {
    it('lists Edit preferred name and Report a roster change in the pop-up’s More menu', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        const items = await more(user, dialog);
        expect(items.map((item) => item.textContent)).toEqual(['Edit preferred name', 'Report a roster change', 'Report goal data']);
    });

    it('Escape closes the open More menu and leaves the pop-up open', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await more(user, dialog);
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('menuitem')).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
    });

    it('edits the preferred name in place, saying the legal name doesn’t change, and Save and Cancel', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        expect(field).toHaveValue('Iris');
        expect(field).toHaveFocus();
        expect(field).toHaveAccessibleDescription('Their legal name doesn’t change.');
        expect(within(dialog).getByRole('button', { name: 'Save' })).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
        expect(screen.getAllByRole('dialog'), 'still one Modal').toHaveLength(1);
    });

    it('Cancel and Escape leave the editor without closing the pop-up or changing the name', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        await user.type(within(dialog).getByRole('textbox', { name: 'Preferred name' }), 'zzy');
        await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
        expect(within(dialog).queryByRole('textbox', { name: 'Preferred name' })).toBeNull();
        expect(within(dialog).getByRole('button', { name: 'More' })).toHaveFocus();

        await user.click((await more(user, dialog))[0]);
        await user.keyboard('{Escape}');
        expect(within(dialog).queryByRole('textbox', { name: 'Preferred name' })).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
    });

    it('saves the preferred name everywhere in the view, with a Flag that offers Undo', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy');
        await user.click(within(dialog).getByRole('button', { name: 'Save' }));

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('button', { name: 'Notes and goals, Izzy Calloway' })).toHaveFocus();
        expect(screen.getByRole('row', { name: /Izzy Calloway/ })).toBeInTheDocument();
        const flag = screen.getByText('Preferred name saved').closest('.plus-flag');
        expect(flag).toHaveTextContent('Iris shows as Izzy everywhere tutors see them.');

        // The pop-up names her by it too, and nothing says what her legal name is.
        const again = await open(user, 'Izzy Calloway');
        await user.click((await more(user, again))[0]);
        expect(within(again).getByRole('textbox', { name: 'Preferred name' })).toHaveValue('Izzy');
        expect(within(again).getByRole('textbox', { name: 'Preferred name' })).toHaveAccessibleDescription('Their legal name doesn’t change.');
        expect(again).not.toHaveTextContent('Iris');

        // A second change names her by the first one.
        const next = within(again).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(next);
        await user.type(next, 'Zee');
        await user.click(within(again).getByRole('button', { name: 'Save' }));
        expect(screen.getByText('Preferred name saved').closest('.plus-flag')).toHaveTextContent('Izzy shows as Zee everywhere tutors see them.');
    });

    it('Report a roster change turns the open Modal into the report, and Not now turns it back', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);

        expect(screen.getAllByRole('dialog'), 'still one Modal').toHaveLength(1);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        expect(report).toHaveAccessibleDescription('Goes to Sam R. to approve. Lena stays on this roster until then.');
        const group = within(report).getByRole('radiogroup', { name: 'What changed?' });
        for (const name of ['Moved to another class', 'Left the school', 'Same student as another record', 'Something else']) {
            expect(within(group).getByRole('radio', { name })).toBeInTheDocument();
        }
        expect(within(group).getAllByRole('radio')).toHaveLength(4);
        await waitFor(() => expect(within(group).getAllByRole('radio')[0]).toHaveFocus());
        expect(within(group).getAllByRole('radio')[0], 'the group keeps its tab stop').toHaveAttribute('tabindex', '0');
        expect(within(report).getByRole('textbox', { name: /Anything to add\?/ })).toBeInTheDocument();
        expect(within(report).queryByRole('button', { name: 'Go back' })).toBeNull();
        expect(within(report).queryByRole('button', { name: 'Cancel' })).toBeNull();
        expect(within(report).queryByRole('tab')).toBeNull();

        await user.click(within(report).getByRole('button', { name: 'Not now' }));
        const back = screen.getByRole('dialog', { name: 'Lena Duarte' });
        expect(within(back).getByRole('tab', { name: 'Tips and notes' })).toBeInTheDocument();
        expect(within(back).getByRole('button', { name: 'More' })).toHaveFocus();
    });

    it('sends a move to the supervisor: the pop-up closes, a Flag confirms and the row is tagged Move pending', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await user.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await user.type(within(report).getByRole('textbox', { name: /Anything to add\?/ }), 'Her schedule changed this week.');
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));

        expect(screen.queryByRole('dialog')).toBeNull();
        expect(screen.getByRole('button', { name: 'Notes and goals, Lena Duarte' })).toHaveFocus();
        const flag = screen.getByText('Sent to Sam R.').closest('.plus-flag');
        expect(flag).toHaveTextContent("Lena stays on this roster until it's approved.");
        const row = screen.getByRole('row', { name: /Lena Duarte/ });
        const tag = within(row).getByText('Move pending');
        expect(tag.closest('.plus-status')).toHaveClass('plus-status--warning');
        expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription("Sent to Sam R. at 3:52 PM. Lena stays here until it's approved.");
    }, 15000);

    it('asks which class under Moved to another class, inside the choice it follows', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const report = await openReport(user, 'Lena Duarte');
        const group = within(report).getByRole('radiogroup', { name: 'What changed?' });
        expect(within(report).queryByRole('textbox', { name: 'Which class now?' })).toBeNull();
        await user.click(within(group).getByRole('radio', { name: 'Moved to another class' }));
        expect(within(group).getByRole('textbox', { name: 'Which class now?' })).toBeInTheDocument();
    });

    it('does not offer Report a roster change again while one is pending for the student', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const report = await openReport(user, 'Lena Duarte');
        await user.click(within(report).getByRole('radio', { name: 'Left the school' }));
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        const again = await open(user, 'Lena Duarte');
        const items = await more(user, again);
        expect(items.map((item) => item.textContent)).toEqual(['Edit preferred name', 'Report goal data']);
    });

    it('Not now keeps the draft, and so does closing the pop-up', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        let report = await openReport(user, 'Lena Duarte');
        await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await user.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await user.click(within(report).getByRole('button', { name: 'Not now' }));

        const back = screen.getByRole('dialog', { name: 'Lena Duarte' });
        await user.click((await more(user, back))[1]);
        report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        expect(within(report).getByRole('radio', { name: 'Moved to another class' })).toHaveAttribute('aria-checked', 'true');
        expect(within(report).getByRole('textbox', { name: 'Which class now?' })).toHaveValue("Mr. Osei's class");

        await user.click(within(report).getByRole('button', { name: 'Close' }));
        report = await openReport(user, 'Lena Duarte');
        expect(within(report).getByRole('radio', { name: 'Moved to another class' })).toHaveAttribute('aria-checked', 'true');
        expect(within(report).getByRole('textbox', { name: 'Which class now?' })).toHaveValue("Mr. Osei's class");
    });

    it('sends only the answers that belong to the change picked', async () => {
        const user = userEvent.setup();
        const state = renderWithStore();
        await title('Work with students');
        const report = await openReport(user, 'Lena Duarte');
        await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await user.type(within(report).getByRole('textbox', { name: 'Which class now?' }), "Mr. Osei's class");
        await user.click(within(report).getByRole('radio', { name: 'Left the school' }));
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        expect(state().reports['lena-duarte']).toEqual({ change: 'left', detail: '', match: null, note: '', at: '3:52 PM' });
    });

    it('asks which record for the same student, from the school’s own students, and tags the one picked', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await user.click(within(report).getByRole('radio', { name: 'Same student as another record' }));
        expect(report).toHaveAccessibleDescription('Goes to Sam R. to approve. Only Lincoln Middle students show here.');
        const matcher = within(report).getByRole('radiogroup', { name: 'Which record?' });
        const records = within(matcher).getAllByRole('radio');
        expect(records).toHaveLength(2);
        expect(records[0]).toHaveAccessibleName('Lena Duarte Grade 7 · Mr. Osei · last seen Nov 12');
        expect(within(matcher).queryByText('Selected')).toBeNull();
        await user.click(records[0]);
        expect(within(matcher).getByText('Selected')).toBeInTheDocument();
        expect(within(report).queryByRole('textbox', { name: 'Which class now?' })).toBeNull();
        // The matcher sits under its choice, inside the group, and the arrow keys still move between the four choices.
        const group = within(report).getByRole('radiogroup', { name: 'What changed?' });
        expect(group).toContainElement(matcher);
        within(group).getByRole('radio', { name: 'Same student as another record' }).focus();
        await user.keyboard('{ArrowDown}');
        expect(within(group).getByRole('radio', { name: 'Something else' })).toHaveFocus();
    });

    it('moves focus to the records when Send is pressed with no record picked', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const report = await openReport(user, 'Lena Duarte');
        await user.click(within(report).getByRole('radio', { name: 'Same student as another record' }));
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        const matcher = within(report).getByRole('radiogroup', { name: 'Which record?' });
        expect(within(matcher).getAllByRole('radio')[0]).toHaveFocus();
        expect(within(report).getByText('Pick the record')).toBeInTheDocument();
        expect(screen.queryByText('Sent to Sam R.')).toBeNull();
    });

    it('keeps the report open and marks what is missing when Send has nothing to send', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Lena Duarte');
        await user.click((await more(user, dialog))[1]);
        const report = screen.getByRole('dialog', { name: 'Report a roster change: Lena Duarte' });
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        expect(within(report).getByText('Pick what changed')).toBeInTheDocument();
        expect(within(report).getAllByRole('radio')[0]).toHaveFocus();

        await user.click(within(report).getByRole('radio', { name: 'Moved to another class' }));
        await user.click(within(report).getByRole('button', { name: 'Send to Sam R.' }));
        expect(within(report).getByRole('textbox', { name: 'Which class now?' })).toHaveFocus();
        expect(within(report).getByText('Add the class')).toBeInTheDocument();
        expect(screen.queryByText('Sent to Sam R.')).toBeNull();
    });

    it('tags a walk-in Added today and asks whether this is their usual class; an answer sends the prompt away', async () => {
        const user = userEvent.setup();
        const state = renderWithStore({ walkIns: [WALK_IN] });
        await title('Work with students');
        const row = screen.getByRole('row', { name: /Ana Silva/ });
        const tag = within(row).getByText('Added today');
        expect(tag.closest('.plus-status')).toHaveClass('plus-status--info');
        expect(tag.closest('[tabindex="0"]')).toHaveAccessibleDescription('Jordan added Ana at 3:41 PM. Ana stays on this roster.');

        const prompt = screen.getByRole('heading', { name: "Is this Ana's usual class?" }).closest('[role="alert"]');
        expect(prompt).toHaveTextContent("Helps your supervisor keep Ms. Whitaker's roster right.");
        const answers = within(prompt).getByRole('group', { name: "Is this Ana's usual class?" });
        expect(within(answers).getAllByRole('button').map((b) => b.textContent)).toEqual([
            'Yes, usual class', 'Only visiting today', 'Not sure',
        ]);

        // Each answer is its own tab stop and sends on one press.
        within(row).getByRole('button', { name: 'Notes and goals, Ana Silva' }).focus();
        await user.tab();
        await user.tab();
        await user.tab();
        expect(within(answers).getByRole('button', { name: 'Not sure' })).toHaveFocus();
        await user.keyboard('{Enter}');
        expect(state().walkIns['ana-silva']).toBe('Not sure');
        expect(screen.queryByRole('heading', { name: "Is this Ana's usual class?" })).toBeNull();
        expect(within(screen.getByRole('row', { name: /Ana Silva/ })).getByText('Added today').closest('[tabindex="0"]')).toHaveFocus();
    });

    it('shows last session’s outcomes above Students, each dismissed on its own', async () => {
        const user = userEvent.setup();
        renderWorking({ roster: PRE_SESSION_ROSTER.filter((s) => s.id !== 'lena-duarte'), outcomes: ROSTER_OUTCOMES });
        await title('Work with students');
        const approved = screen.getByText("Sam R. approved: Lena Duarte moved to Mr. Osei's class.").closest('[role="alert"]');
        expect(approved).toHaveClass('success');
        const declined = screen.getByText('Sam R. declined your request for Wren Haddad: "The schedule change starts in January."').closest('[role="alert"]');
        expect(declined).toHaveClass('warning');
        expect(screen.queryByRole('row', { name: /Lena Duarte/ })).toBeNull();

        // Dismissed, focus goes to the next message, then to the page's title once none is left.
        await user.click(within(approved).getByRole('button', { name: 'Dismiss message' }));
        await waitFor(() => expect(screen.queryByText(/Sam R. approved/)).toBeNull());
        const left = screen.getByText(/Sam R. declined/).closest('[role="alert"]');
        await waitFor(() => expect(within(left).getByRole('button', { name: 'Dismiss message' })).toHaveFocus());
        await user.keyboard('{Enter}');
        await waitFor(() => expect(screen.queryByText(/Sam R. declined/)).toBeNull());
        await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Work with students' })).toHaveFocus());
    });

    it('lists the session’s roster changes in Reflect’s wrap-up', async () => {
        const Host = () => {
            const view = useSessionView({
                'lincoln-middle-nov-18': {
                    stage: 'reflect',
                    recorded: WORKING_RECORDED,
                    draft: { screen: 'wrap-up' },
                    names: { 'iris-calloway': { name: 'Izzy', was: 'Iris', at: '3:44 PM' } },
                    reports: { 'lena-duarte': { change: 'moved', detail: "Mr. Osei's class", match: null, note: '', at: '3:52 PM' } },
                },
            });
            return <div style={{ blockSize: '100vh' }}><SessionFlow view={view} /></div>;
        };
        const user = userEvent.setup();
        render(<Host />);
        await user.click(await screen.findByRole('button', { name: /Roster changes you sent/ }));
        const rows = within(screen.getByRole('list', { name: 'Roster changes' })).getAllByRole('listitem');
        expect(rows.map((r) => r.textContent)).toEqual([
            expect.stringContaining("Lena DuarteMove to Mr. Osei's class · sent 3:52 PMPending"),
            expect.stringContaining('Izzy CallowayPreferred name changed · 3:44 PMSaved'),
        ]);
    });

    it('names the student by the preferred name in the goal check-in and in Reflect', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy{Enter}');
        await open(user, 'Izzy Calloway');
        await user.click(screen.getByRole('button', { name: 'Start goal check-in' }));
        expect(screen.getByRole('dialog', { name: 'Izzy C.' })).toBeInTheDocument();
        await user.keyboard('{Escape}');
        await user.keyboard('{Escape}');

        await user.click(screen.getByRole('button', { name: 'Next: Reflect' }));
        await title(/Session information/);
        expect(screen.getAllByText('Izzy Calloway').length).toBeGreaterThan(0);
        expect(screen.queryByText('Iris Calloway')).toBeNull();
    });

    it('Undo on the Flag puts the name back', async () => {
        const user = userEvent.setup();
        renderWorking();
        await title('Work with students');
        const dialog = await open(user, 'Iris Calloway');
        await user.click((await more(user, dialog))[0]);
        const field = within(dialog).getByRole('textbox', { name: 'Preferred name' });
        await user.clear(field);
        await user.type(field, 'Izzy{Enter}');
        await user.click(screen.getByRole('button', { name: 'Undo' }));
        expect(screen.getByRole('button', { name: 'Notes and goals, Iris Calloway' })).toHaveFocus();
        expect(screen.queryByText('Preferred name saved')).toBeNull();
    });

    it('Save with the name emptied or unchanged acts as Cancel: no Flag, no change', async () => {
        const user = userEvent.setup();
        const state = renderWithStore();
        await title('Work with students');
        let dialog = await editName(user, 'Iris Calloway');
        await user.click(within(dialog).getByRole('button', { name: 'Save' }));
        expect(within(dialog).queryByRole('textbox', { name: 'Preferred name' })).toBeNull();
        expect(screen.getByRole('dialog', { name: 'Iris Calloway' })).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: 'More' })).toHaveFocus();

        dialog = screen.getByRole('dialog', { name: 'Iris Calloway' });
        await user.click((await more(user, dialog))[0]);
        await user.clear(within(dialog).getByRole('textbox', { name: 'Preferred name' }));
        await user.keyboard('{Enter}');
        expect(within(dialog).queryByRole('textbox', { name: 'Preferred name' })).toBeNull();
        expect(screen.queryByText('Preferred name saved')).toBeNull();
        expect(state().names).toEqual({});
    });
});
