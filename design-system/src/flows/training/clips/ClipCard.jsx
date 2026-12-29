import React from 'react';
import PropTypes from 'prop-types';

import { CompetencyTag, Tile, Card } from '@/components';

/**
 * The thumbnail drawn in place of a video still: the competency's accent, a
 * play mark and the clip's length. No media loads; the still is a placeholder.
 */
export const ClipThumbnail = ({ length, color, hasPlay = true, still = null }) => (
    <div
        aria-hidden="true"
        style={{
            position: 'relative',
            inlineSize: '100%',
            blockSize: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: `var(--ds-background-accent-${color}-subtler)`,
        }}
    >
        {still ? <div style={{ position: 'absolute', inset: 0 }}>{still}</div> : null}
        {hasPlay ? <span style={{ position: 'relative' }}><Tile icon="play" size={32} color={still ? 'gray' : 'white'} appearance={still ? 'bold' : undefined} /></span> : null}
        {length ? <span
            className="body-sm"
            style={{
                position: 'absolute',
                insetInlineEnd: 'var(--inline-sm)',
                insetBlockEnd: 'var(--inline-sm)',
                paddingInline: 'var(--inline-sm)',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--ds-background-accent-gray-bolder)',
                printColorAdjust: 'exact',
                color: 'var(--ds-text-inverse)',
                fontVariantNumeric: 'tabular-nums',
            }}
        >
            {length}
            {/* Keeps the length a separate word from the title that follows it. */}
            {'\u200B'}
        </span> : null}
    </div>
);

ClipThumbnail.propTypes = {
    /** The length on the still's corner. Leave it out where the length stands elsewhere. */
    length: PropTypes.string,
    color: PropTypes.string.isRequired,
    /** Draws the play mark. Off where the still carries a real Play button. */
    hasPlay: PropTypes.bool,
    /** A picture of the moment, behind the play mark, in place of the plain color. */
    still: PropTypes.node,
};

/** The title stops at two lines, with an ellipsis. */
const TWO_LINES = {
    display: '-webkit-box',
    WebkitBoxOrient: 'vertical',
    WebkitLineClamp: 2,
    overflow: 'hidden',
    maxInlineSize: '100%',
};

/** Who and the level stay on one line, with an ellipsis. */
const ONE_LINE = {
    display: 'block',
    maxInlineSize: '100%',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
};

/**
 * The card's name, in the order the text is seen: the length, the title, who
 * is on it, the level, the competency when its tag is drawn, then "video".
 * @param {{ length: string, title: string, by: string, level: string }} clip
 * @param {{ title: string }} competency
 * @param {boolean} hasCompetencyTag
 * @returns {string}
 */
export const clipAccessibleName = (clip, competency, hasCompetencyTag) => [
    clip.length,
    clip.title,
    clip.by,
    clip.level,
    hasCompetencyTag ? competency.title : null,
    'video',
].filter(Boolean).join(', ');

/**
 * One clip in the library: the thumbnail, the title in medium weight (two lines
 * at most), then who and the level in subtle text on one line. In a single-grid view (Saved, filtered or
 * searched) the card also carries its competency tag, since the groups are gone.
 */
export const ClipCard = ({ clip, competency, hasCompetencyTag = false, onOpen }) => (
    <Card
        data-clip={clip.id}
        data-drill-row={clip.id}
        surface="sunken"
        role="button"
        aria-label={clipAccessibleName(clip, competency, hasCompetencyTag)}
        onClick={() => onOpen?.(clip.id)}
        image={<ClipThumbnail length={clip.length} color={competency.color} />}
        imageRatio="16:9"
    >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
            <span className="body-default" style={{ ...TWO_LINES, fontWeight: 'var(--type-weight-medium)', color: 'var(--ds-text)' }}>
                {clip.title}
                {/* A zero-width space inside the run keeps the words separate for the accessible name, without a line of its own. */}
                {'\u200B'}
            </span>
            <span className="body-sm" style={{ ...ONE_LINE, color: 'var(--ds-text-subtle)' }}>
                {`${clip.by} · ${clip.level}`}
                {'\u200B'}
            </span>
            {hasCompetencyTag ? (
                <CompetencyTag subject={competency.subject} text={competency.title} />
            ) : null}
        </div>
    </Card>
);

ClipCard.propTypes = {
    /** The clip: its `id`, `title`, `length` ("0:52"), `by` (who is on it) and `level`. */
    clip: PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        length: PropTypes.string.isRequired,
        by: PropTypes.string.isRequired,
        level: PropTypes.string.isRequired,
    }).isRequired,
    /** The clip's competency: its `title`, its CompetencyTag `subject` and its thumbnail `color`. */
    competency: PropTypes.shape({
        title: PropTypes.string.isRequired,
        subject: PropTypes.string.isRequired,
        color: PropTypes.string.isRequired,
    }).isRequired,
    /** Draws the competency tag, for the single-grid views. */
    hasCompetencyTag: PropTypes.bool,
    /** Called with the clip's id when the card is opened. */
    onOpen: PropTypes.func,
};

export default ClipCard;
