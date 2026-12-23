import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Avatar, Tag } from '../components';
import { DEFAULT_STUDENTS } from './home/fixtures';
import StudentsCard from './home/StudentsCard';
import { TUTOR_STUDENTS } from './toolkit/students/fixtures';
import { StudentsTable } from './toolkit/students/StudentsPage';

afterEach(cleanup);

/** The shape and color each avatar or tag is drawn in. */
const looksIn = (ui, selector) => {
    const { container } = render(ui);
    const looks = [...container.querySelectorAll(selector)].map((el) => [...el.classList]
        .filter((name) => /--(circle|square|blue|gray|green|purple|magenta|yellow|teal)$/.test(name))
        .map((name) => name.split('--')[1])
        .sort()
        .join(' '));
    cleanup();
    return looks;
};

describe('color shows the type, never which person', () => {
    it('draws every person round and blue in Avatar, Tag, Home and Students', () => {
        const names = TUTOR_STUDENTS.map(({ name }) => name);
        const places = {
            Avatar: [looksIn(<>{names.map((name) => <Avatar key={name} name={name} />)}</>, '.plus-avatar'), names],
            Tag: [looksIn(<>{names.map((name) => <Tag key={name} type="person">{name}</Tag>)}</>, '.plus-tag'), names],
            Home: [looksIn(<StudentsCard students={DEFAULT_STUDENTS} />, '.plus-avatar'), DEFAULT_STUDENTS],
            Students: [looksIn(<StudentsTable students={TUTOR_STUDENTS} />, '.plus-avatar'), TUTOR_STUDENTS],
        };
        for (const [place, [looks, people]] of Object.entries(places)) {
            expect(looks, place).toEqual(people.map(() => 'blue circle'));
        }
    });

    it('draws an agent square and purple, and a team square and teal', () => {
        const both = (type) => looksIn(<><Avatar type={type} name="Rosa Chen" /><Tag type={type}>Rosa Chen</Tag></>, '.plus-avatar, .plus-tag');
        expect(both('agent')).toEqual(['purple square', 'purple square']);
        expect(both('team')).toEqual(['square teal', 'square teal']);
    });
});
