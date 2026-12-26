import React from 'react';
import PropTypes from 'prop-types';

import { Button, Heading, HeadingContextProvider, PanelBody, PanelCloseAction, PanelContainer, PanelFooter, PanelHeader, StatusTag } from '@/components';

import { column, PanelSteps, row, subtle } from '../../admin/sessions/panelPieces.jsx';
import { LOW_AGREEMENT, momentOf, SMALL_SAMPLE } from './accuracyModel.js';
import { REASONS } from './fixtures.js';
import { Meter, Quote } from './pieces.jsx';

/** Why supervisors disagreed with the AI on one area in one week, and the report that says so. */
const AreaPanel = ({ row: area, period, note, onOpenReport, onPrevious, onNext, onClose }) => {
    const notViolation = area.decided - area.agreed;
    return (
        // The Panel floats outside the page's heading outline: its title opens at h2.
        <HeadingContextProvider value={2}>
            <PanelContainer data-area-panel="">
                <PanelHeader title={area.area} actions={<PanelCloseAction onClick={onClose} />} />
                <PanelBody>
                    <div style={column('var(--stack-xl)')}>
                        <div style={column()}>
                            <span className="body-default">{area.rate === null ? 'No flags decided' : `${area.rate}% agreement, ${area.agreed} of ${area.decided} decided flags`}</span>
                            <span className="body-sm" style={subtle}>{period}</span>
                            {area.isLow && <span><StatusTag appearance="warning">Low agreement</StatusTag></span>}
                            {area.isLow && <span className="body-sm" style={subtle}>{`Under ${LOW_AGREEMENT}% of ${SMALL_SAMPLE} flags or more.`}</span>}
                            {!area.isLow && area.decided > 0 && area.isSmall && <span className="body-sm" style={subtle}>{`Fewer than ${SMALL_SAMPLE} flags, too few to judge.`}</span>}
                        </div>
                        {notViolation > 0 && (
                            <div style={column('var(--stack-md)')}>
                                <Heading size="xs" as="h3">{`Why ${notViolation} ${notViolation === 1 ? 'was' : 'were'} not a violation`}</Heading>
                                <ul style={{ ...column('var(--stack-md)'), margin: 0, padding: 0, listStyle: 'none' }}>
                                    {REASONS.map((reason) => {
                                        const count = area.reasons[reason] ?? 0;
                                        return (
                                            <li key={reason} style={{ ...row, justifyContent: 'space-between' }}>
                                                <span className="body-default" style={{ flex: '1 1 50%' }}>{reason}</span>
                                                <span style={{ flex: '1 1 50%', minInlineSize: 0 }}>
                                                    <Meter value={count} max={notViolation} label={reason} words={`${count} of ${notViolation}`}>
                                                        <span className="body-default">{count}</span>
                                                    </Meter>
                                                </span>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        )}
                        {area.missed > 0 && (
                            <span className="body-default">{`Supervisors added ${area.missed} ${area.missed === 1 ? 'flag' : 'flags'} the AI missed.`}</span>
                        )}
                        {note && <Quote from={note.from} text={note.text} source={`${note.from}, ${momentOf(note.at)}`} />}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, justifyContent: 'space-between', inlineSize: '100%' }}>
                        <PanelSteps noun="area" onPrevious={onPrevious} onNext={onNext} />
                        {onOpenReport && <Button appearance="default" text="Open the report" onClick={onOpenReport} />}
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

AreaPanel.propTypes = {
    /** One row of `areaRows`. */
    row: PropTypes.object.isRequired,
    /** The week, and the configuration when it isn't Live. */
    period: PropTypes.string.isRequired,
    /** What a supervisor wrote about it. */
    note: PropTypes.shape({ from: PropTypes.string, text: PropTypes.string, at: PropTypes.string }),
    /** Opens the area's report. Left out when it has none. */
    onOpenReport: PropTypes.func,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

export default AreaPanel;
