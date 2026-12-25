import React from 'react';
import { act, render, renderHook, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { createOpenTabsStore, OpenTabsProvider } from '@/components';
import AddTutorsModal from './AddTutorsModal.jsx';
import { MY_TUTORS, SUPERVISOR_ACCOUNT } from './fixtures.js';
import { useTutorsSession } from './useTutorsSession.js';

const session = (props) => {
    const store = createOpenTabsStore({ key: 'test:tutors' });
    const wrapper = ({ children }) => <OpenTabsProvider store={store}>{children}</OpenTabsProvider>;
    return renderHook(() => useTutorsSession({ tutors: MY_TUTORS, account: SUPERVISOR_ACCOUNT, ...props }), { wrapper });
};

const add = { firstName: 'Nia', lastName: 'Newton', university: 'Pitt', email: 'nia@example.edu' };
const idsNamed = (result, name) => result.current.tutorsList.filter((t) => t.name === name).map((t) => t.id);

beforeEach(() => sessionStorage.clear());

describe('useTutorsSession: records keep their own tutor', () => {
    it('names the open tab from the saved record', () => {
        const { result } = session();
        const tutor = MY_TUTORS[0];
        act(() => result.current.handleOpenTutor(tutor.id));
        act(() => result.current.handleSaveProfile({ firstName: 'Leo', lastName: 'Zimmer' }, tutor.id));
        expect(result.current.sidebarTabs.tutors[0].label).toBe('Leo Zimmer');
        expect(result.current.sidebarTabs.tutors[0].tooltip).toMatch(/^Leo Zimmer, /);
    });

    it('asks nothing about edits to a removed tutor', () => {
        const { result } = session();
        const tutor = MY_TUTORS[0];
        act(() => result.current.handleOpenTutor(tutor.id));
        act(() => result.current.setIsRecordDirty(true));
        act(() => result.current.handleConfirmRemove(tutor.id));
        act(() => result.current.handleBackToList());
        expect(result.current.pendingDiscardAction).toBeNull();
    });

    it('gives a tutor added again a new record', () => {
        const { result } = session();
        act(() => result.current.handleAddTutorSuccess(add));
        const [first] = idsNamed(result, 'Nia Newton');
        act(() => result.current.handleOpenTutor(first));
        act(() => result.current.handleConfirmRemove(first));
        act(() => result.current.handleAddTutorSuccess({ ...add, email: 'nia.newton@example.edu' }));
        const [second] = idsNamed(result, 'Nia Newton');
        expect(second).not.toBe(first);
        act(() => result.current.handleOpenTutor(second));
        expect(result.current.getRecord(second).plusEmail).toBe('nia.newton@example.edu');
    });

    it('gives every row of two imports its own id', () => {
        const { result } = session();
        act(() => result.current.handleImportTutorsSuccess({ addedCount: 2 }));
        act(() => result.current.handleImportTutorsSuccess({ addedCount: 2 }));
        const ids = result.current.tutorsList.map((t) => t.id);
        expect(new Set(ids).size).toBe(ids.length);
    });

    it('closes a tab left over for a tutor the list no longer has', () => {
        const store = createOpenTabsStore({ key: 'test:tutors' });
        store.open('tutors', { id: 'gone-tutor', title: 'Gone Tutor' });
        const wrapper = ({ children }) => <OpenTabsProvider store={store}>{children}</OpenTabsProvider>;
        const { result } = renderHook(() => useTutorsSession({ tutors: MY_TUTORS, account: SUPERVISOR_ACCOUNT }), { wrapper });
        expect(result.current.sidebarTabs).toBeUndefined();
    });
});

describe('AddTutorsModal focus', () => {
    it('leaves focus on the tab after coming back to Individual tutor', async () => {
        render(<AddTutorsModal show defaultActiveTab="multiple" />);
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        const tab = screen.getByRole('tab', { name: 'Individual tutor' });
        act(() => tab.focus());
        act(() => tab.click());
        await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
        expect(tab).toHaveFocus();
    });
});
