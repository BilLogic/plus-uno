import React from 'react';
import PropTypes from 'prop-types';
import { AVATAR_TYPE_LOOKS } from '../../../lib/avatarTypes';
import AiIcon from '../AiIcon';
import StatusTag from '../../tags/StatusTag';
import Tag from '../../tags/Tag';
import VisuallyHidden from '../../utilities/VisuallyHidden';
import './ProvenanceIndicator.scss';

export const PROVENANCE_SOURCES = ['ai', 'research-team', 'supervisor'];
export const PROVENANCE_DECISIONS = ['none', 'approved', 'edited'];

/** What each source reads on screen, and the words a screen reader hears before it. */
const SOURCES = {
    ai: { label: 'AI', spoken: 'Suggested by AI' },
    'research-team': { label: 'Research team', spoken: 'Suggested by the Research team' },
    supervisor: { label: 'Supervisor', spoken: 'Suggested by your supervisor' },
};

/** The note a person's decision leaves beside the source. */
const NOTES = {
    approved: { appearance: 'success', text: 'Supervisor approved' },
    edited: { appearance: 'info', text: 'Supervisor edited' },
};

/**
 * `ProvenanceIndicator` — who suggested an item, and what a supervisor did
 * with it.
 *
 * - **source** is `ai`, `research-team` or `supervisor`. The AI is a plain Tag
 *   led by the generate icon, a Research-team suggestion is a team Tag and a
 *   supervisor's is a person Tag.
 * - **decision** is `none`, `approved` or `edited`. An approved or edited item
 *   keeps its source and gains a note beside it. A supervisor's own suggestion
 *   never carries one: nobody approves their own words.
 * - **name** replaces "Research team" or "Supervisor" with the team's or the
 *   person's own name, and is ignored for the AI.
 *
 * The visible label is short ("AI"); the words assistive technology hears are
 * the full "Suggested by AI". The source stays after a decision, so an edit
 * never erases where an item came from.
 */
const ProvenanceIndicator = ({ source = 'ai', decision = 'none', name, className = '', ...rest }) => {
    const kind = SOURCES[source] ? source : 'ai';
    const { label: defaultLabel, spoken: defaultSpoken } = SOURCES[kind];
    const named = kind !== 'ai' && typeof name === 'string' && name.trim() !== '';
    const label = named ? name.trim() : defaultLabel;
    const spoken = named ? `Suggested by ${label}` : defaultSpoken;
    // A supervisor's own suggestion is never approved or edited by a supervisor.
    const note = kind === 'supervisor' ? undefined : NOTES[decision];

    let tag;
    if (kind === 'ai') {
        tag = <Tag elemBefore={<AiIcon name="generate" size={12} />}>{label}</Tag>;
    } else if (kind === 'supervisor') {
        // "Supervisor" is a role, so with nobody named the tag has the color of nobody in particular.
        tag = <Tag type="person" color={named ? undefined : AVATAR_TYPE_LOOKS.person.color}>{label}</Tag>;
    } else {
        tag = <Tag type="team">{label}</Tag>;
    }

    return (
        <span {...rest} className={['plus-provenance', className].filter(Boolean).join(' ')}>
            <VisuallyHidden>{spoken}</VisuallyHidden>
            <span className="plus-provenance__source" aria-hidden="true">{tag}</span>
            {note && <StatusTag appearance={note.appearance}>{note.text}</StatusTag>}
        </span>
    );
};

ProvenanceIndicator.propTypes = {
    /** Who suggested the item: the AI, the Research team or a supervisor. */
    source: PropTypes.oneOf(PROVENANCE_SOURCES),
    /** What a supervisor did with it: nothing yet, approved it or edited it. A supervisor's own suggestion never shows one. */
    decision: PropTypes.oneOf(PROVENANCE_DECISIONS),
    /** The team's or supervisor's own name, in place of "Research team" or "Supervisor". Ignored for the AI. */
    name: PropTypes.string,
    /** Extra class names added to the indicator beside the component's own. */
    className: PropTypes.string,
};

export default ProvenanceIndicator;
