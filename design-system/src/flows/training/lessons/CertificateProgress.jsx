import React, { useState } from 'react';
import PropTypes from 'prop-types';

import { Button, Modal, ProgressBar } from '@/components';

import MilestoneShelf from '../certificates/MilestoneShelf.jsx';
import { areaMilestones } from '../certificates/milestones.js';

/** The unearned area with the fewest lessons left, or nothing once every badge is earned. */
const nextBadge = (badges) => badges
    .filter((badge) => badge.done < badge.of)
    .sort((a, b) => (a.of - a.done) - (b.of - b.done))[0];

/** The line under All lessons: how far along the catalog is, and which badge is closest. */
export const CertificateProgressLine = ({ lessons }) => {
    const done = lessons.filter((l) => l.status === 'done').length;
    const next = nextBadge(areaMilestones(lessons));
    const left = next ? next.of - next.done : 0;

    return (
        <>
            <span>{`${done} of ${lessons.length} done`}</span>
            <span>
                {next
                    ? ` · Next badge: ${next.name}, ${left} ${left === 1 ? 'lesson' : 'lessons'} to go`
                    : ' · Certified Tutor earned'}
            </span>
        </>
    );
};

/**
 * The count of badges earned, which opens the full set: progress toward the
 * Certified Tutor certificate and one badge for each competency area. It stays
 * out of the page so the lessons come first.
 */
export const CertificateProgressButton = ({ lessons }) => {
    const [isOpen, setIsOpen] = useState(false);
    const badges = areaMilestones(lessons);
    const done = lessons.filter((l) => l.status === 'done').length;
    const earned = badges.filter((badge) => badge.done >= badge.of).length;

    return (
        <>
            <Button text={`${earned} of ${badges.length} badges`} iconBefore="award" onClick={() => setIsOpen(true)} />
            {isOpen ? (
                <Modal
                    open
                    width="8-col"
                    onOpenChange={(open) => { if (!open) setIsOpen(false); }}
                    title="Certified Tutor"
                    description={done === lessons.length ? `Earned · all ${done} lessons done` : `${done} of ${lessons.length} lessons`}
                >
                    <div data-testid="lessons-certificate" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                        {done === lessons.length ? null : (
                            <ProgressBar value={Math.round((done / lessons.length) * 100)} ariaLabel="Certified Tutor progress" />
                        )}
                        <MilestoneShelf label="Competency area badges" milestones={badges} size={120} />
                    </div>
                </Modal>
            ) : null}
        </>
    );
};

const lessonsType = PropTypes.arrayOf(PropTypes.shape({
    groupId: PropTypes.string.isRequired,
    status: PropTypes.string,
}));

CertificateProgressLine.propTypes = {
    /** Every lesson in the catalog, each with its `groupId` and `status`. */
    lessons: lessonsType.isRequired,
};

CertificateProgressButton.propTypes = {
    /** Every lesson in the catalog, each with its `groupId` and `status`. */
    lessons: lessonsType.isRequired,
};
