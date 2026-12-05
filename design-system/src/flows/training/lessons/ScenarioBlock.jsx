import React from 'react';
import PropTypes from 'prop-types';

import { Avatar } from '@/components';

/**
 * The scenario line and student chat message as drawn in the lesson view:
 * the scenario prompt, followed by the student avatar, name, grade, medium and quote.
 */
const ScenarioBlock = ({
    scenario,
    student,
}) => (
    <div
        style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--stack-md)',
        }}
    >
        {scenario ? (
            <p className="body-md" style={{ margin: 0, color: 'var(--ds-text)' }}>
                {scenario}
            </p>
        ) : null}
        {student ? (
            <figure
                style={{
                    margin: 0,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 'var(--inline-md)',
                }}
            >
                <Avatar size={32} name={student.name} color="yellow" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', minInlineSize: 0 }}>
                    <figcaption className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>
                        {[student.name, student.grade, student.medium].filter(Boolean).join(' · ')}
                    </figcaption>
                    <blockquote
                        className="body-md"
                        style={{
                            margin: 0,
                            padding: 'var(--pad-y-md) var(--pad-x-lg)',
                            borderRadius: 'var(--radius-lg)',
                            background: 'var(--ds-surface-sunken)',
                            color: 'var(--ds-text)',
                        }}
                    >
                        {student.line}
                    </blockquote>
                </div>
            </figure>
        ) : null}
    </div>
);

ScenarioBlock.propTypes = {
    /** The scenario description preceding the student statement. */
    scenario: PropTypes.string,
    /** Student information including name, grade, medium, and quote. */
    student: PropTypes.shape({
        name: PropTypes.string.isRequired,
        grade: PropTypes.string,
        medium: PropTypes.string,
        line: PropTypes.string.isRequired,
    }),
};

export default ScenarioBlock;
