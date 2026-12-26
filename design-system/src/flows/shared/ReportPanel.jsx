import React from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Heading,
    HeadingContextProvider,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
} from '@/components';

import ReportFacts from './ReportFacts.jsx';

/** A supervisor's read of one session that did not happen, in a Panel. `onRead` adds Mark as read, `onOpenTutor` the way to the tutor's page. */
const ReportPanel = ({ record, onClose, onRead, onOpenTutor }) => (
    // The Panel floats outside the page's heading outline: its title opens at h2.
    <HeadingContextProvider value={2}>
        <PanelContainer data-report-panel="">
            <PanelHeader title="Session didn’t happen" actions={<PanelCloseAction onClick={onClose} />} />
            <PanelBody>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <Heading size="sm" as="h3">{`${record.school} · ${record.teacher}`}</Heading>
                        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{`${record.date}, ${record.time} · reported by ${record.tutor}`}</span>
                    </div>
                    <ReportFacts report={record.report} />
                    {onOpenTutor ? (
                        <div>
                            <Button
                                appearance="link"
                                spacing="compact"
                                text={`Open ${record.tutor.split(' ')[0]}'s page`}
                                style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}
                                onClick={() => onOpenTutor(record)}
                            />
                        </div>
                    ) : null}
                </div>
            </PanelBody>
            {onRead ? (
                <PanelFooter>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', inlineSize: '100%' }}>
                        <Button appearance="primary" text="Mark as read" onClick={onRead} />
                    </div>
                </PanelFooter>
            ) : null}
        </PanelContainer>
    </HeadingContextProvider>
);

ReportPanel.propTypes = {
    /** One of `SESSION_REPORTS`. */
    record: PropTypes.shape({
        id: PropTypes.string.isRequired,
        tutor: PropTypes.string.isRequired,
        school: PropTypes.string.isRequired,
        teacher: PropTypes.string.isRequired,
        date: PropTypes.string.isRequired,
        time: PropTypes.string.isRequired,
        report: PropTypes.object.isRequired,
    }).isRequired,
    onClose: PropTypes.func.isRequired,
    onRead: PropTypes.func,
    onOpenTutor: PropTypes.func,
};

export default ReportPanel;
