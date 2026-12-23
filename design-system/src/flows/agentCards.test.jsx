import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { createAgent } from '@ui-sdk/react/agent';
import { afterEach, expect, it, vi } from 'vitest';

import CalendarSyncModal from './toolkit/sessions/CalendarSyncModal.jsx';
import { ClipCard } from './training/clips/ClipCard.jsx';
import { LessonCard } from './training/lessons/LessonCard.jsx';

afterEach(cleanup);

const competency = { title: 'Build Relationships', subject: 'relationship', color: 'magenta' };
const clip = (title) => ({ id: title, title, by: 'Ana', level: 'Level 1', length: '3:00' });
const lesson = (title) => ({ id: title, title, length: '5 min' });

/** The cards on the page, by the name an agent asks for each by. ui-sdk marks one that has left as `offPage`. */
const cardNames = (agent) => agent.snapshot().filter((entry) => entry.component === 'card' && !entry.offPage).map((entry) => entry.label);

it('an agent opens the clip and the lesson it names', async () => {
    const agent = createAgent();
    const onClip = vi.fn();
    const onLesson = vi.fn();
    render(
        <>
            {['Greeting a student', 'Asking for help'].map((title) => <ClipCard key={title} clip={clip(title)} competency={competency} onOpen={onClip} />)}
            {['Giving praise', 'Reacting to errors'].map((title) => <LessonCard key={title} lesson={lesson(title)} onOpen={onLesson} />)}
        </>,
    );
    expect(cardNames(agent)).toEqual([
        expect.stringContaining('Greeting a student'), expect.stringContaining('Asking for help'), 'Giving praise', 'Reacting to errors',
    ]);
    const result = await agent.act({ steps: [{ ref: 'Asking for help', action: 'open' }, { ref: 'Reacting to errors', action: 'open' }] });
    expect(result.ok).toBe(true);
    expect(onClip.mock.calls).toEqual([['Asking for help']]);
    expect(onLesson.mock.calls).toEqual([['Reacting to errors']]);
});

it('an agent tells the two calendars apart', () => {
    const agent = createAgent();
    render(<CalendarSyncModal show onClose={() => {}} />);
    expect(cardNames(agent)).toEqual([expect.stringMatching(/GCal/), expect.stringMatching(/iCal/)]);
});
