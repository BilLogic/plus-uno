import React from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

import { REFLECTION_SESSION } from '../fixtures.js';
import { sharedNotesOf, withSharedNotes } from './sharedNotes.js';
import { WrapUpScreen } from './WrapUpStep.jsx';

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

    it('lists no absent student and no blank note', () => {
        const names = sharedNotesOf({ students: { notes: { [IRIS]: '  ' } } }, session).map((n) => n.student.firstName);
        expect(names).not.toContain('Iris');
        expect(names.length).toBeGreaterThan(0);
    });

    it('sends each session note as it was shown', () => {
        expect(withSharedNotes({}, session).students.notes[IRIS]).toBe(irisIn({}).text);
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
