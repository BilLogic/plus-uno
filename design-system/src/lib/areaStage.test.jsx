import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AreaStage } from './navigationMotion';

const PAGES = { list: 'List', form: 'Form' };

/** Two areas whose field is held above the stage, as an app holds what someone writes until Log out. */
const App = () => {
    const [area, setArea] = useState('list');
    const [note, setNote] = useState('');
    return (
        <>
            <button type="button" onClick={() => setArea('form')}>Open form</button>
            <AreaStage areaKey={area}>
                <h1>{PAGES[area]}</h1>
                {area === 'form' && <textarea aria-label="Note" value={note} onChange={(event) => setNote(event.target.value)} />}
            </AreaStage>
        </>
    );
};

describe('AreaStage', () => {
    it('keeps every letter typed while the new area fades in', async () => {
        const { container } = render(<App />);
        fireEvent.click(screen.getByRole('button', { name: 'Open form' }));
        const note = await screen.findByRole('textbox', { name: 'Note' });
        const stage = container.querySelector('[data-area-stage]');
        expect(stage).toHaveAttribute('data-area-phase', 'entering');
        for (const letter of 'Hello') fireEvent.change(note, { target: { value: `${note.value}${letter}` } });
        expect(note).toHaveValue('Hello');
        await waitFor(() => expect(stage).toHaveAttribute('data-area-phase', 'settled'));
        expect(note).toHaveValue('Hello');
    });
});
