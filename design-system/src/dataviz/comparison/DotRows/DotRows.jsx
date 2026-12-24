import React from 'react';
import PropTypes from 'prop-types';
import Tooltip from '@/components/messaging/Tooltip';
import VisuallyHidden from '@/components/utilities/VisuallyHidden';
import { CHART_NOTE_CLASS, CHART_TOOLTIP_CLASS, CHART_VALUE_CLASS } from '@/dataviz/chartFormat';
import '@/dataviz/chartTheme.css';
import './DotRows.scss';

const countOf = (marks) => `${marks.filter(Boolean).length} of ${marks.length} ${marks.length === 1 ? 'session' : 'sessions'}`;

/**
 * DotRows Component
 * One row per name and one dot per session, oldest first: filled where the
 * session is marked, a ring where it is not. The dots sit at the row's end;
 * more than fit wrap to a new line that starts under the first dot. Plain
 * HTML rather than Highcharts, so the dots wrap. Each row is one keyboard
 * stop, and its count shows on hover and focus.
 */
const DotRows = ({ rows, note }) => (
    <div className="plus-dot-rows">
        {note && <VisuallyHidden>{note}</VisuallyHidden>}
        <ul className="plus-dot-rows__list">
            {rows.map(({ name, marks }, index) => {
                const count = countOf(marks);
                return (
                    <li key={index}>
                        <Tooltip
                            className={CHART_TOOLTIP_CLASS}
                            text={(
                                <>
                                    <span className={CHART_VALUE_CLASS}>{count}</span>
                                    {note && <span className={CHART_NOTE_CLASS}>{note}</span>}
                                </>
                            )}
                        >
                            <div className="plus-dot-rows__row" role="img" tabIndex={0} aria-label={`${name}, ${count}`}>
                                <span className="plus-dot-rows__name">{name}</span>
                                <span className="plus-dot-rows__dots">
                                    {marks.map((on, i) => (
                                        <span key={i} className={`plus-dot-rows__dot${on ? ' plus-dot-rows__dot--on' : ''}`} />
                                    ))}
                                </span>
                            </div>
                        </Tooltip>
                    </li>
                );
            })}
        </ul>
    </div>
);

DotRows.propTypes = {
    /** One row each: a `name`, and `marks`, one per session, oldest first, true where the dot is filled. */
    rows: PropTypes.arrayOf(PropTypes.shape({
        name: PropTypes.string.isRequired,
        marks: PropTypes.arrayOf(PropTypes.bool).isRequired,
    })).isRequired,
    /** Words about the whole chart that its card does not print, such as "Everyone else: on track or ahead.": they close every tooltip, and screen readers hear them before the rows. */
    note: PropTypes.string,
};

export default DotRows;
