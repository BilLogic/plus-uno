/**
 * Whoever's Add is pressed is who gets added: not another with the same first
 * name, or the same whole name.
 */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AddToRosterModal from './AddToRosterModal.jsx';
import AddTutorModalLeadTutor from './AddTutorModalLeadTutor.jsx';

afterEach(cleanup);

const person = (id, name) => ({ id, name, teacher: `Class ${id}`, email: `${id}@example.edu` });
const PEOPLE = [person('a', 'Ana Ortiz'), person('b', 'Ana Perez'), person('c', 'Ana Perez')];
const addOf = (id) => screen.getByRole('button', { name: new RegExp(`^Add .*Class ${id}\\b`) });

describe.each(PEOPLE)('pressing Add for $id', (picked) => {
    it('puts that student on the roster', () => {
        const onAdd = vi.fn(async () => {});
        render(<AddToRosterModal open inline="static" inSession={[]} atSchool={PEOPLE} defaultSearch="Ana" onAdd={onAdd} onClose={() => {}} />);
        fireEvent.click(addOf(picked.id));
        expect(onAdd.mock.calls[0][0].student.id).toBe(picked.id);
    });

    it('adds that tutor to the session', () => {
        const onAdd = vi.fn(async () => {});
        render(<AddTutorModalLeadTutor open inline="static" inSession={[]} everyTutor={PEOPLE} defaultSearch="Ana" onAdd={onAdd} onClose={() => {}} />);
        fireEvent.click(addOf(picked.id));
        expect(onAdd.mock.calls[0][0].id).toBe(picked.id);
    });
});
