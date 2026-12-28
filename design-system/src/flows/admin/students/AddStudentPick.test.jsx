/**
 * Whoever is picked in Add student is who gets saved: not the first match, and
 * not another with the same name.
 */
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import AddStudentModal from './AddStudentModal.jsx';

afterEach(cleanup);

const child = (id, name, classId, schoolId) => ({ id, name, classId, schoolId, grade: 7, status: 'active' });
const STUDENTS = [
    child('a', 'Ana Ortiz', 'grant-7', '50001'),
    child('b', 'Ana Perez', 'whitaker-7', '50002'),
    child('c', 'Ana Perez', 'grant-7', '50003'),
];

describe('Add student', () => {
    it.each(STUDENTS)('saves the one picked: $schoolId', async ({ id, schoolId }) => {
        const onAdd = vi.fn(async () => {});
        render(<AddStudentModal open inline="static" students={STUDENTS} defaultSearch="Ana" defaultClassId="osei-7" onAdd={onAdd} onClose={() => {}} />);
        fireEvent.click(screen.getByRole('radio', { description: new RegExp(`ID ${schoolId}`) }));
        fireEvent.click(screen.getByRole('button', { name: 'Move student' }));
        await vi.waitFor(() => expect(onAdd).toHaveBeenCalledWith({ classId: 'osei-7', studentId: id }));
    });
});
