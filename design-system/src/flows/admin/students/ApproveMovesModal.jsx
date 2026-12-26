import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { Button, FooterActions, Heading, Modal, SectionMessage } from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import { dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { column, subtle } from '../sessions/panelPieces.jsx';
import { aboutOf, classWords, count, findStudent, isPending, whyAlone } from './studentModel.js';

const list = { ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' };

const Line = ({ name, children }) => (
    <li style={column('0')}>
        <span>{name}</span>
        <span className="body-sm" style={subtle}>{children}</span>
    </li>
);

Line.propTypes = { name: PropTypes.string.isRequired, children: PropTypes.node };

/**
 * Approving several moves at once: the class each student leaves, the one they
 * join and the day it starts, then one press. What was picked but isn't a
 * simple move is listed below with why, and stays in the queue. It reads the
 * queue as it is now, so a request someone else decides meanwhile drops out.
 */
const ApproveMovesModal = ({ ids, students, open, now, inline, onApprove, onClose }) => {
    const backRef = useRef(null);
    const picked = ids.map((id) => open.find((r) => r.id === id)).filter(Boolean);
    const gone = ids.length - picked.length;
    const moves = picked.filter((r) => !whyAlone(r, students, open));
    const others = picked.filter((r) => !moves.includes(r));
    const isOver = moves.length === 0;
    // The button that had focus went with the last move: the way back takes it.
    useEffect(() => {
        if (isOver) backRef.current?.focus();
    }, [isOver]);

    return (
        <Modal
            open
            inline={inline}
            width="6-col"
            title={isOver ? 'No moves left to approve' : `Approve ${count(moves.length, 'move')}?`}
            onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}
            footer={(
                <FooterActions>
                    <Button ref={backRef} text={isOver ? 'Back to requests' : 'Not now'} appearance="default" onClick={onClose} />
                    {!isOver && (
                        <Button
                            text={`Approve ${count(moves.length, 'move')}`}
                            appearance="primary"
                            onClick={(event) => { if (!isSecondHalf(event)) onApprove(moves); }}
                            data-agent-confirm={`Moves ${moves.map((r) => aboutOf(r, students)).join(', ')}\nYou can undo this for 14 days`}
                        />
                    )}
                </FooterActions>
            )}
        >
            <div style={column('var(--stack-lg)')}>
                {gone > 0 && (
                    <SectionMessage appearance="warning" title={`${count(gone, 'request')} already decided`} headingLevel={2} dismissible={false}>
                        Someone else got there first. Their decision stands.
                    </SectionMessage>
                )}
                {!isOver && (
                    <ul aria-label="Moves to approve" style={list}>
                        {moves.map((r) => (
                            <Line key={r.id} name={aboutOf(r, students)}>
                                {`${classWords(findStudent(students, r.studentId).classId)} to ${classWords(r.toClassId)} · ${isPending(r.on, now) ? `Starts ${dateLabel(dateOf(r.on))}` : 'Starts now'}`}
                            </Line>
                        ))}
                    </ul>
                )}
                {others.length > 0 && (
                    <div style={column('var(--stack-md)')}>
                        <Heading size="xs" as="h2">{`Not included (${others.length})`}</Heading>
                        <ul aria-label="Not included" style={list}>
                            {others.map((r) => <Line key={r.id} name={aboutOf(r, students)}>{whyAlone(r, students, open)}</Line>)}
                        </ul>
                    </div>
                )}
            </div>
        </Modal>
    );
};

ApproveMovesModal.propTypes = {
    /** What was picked, by request id. */
    ids: PropTypes.arrayOf(PropTypes.string).isRequired,
    /** Every student as they are now. */
    students: PropTypes.arrayOf(PropTypes.object).isRequired,
    /** Every request that waits. */
    open: PropTypes.arrayOf(PropTypes.object).isRequired,
    now: PropTypes.string.isRequired,
    /** Draws it in its nearest positioned ancestor, for docs and stories. */
    inline: PropTypes.oneOf([true, false, 'static']),
    /** Called with the moves to approve. */
    onApprove: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};

export default ApproveMovesModal;
