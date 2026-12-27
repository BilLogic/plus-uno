import React from 'react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen } from '@testing-library/react';

import { REFLECTION_SESSION } from '../fixtures.js';
import { sharedNotesOf, withSharedNotes } from './sharedNotes.js';
import { WrapUpScreen } from './WrapUpStep.jsx';
import { DOUBLE_PRESS_MS } from '@/lib/onePress';
import ReflectionFlow from './ReflectionFlow.jsx';
import { SUBMITTED_REFLECTION_ANSWERS } from './ReflectionFlow.fixtures.js';

const session = REFLECTION_SESSION;
const IRIS = 'iris-calloway';
const rough = session.students.find((s) => s.id === IRIS).note.text;
const irisIn = (answers) => sharedNotesOf(answers, session).find((n) => n.student.id === IRIS);

describe('shared notes', () => {
    it('polishes a rough note and keeps the tutor’s choice about it', () => {
        expect(irisIn({}).text).toContain('Iris quiet in word problems.');
        expect(irisIn({ 'wrap-up': { notes: { [IRIS]: { from: rough, use: 'mine' } } } }).text).toBe(rough);
    });

    it('drops a choice made about a note since rewritten', () => {
        const answers = { students: { notes: { [IRIS]: 'New note.' } }, 'wrap-up': { notes: { [IRIS]: { from: rough, use: 'mine' } } } };
        expect(irisIn(answers)).toMatchObject({ using: 'polished', text: 'New note.' });
    });

    it('leaves a note the tutor went through with Tidy up as they left it', () => {
        expect(irisIn({ students: { tidied: { [IRIS]: rough } } }).text).toBe(rough);
    });

    it('lists no blank note', () => {
        const names = sharedNotesOf({ students: { notes: { [IRIS]: '  ' } } }, session).map((n) => n.student.firstName);
        expect(names).not.toContain('Iris');
        expect(names.length).toBeGreaterThan(0);
    });

    it('lists an absent student’s note too, so it is never shared unseen', () => {
        const answers = { students: { notes: { 'lena-duarte': 'mum said flu' } } };
        expect(sharedNotesOf(answers, session).map((n) => n.student.id)).toContain('lena-duarte');
    });

    it('keeps the tutor’s own words beside what is shared', () => {
        const { students } = withSharedNotes({ students: { notes: { [IRIS]: rough } } }, session);
        expect(students.notes[IRIS]).toBe(rough);
        expect(students.shared[IRIS]).toBe(irisIn({}).text);
    });

    it('shows the polished note on Wrap-up, with a way back to the tutor’s words', () => {
        const Host = () => {
            const [answers, setAnswers] = React.useState({});
            return <WrapUpScreen session={session} answers={answers} onAnswersChange={setAnswers} flowAnswers={{}} />;
        };
        render(<Host />);
        expect(screen.getByText(irisIn({}).text)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Use my words for Iris' }));
        expect(screen.getByText('Your words')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Use the polished note for Iris' }));
        expect(screen.getByText('Polished by AI, wording only')).toBeInTheDocument();
    });
});

describe('a sent reflection', () => {
    it('goes to Wrap-up before saving a note changed on Students', async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn();
        render(
            <ReflectionFlow
                initialAnswers={SUBMITTED_REFLECTION_ANSWERS}
                initialScreen="students"
                readOnly
                initialEditing
                onSubmit={onSubmit}
            />,
        );
        const field = screen.getAllByRole('textbox', { name: 'Session note' })[0];
        await user.clear(field);
        await user.type(field, 'new rough note');
        await user.click(screen.getByRole('button', { name: 'Save changes' }));
        expect(onSubmit, 'not sent before it is listed').not.toHaveBeenCalled();
        expect(screen.getByTestId('shared-notes-section')).toHaveTextContent('new rough note');
        await pastDoublePress();
        await user.click(screen.getByRole('button', { name: 'Save changes' }));
        expect(onSubmit.mock.calls[0][0].students.shared[IRIS]).toBe('new rough note');
    });
});

const pastDoublePress = () => new Promise((resolve) => { setTimeout(resolve, DOUBLE_PRESS_MS + 50); });

describe('a list not yet on screen', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('is brought into view and focused by the first Submit, and sent by the next', async () => {
        vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
        const user = userEvent.setup();
        const onSubmit = vi.fn();
        render(<ReflectionFlow initialAnswers={SUBMITTED_REFLECTION_ANSWERS} initialScreen="wrap-up" onSubmit={onSubmit} />);
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole('group', { name: 'Notes you’re sharing' })).toHaveFocus();
        await pastDoublePress();
        await user.click(screen.getByRole('button', { name: 'Submit' }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('is not sent by the second half of a double click', async () => {
        vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
        const user = userEvent.setup();
        const onSubmit = vi.fn();
        render(<ReflectionFlow initialAnswers={SUBMITTED_REFLECTION_ANSWERS} initialScreen="wrap-up" onSubmit={onSubmit} />);
        await user.dblClick(screen.getByRole('button', { name: 'Submit' }));
        expect(onSubmit).not.toHaveBeenCalled();
    });
});
