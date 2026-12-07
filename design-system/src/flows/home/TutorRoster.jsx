import React from 'react';
import PropTypes from 'prop-types';

import { Avatar, Icon, Skeleton, StatusTag } from '@/components';
import { Card } from '@/templates';

/**
 * Tutor roster: the roster card in the side column of lead tutor Home,
 * showing filled seat count with person icons and the list of tutors in the session.
 */
const TutorRoster = ({
    title = 'Tutor roster',
    filledCount,
    totalCount,
    tutors = [],
    status = 'ready',
}) => {
    const resolvedFilled = filledCount ?? tutors.length;
    const resolvedTotal = totalCount ?? tutors.length;

    if (status === 'loading') {
        return (
            <Card
                surface="sunken"
                data-testid="tutor-roster-card"
                aria-busy="true"
                title={title}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {[0, 1].map((i) => (
                        <div
                            key={i}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--inline-md)',
                                paddingBlock: 'var(--stack-sm)',
                            }}
                        >
                            <Skeleton shape="circle" width="var(--control-sm)" height="var(--control-sm)" />
                            <Skeleton shape="text" width="var(--width-1000)" height="var(--height-100)" />
                        </div>
                    ))}
                </div>
            </Card>
        );
    }

    const seatsMeter = (
        <div
            role="img"
            aria-label={`${resolvedFilled} of ${resolvedTotal} tutors`}
            data-testid="roster-seats-meter"
            style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}
        >
            <div
                aria-hidden="true"
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 'var(--inline-sm)',
                }}
            >
                {Array.from({ length: resolvedTotal }, (_, i) => (
                    <Icon
                        key={i}
                        name="user"
                        iconStyle={i < resolvedFilled ? 'solid' : 'regular'}
                        color={i < resolvedFilled ? 'brand' : 'subtle'}
                    />
                ))}
            </div>
            <span
                aria-hidden="true"
                style={{
                    font: 'var(--body-default)',
                    color: 'var(--ds-text-subtle)',
                }}
            >
                {`${resolvedFilled} of ${resolvedTotal}`}
            </span>
        </div>
    );

    return (
        <Card
            surface="sunken"
            data-testid="tutor-roster-card"
            title={title}
            actions={seatsMeter}
        >
            <div
                role="list"
                aria-label={title}
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                {tutors.map((tutor, idx) => (
                    <div
                        key={tutor.id}
                        role="listitem"
                        data-testid={`tutor-row-${tutor.id}`}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingBlock: 'var(--stack-sm)',
                            ...(idx > 0 && {
                                borderBlockStart: 'var(--border-width-default) solid var(--ds-border)',
                            }),
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--inline-md)',
                            }}
                        >
                            <Avatar
                                name={tutor.name}
                                initials={tutor.initials}
                                color={tutor.color || 'blue'}
                                size={32}
                            />
                            <span
                                style={{
                                    font: 'var(--body-default)',
                                    fontWeight: 'var(--type-weight-medium)',
                                    color: 'var(--ds-text)',
                                }}
                            >
                                {tutor.name}
                            </span>
                        </div>
                        {tutor.isFillIn && (
                            <StatusTag appearance="info">Fill-in</StatusTag>
                        )}
                    </div>
                ))}
            </div>
        </Card>
    );
};

TutorRoster.propTypes = {
    title: PropTypes.string,
    filledCount: PropTypes.number,
    totalCount: PropTypes.number,
    tutors: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            initials: PropTypes.string,
            name: PropTypes.string.isRequired,
            isFillIn: PropTypes.bool,
            color: PropTypes.string,
        })
    ),
    status: PropTypes.oneOf(['ready', 'loading']),
};

export default TutorRoster;
