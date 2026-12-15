import React, { useState } from 'react';
import { Button } from '@/components';
import SessionsPage from '@/flows/toolkit/sessions/SessionsPage.jsx';
import CalendarSyncModal from './components/CalendarSyncModal.jsx';

/**
 * Calendar Sync (Card 1986): Toolkit › Sessions with a Calendar Sync button in
 * the page header, which opens the subscribe-only Modal.
 *
 * Engineer-only states: `?clipboard=denied` and `?webcal=fail`.
 */
const App = () => {
    const [open, setOpen] = useState(false);

    return (
        <>
            <SessionsPage actions={<Button text="Calendar Sync" onClick={() => setOpen(true)} />} />
            <CalendarSyncModal show={open} onClose={() => setOpen(false)} />
        </>
    );
};

export default App;
