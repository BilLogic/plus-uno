import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';

import { CloseButton, LinkButton } from '@/components';
import { Modal } from '@/templates';

import InPlaceModalLayer from '../../shared/InPlaceModalLayer.jsx';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Common actions', 'Notifications'];

/** The Help Center article the subtitle's Learn more opens (Handoff Spec, "Learn more"). */
export const CALENDAR_HELP_URL = 'https://app.notion.com/p/3b4b7cca4982812088f7cde4b758ab8e';

/**
 * Calendar Sync: one Passive Modal that opens in the same subscribe-only state
 * from every entry point. Its subtitle is the PRD's line with a persistent
 * Learn more link that opens the Help Center article in a new tab.
 *
 * It draws in place (`inline`) on the flows' in-place Modal layer, as the
 * sign-up Modal does: the host makes what is behind it inert and hands focus
 * back when it closes. Open, it focuses its Close button, and Escape closes it.
 */
const CalendarSyncModal = ({ show = false, onClose }) => {
    const closeButton = useRef(null);

    useEffect(() => {
        if (show) closeButton.current?.focus();
    }, [show]);

    return (
        <InPlaceModalLayer show={show} onClose={onClose}>
            <Modal
                show={show}
                inline
                screenWidth="100%"
                screenHeight="100%"
                width="6-col"
                title="Calendar Sync"
                description={(
                    <>
                        Automatically sync all of your sessions to your favorite calendar app.{' '}
                        <LinkButton appearance="link" href={CALENDAR_HELP_URL} target="_blank" rel="noopener">
                            Learn more
                        </LinkButton>
                    </>
                )}
                onClose={onClose}
                // The header's Close, drawn here so the Modal can hand it focus on open.
                showCloseButton={false}
                headerActions={<CloseButton ref={closeButton} label="Close" onClick={onClose} />}
                showBottomButtons={false}
            >
                {/* Template stage: the two calendar tiles and the Google state fill this slot next. */}
                <div />
            </Modal>
        </InPlaceModalLayer>
    );
};

CalendarSyncModal.propTypes = {
    /** Whether the Modal is open. */
    show: PropTypes.bool,
    /** Close, Escape or a press on the Blanket. */
    onClose: PropTypes.func,
};

export default CalendarSyncModal;
