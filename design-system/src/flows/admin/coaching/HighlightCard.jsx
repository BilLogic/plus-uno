import React from 'react';
import PropTypes from 'prop-types';

import { AiIcon, Avatar, Card, Icon, StatusTag } from '@/components';

import { dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { ClipThumbnail } from '../../training/clips/ClipCard.jsx';
import { column, row, subtle } from '../sessions/panelPieces.jsx';
import { formatAt } from './reviewModel.js';
import { answerBy } from './useHighlights.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Indicators', 'Generative AI'];

const firstNameOf = (name) => name.split(' ')[0];

/** Who suggested it, in words. */
export const suggestedBy = ({ source, by }) => ({
    Leads: `Picked by ${by}, lead`,
    AI: 'Suggested by AI',
    'Research team': 'Suggested by the research team',
    You: 'Added by you',
}[source]);

/** Where a highlight stands, for its card and its Panel. None while it only waits for the supervisor. */
export const standingOf = (highlight) => {
    if (!highlight.isReady && highlight.status === 'approve') return { text: 'Blurring faces', appearance: 'neutral' };
    return {
        waiting: { text: `Asked, until ${highlight.askedOn ? answerBy(highlight) : ''}`, appearance: 'info' },
        shared: { text: 'Shared', appearance: 'success' },
        private: { text: 'Not shared', appearance: 'neutral' },
    }[highlight.status] ?? null;
};

/** Who or what suggested it, as a picture. */
export const SourceMark = ({ source, by }) => {
    if (source === 'AI') return <AiIcon size={16} />;
    if (source === 'Research team') return <Icon name="flask" color="subtle" />;
    return <Avatar size={24} initials={by.replace('.', '').split(' ').map((part) => part[0]).join('')} />;
};

SourceMark.propTypes = { source: PropTypes.string.isRequired, by: PropTypes.string };

/**
 * One suggested moment: its clip, title, whose session it is from, who
 * suggested it and why. The whole card opens it. Its tag says what it waits
 * for: faces still being blurred, or the tutor's yes.
 */
const HighlightCard = ({ highlight, isOpen = false, onOpen }) => {
    const { title, tutor, school, session, length, why } = highlight;
    const standing = standingOf(highlight);
    const where = `${tutor} · ${school}, ${dateLabel(dateOf(session))}`;
    return (
        <Card
            data-highlight={highlight.id}
            surface="sunken"
            role="button"
            aria-label={[title, where, `${formatAt(length)} long`, suggestedBy(highlight), standing?.text].filter(Boolean).join(', ')}
            aria-current={isOpen ? 'true' : undefined}
            onClick={(event) => onOpen?.(highlight.id, event.currentTarget)}
            image={<ClipThumbnail length={formatAt(length)} color="gray" />}
            imageRatio="16:9"
            // In a row of uneven cards the spare height goes below the words, not between the clip and its title.
            style={{ alignContent: 'flex-start' }}
        >
            <div style={column('var(--stack-md)')}>
                <div style={column()}>
                    <span className="body-default" style={{ fontWeight: 'var(--type-weight-medium)' }}>{title}</span>
                    <span className="body-sm" style={subtle}>{where}</span>
                </div>
                {standing && <div><StatusTag appearance={standing.appearance}>{standing.text}</StatusTag></div>}
                <span style={row}>
                    <SourceMark source={highlight.source} by={highlight.by} />
                    <span className="body-sm" style={subtle}>{suggestedBy(highlight)}</span>
                </span>
                {why && <span className="body-default">{why}</span>}
            </div>
        </Card>
    );
};

HighlightCard.propTypes = {
    /** One of `HIGHLIGHTS`. */
    highlight: PropTypes.object.isRequired,
    /** Whether its Panel is open. */
    isOpen: PropTypes.bool,
    /** Called with its id and the card pressed. */
    onOpen: PropTypes.func,
};

export default HighlightCard;
