import { composeStories } from '@storybook/react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { REFLECTION_SESSION } from '../fixtures.js';
import { escalationsOf } from './escalations.js';
import * as stories from './Students.stories.jsx';

/**
 * Flows › Toolkit › Reflection › Students on jsdom: the screen opens on its own,
 * and every story in `Students.stories.jsx` that has a play (the happy path and
 * each drawn error or validation state) runs here as its own test. Then what
 * the confirmation names as sent on to the supervisor.
 */
const composed = composeStories(stories);

afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
});

describe('Flows › Toolkit › Reflection › Students', () => {
    it('opens on its own', async () => {
        render(<composed.Default />);
        expect(await screen.findByRole('heading', { level: 1, name: 'How did each student do?' })).toBeInTheDocument();
    });

    for (const [key, Story] of Object.entries(composed)) {
        if (Story.play) it(Story.storyName ?? key, async () => { await Story.run(); }, 30000);
    }
});

describe('escalationsOf', () => {
    const concern = (choices, description = 'Said it is loud at home.') => ({ choices, description });

    it('names nothing when no concern was raised', () => {
        expect(escalationsOf({}, REFLECTION_SESSION)).toEqual([]);
        expect(escalationsOf({
            students: { concerns: { 'iris-calloway': concern(['No'], '') } },
            'wrap-up': { concern: concern(['No'], '') },
        }, REFLECTION_SESSION)).toEqual([]);
    });

    it('names one student a concern was raised about', () => {
        expect(escalationsOf({
            students: { concerns: { 'iris-calloway': concern(['Well-being concern']) } },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Iris went to Sam R.']);
    });

    it('names two students in roster order', () => {
        expect(escalationsOf({
            students: { concerns: { 'tobias-kerr': concern(['Other concern']), 'iris-calloway': concern(['Behavioral concern']) } },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Iris and Tobias went to Sam R.']);
    });

    it('names three students as a list', () => {
        expect(escalationsOf({
            students: {
                concerns: {
                    'iris-calloway': concern(['Behavioral concern']),
                    'mateo-brandt': concern(['Well-being concern']),
                    'tobias-kerr': concern(['Other concern']),
                },
            },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Iris, Mateo and Tobias went to Sam R.']);
    });

    it('leaves out a student marked absent after the concern was answered', () => {
        expect(escalationsOf({
            'session-information': { attendance: { 'iris-calloway': { attendance: 'Absent', engagement: null } } },
            students: { concerns: { 'iris-calloway': concern(['Well-being concern']) } },
        }, REFLECTION_SESSION)).toEqual([]);
    });

    it('names the whole session after the students', () => {
        expect(escalationsOf({
            students: { concerns: { 'mateo-brandt': concern(['Behavioral concern']) } },
            'wrap-up': { concern: concern(['School staff behavior']) },
        }, REFLECTION_SESSION)).toEqual(['Your escalation about Mateo and this session went to Sam R.']);
        expect(escalationsOf({ 'wrap-up': { concern: ['Lead tutor joined late'] } }, REFLECTION_SESSION))
            .toEqual(['Your escalation about this session went to Sam R.']);
    });
});
