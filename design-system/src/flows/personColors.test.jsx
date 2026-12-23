import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Avatar, Tag } from '../components';
import { CALL_OFFS } from './admin/sessions/fixtures';
import { ALL_TUTORS, MY_TUTORS, SUPERVISOR_ACCOUNT } from './admin/tutors/fixtures';
import { DEFAULT_STUDENTS, INBOX_ITEMS_LEAD, INBOX_ITEMS_SUPERVISOR, INBOX_ITEMS_TUTOR, LEAD_STUDENTS as HOME_LEAD_STUDENTS } from './home/fixtures';
import InboxPanel from './home/InboxPanel';
import StudentsCard from './home/StudentsCard';
import FeedbackItem from './toolkit/feedback/FeedbackItem';
import { FEEDBACK_ITEMS, SUPERVISOR, SUPERVISOR_ID } from './toolkit/feedback/fixtures';
import { STUDENTS as SESSION_STUDENTS } from './toolkit/fixtures';
import { studentItemHeader } from './toolkit/reflection/StudentQuestionsSection';
import { shownAs } from './toolkit/session/RosterChangesSection';
import StudentTable from './toolkit/session/StudentTable';
import { LEAD_STUDENTS, TUTOR_STUDENTS } from './toolkit/students/fixtures';
import { StudentsTable } from './toolkit/students/StudentsPage';

afterEach(cleanup);

const PEOPLE_COLORS = ['blue', 'green', 'yellow', 'magenta'];
const ALL_COLORS = [...PEOPLE_COLORS, 'purple', 'teal', 'gray'];

/** The color an avatar or a tag is drawn in. */
const colorOf = (el) => ALL_COLORS.find((c) => el.classList.contains(`plus-avatar--${c}`) || el.classList.contains(`plus-tag--${c}`));

const drawn = (ui, selector) => {
    const { container } = render(ui);
    const found = [...container.querySelectorAll(selector)].map(colorOf);
    cleanup();
    return found;
};
const avatarColors = (names) => drawn(<>{names.map((name) => <Avatar key={name} name={name} />)}</>, '.plus-avatar');

describe('the color of a person', () => {
    it('is one color for one person in Avatar, Tag, Home and Students', () => {
        const homeStudents = drawn(<StudentsCard students={DEFAULT_STUDENTS} />, '.plus-avatar');
        const shared = DEFAULT_STUDENTS.filter((s) => TUTOR_STUDENTS.some((t) => t.name === s.name));
        expect(shared.length).toBeGreaterThanOrEqual(2);

        for (const { name } of shared) {
            const inStudents = drawn(<StudentsTable students={TUTOR_STUDENTS.filter((s) => s.name === name)} />, '.plus-avatar');
            const everywhere = [
                homeStudents[DEFAULT_STUDENTS.findIndex((s) => s.name === name)],
                ...inStudents,
                ...drawn(<Avatar name={name} />, '.plus-avatar'),
                ...drawn(<Tag type="person">{name}</Tag>, '.plus-tag'),
            ];
            expect(everywhere, name).toEqual(Array(4).fill(everywhere[0]));
            expect(PEOPLE_COLORS).toContain(everywhere[0]);
        }
        // Not one color for everybody.
        expect(new Set(homeStudents).size).toBeGreaterThanOrEqual(3);
    });

    it('does not follow the order of the list', () => {
        const colors = (list) => drawn(<StudentsTable students={list} isSortable={false} />, '.plus-avatar');
        expect(colors([...TUTOR_STUDENTS].reverse())).toEqual(colors(TUTOR_STUDENTS).reverse());
    });

    it('stays with a student shown by a preferred name', () => {
        const [iris] = SESSION_STUDENTS;
        // Two names whose own colors differ, so only the legal name can keep the color.
        const saved = shownAs(iris, { name: 'Ivy' });
        const colors = avatarColors([iris.name, saved.name]);
        expect(colors[0]).not.toBe(colors[1]);
        expect(drawn(<StudentTable students={[saved]} recorded={{}} onRecord={() => {}} />, 'tbody .plus-avatar')).toEqual([colors[0]]);
        expect(drawn(studentItemHeader(saved).elemBefore, '.plus-avatar')).toEqual([colors[0]]);
    });

    it('follows an id when a name is written two ways', () => {
        const [sidebar] = drawn(<Avatar name={SUPERVISOR_ACCOUNT.name} />, '.plus-avatar');
        const letters = INBOX_ITEMS_TUTOR.filter((item) => item.name === SUPERVISOR);
        expect(letters.length).toBeGreaterThan(0);
        expect(drawn(<InboxPanel items={letters} />, '.plus-avatar')).toEqual(letters.map(() => sidebar));

        const item = Object.values(FEEDBACK_ITEMS).find((i) => i.source === 'supervisor');
        const { container } = render(<FeedbackItem item={item} supervisor={SUPERVISOR} supervisorId={SUPERVISOR_ID} tutorName="Jordan Diaz" />);
        expect(colorOf(container.querySelector('.plus-tag--avatar'))).toBe(sidebar);
        expect(screen.getAllByText(SUPERVISOR).length).toBeGreaterThan(0);
    });

    it('looks mixed in every sample list', () => {
        const lists = {
            'Home students': DEFAULT_STUDENTS,
            'Home students, lead': HOME_LEAD_STUDENTS,
            'session roster': SESSION_STUDENTS,
            students: TUTOR_STUDENTS,
            'lead students': LEAD_STUDENTS,
            tutors: MY_TUTORS,
            'all tutors': ALL_TUTORS,
            'call-offs': CALL_OFFS,
            'supervisor Inbox': INBOX_ITEMS_SUPERVISOR.filter((i) => i.kind === 'person'),
            'lead Inbox': INBOX_ITEMS_LEAD.filter((i) => i.kind === 'person'),
        };
        for (const [list, people] of Object.entries(lists)) {
            const colors = avatarColors([...new Set(people.map((p) => p.name))]);
            const most = Math.max(...PEOPLE_COLORS.map((c) => colors.filter((x) => x === c).length));
            expect(new Set(colors).size, `${list} has more than one color`).toBeGreaterThan(1);
            expect(most / colors.length, `${list} is not nearly all one color`).toBeLessThanOrEqual(0.67);
            if (colors.length > 20) expect(new Set(colors).size, `${list} uses all four`).toBe(4);
        }
    });

    it('is blue when nobody is named, and the color set by hand when there is one', () => {
        expect(drawn(<><Avatar /><Avatar initials="JP" /><Avatar name="  " /></>, '.plus-avatar')).toEqual(['blue', 'blue', 'blue']);
        expect(drawn(<><Avatar name="Jane Park" color="teal" /><Tag type="person" color="teal">Jane Park</Tag></>, '.plus-avatar, .plus-tag')).toEqual(['teal', 'teal']);
    });

    it('leaves an agent purple and a team teal, whatever the name', () => {
        for (const name of ['Study coach', 'Math team', 'Kiera Wintervale']) {
            expect(drawn(<><Avatar type="agent" name={name} /><Tag type="agent">{name}</Tag></>, '.plus-avatar, .plus-tag')).toEqual(['purple', 'purple']);
            expect(drawn(<><Avatar type="team" name={name} /><Tag type="team">{name}</Tag></>, '.plus-avatar, .plus-tag')).toEqual(['teal', 'teal']);
        }
    });

    it('gives one color to one name however it is typed', () => {
        expect(new Set(avatarColors(['Zoë Lund', 'zoe lund', ' Zoe  Lund ', 'zoe-lund'])).size).toBe(1);
    });
});
