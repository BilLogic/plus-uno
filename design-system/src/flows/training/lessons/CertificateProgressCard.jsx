import React from 'react';
import PropTypes from 'prop-types';

import { Card, Heading, HeadingContextProvider, ProgressBar, Tile } from '@/components';

import MilestoneShelf from '../certificates/MilestoneShelf.jsx';
import { areaMilestones } from '../certificates/milestones.js';

/**
 * Progress toward the Certified Tutor certificate on Training › Lessons, with
 * one milestone badge for each competency area.
 */
const CertificateProgressCard = ({ lessons }) => {
    const done = lessons.filter((l) => l.status === 'done').length;
    const isEarned = done === lessons.length;

    return (
        <Card surface="raised" data-testid="lessons-certificate">
            <HeadingContextProvider>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-lg)' }}>
                        <Tile size={48} icon="award" color="teal" />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)', flex: '1 1 0' }}>
                            <Heading size="xs">Certified Tutor</Heading>
                            <span style={{ font: 'var(--body-sm)', color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                                {isEarned ? `Earned · all ${done} lessons done` : `${done} of ${lessons.length} lessons`}
                            </span>
                            {isEarned ? null : (
                                <ProgressBar value={Math.round((done / lessons.length) * 100)} ariaLabel="Certified Tutor progress" />
                            )}
                        </div>
                    </div>
                    <MilestoneShelf label="Competency area badges" milestones={areaMilestones(lessons)} />
                </div>
            </HeadingContextProvider>
        </Card>
    );
};

CertificateProgressCard.propTypes = {
    /** Every lesson in the catalog, each with its `groupId` and `status`. */
    lessons: PropTypes.arrayOf(PropTypes.shape({
        groupId: PropTypes.string.isRequired,
        status: PropTypes.string,
    })).isRequired,
};

export default CertificateProgressCard;
