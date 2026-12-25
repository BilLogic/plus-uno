import React, { useState } from 'react';
import { DynamicTable, SearchField, Section } from '@/components';

/**
 * The Search page's do and don't examples, as PLUS parts only. Show code
 * prints each one from this file, so each is a Section a consumer can copy
 * with its own state; the surface and heading level around it live in
 * `SearchCases.jsx`.
 */

const STUDENTS = [
    { id: 'st-11', name: 'Ava Thompson' },
    { id: 'st-12', name: 'Marcus Lee' },
    { id: 'st-13', name: 'Sofia Ramirez' },
    { id: 'st-14', name: 'Jordan Patel' },
    { id: 'st-15', name: 'Noah Williams' },
    { id: 'st-16', name: 'Zoe Chen' },
];

const matching = (query) => STUDENTS.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase()));

const Roster = ({ students }) => (
    <DynamicTable
        label="Students"
        isFixedSize
        head={{ cells: [{ key: 'name', content: 'Name' }] }}
        rows={students.map(({ id, name }) => ({ key: id, cells: [{ key: name, content: name }] }))}
    />
);

const inWords = (shown) => `${shown} of ${STUDENTS.length} students`;

const StudentsSection = ({ placeholder, initialQuery = '', count = inWords }) => {
    const [query, setQuery] = useState(initialQuery);
    const students = matching(query);
    return (
        <Section
            title="Students"
            count={count(students.length)}
            search={(
                <SearchField
                    mode="active"
                    spacing="compact"
                    placeholder={placeholder}
                    value={query}
                    onValueChange={setQuery}
                />
            )}
        >
            <Roster students={students} />
        </Section>
    );
};

export const ScopeNamed = () => <StudentsSection placeholder="Search students" />;

export const ScopeUnnamed = () => <StudentsSection placeholder="Search…" />;

export const CountInWords = () => <StudentsSection placeholder="Search students" initialQuery="ia" />;

export const CountBare = () => <StudentsSection placeholder="Search students" initialQuery="ia" count={(shown) => `${shown} results`} />;
