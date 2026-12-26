import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, StatusTag } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

/** How many of a group show before Show more, and how many more each press shows. */
const SHOWN = 5;
const MORE = 10;

const column = (gap) => ({ display: 'flex', flexDirection: 'column', gap });
const LIST = { ...column('var(--stack-md)'), listStyle: 'none', margin: 0, padding: 0 };
const ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--inline-lg)' };
const WHO = { ...column('0'), minInlineSize: 0, overflowWrap: 'anywhere' };
const SUBTLE = { color: 'var(--ds-text-subtle)' };

/** One person found: their name over what tells two apart, then Add, or that they are here already. */
const FoundRow = ({ person, sending, onAdd, confirmOf }) => {
    const { name } = person;
    const where = [person.grade, person.teacher, person.university, person.email].filter(Boolean).join(' · ');
    return (
        <li style={ROW} data-found={person.id}>
            <span style={WHO}>
                <span className="body-default" style={person.isHere ? SUBTLE : undefined}>{name}</span>
                {where && <span className="body-sm" style={SUBTLE}>{where}</span>}
            </span>
            {person.isHere ? (
                <StatusTag appearance="neutral">In session</StatusTag>
            ) : (
                <Button
                    text="Add"
                    aria-label={`Add ${name}${where ? `, ${where}` : ''}`}
                    isLoading={sending === person.id}
                    onClick={(event) => { if (!isSecondHalf(event)) onAdd(person); }}
                    data-agent-confirm={confirmOf(person)}
                />
            )}
        </li>
    );
};

export const foundShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    /** Names that only help find them, never shown: a legal first name, say. */
    otherNames: PropTypes.arrayOf(PropTypes.string),
    grade: PropTypes.string,
    teacher: PropTypes.string,
    /** A tutor's university, as Admin records it. */
    university: PropTypes.string,
    /** A tutor's account email, which tells apart two with one name at one university. */
    email: PropTypes.string,
    isHere: PropTypes.bool,
});

FoundRow.propTypes = {
    person: foundShape.isRequired,
    sending: PropTypes.string,
    onAdd: PropTypes.func.isRequired,
    /** What an agent is asked to confirm before it adds them. */
    confirmOf: PropTypes.func.isRequired,
};

/**
 * A group of people found by name, under how many there are: students in Add
 * student, tutors in Add tutor. Anyone already in the session has no Add.
 */
const FoundGroup = ({ title, hint, people, ...row }) => {
    const [limit, setLimit] = useState(SHOWN);
    const list = useRef(null);
    const firstNew = useRef(null);
    useEffect(() => {
        // The button may be gone after its press: focus goes to the first of the ones it showed.
        if (firstNew.current === null) return;
        list.current?.children[firstNew.current]?.querySelector('button')?.focus();
        firstNew.current = null;
    }, [limit]);
    if (!people.length) return null;
    const more = Math.min(people.length - limit, MORE);
    return (
        <section style={column('var(--stack-md)')} aria-label={title}>
            <div style={column('0')}>
                <Heading size="xs" as="h2">{`${title} (${people.length})`}</Heading>
                {hint && <span className="body-sm" style={SUBTLE}>{hint}</span>}
            </div>
            <ul ref={list} style={LIST} aria-label={title}>
                {people.slice(0, limit).map((person) => <FoundRow key={person.id} person={person} {...row} />)}
            </ul>
            {more > 0 && (
                <div>
                    <Button
                        text={`Show ${more} more`}
                        appearance="subtle"
                        spacing="compact"
                        onClick={() => {
                            firstNew.current = limit;
                            setLimit(limit + MORE);
                        }}
                    />
                </div>
            )}
        </section>
    );
};

FoundGroup.propTypes = {
    title: PropTypes.string.isRequired,
    hint: PropTypes.string,
    people: PropTypes.arrayOf(foundShape).isRequired,
};

export default FoundGroup;
