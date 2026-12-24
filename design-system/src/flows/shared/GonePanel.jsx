import React from 'react';
import PropTypes from 'prop-types';

import { Button, EmptyState, PanelBody, PanelCloseAction, PanelContainer, PanelHeader } from '@/components';

/**
 * The Panel of a record that someone else dealt with while it was open: its
 * own title, then the empty state the Panel page asks for, which says what
 * happened and leads back to the list. `useGoneWhileOpen` says when to draw it.
 */
const GonePanel = ({ title, icon, header, description, backText, onClose }) => (
    <PanelContainer data-gone-panel="">
        <PanelHeader title={title} actions={<PanelCloseAction onClick={onClose} />} />
        <PanelBody>
            <EmptyState
                spacing="compact"
                icon={icon}
                header={header}
                description={description}
                primaryAction={<Button appearance="primary" text={backText} onClick={onClose} />}
            />
        </PanelBody>
    </PanelContainer>
);

GonePanel.propTypes = {
    /** The title the Panel had while the record was open, so the person knows which one went. */
    title: PropTypes.string.isRequired,
    /** The empty state's icon, a Font Awesome Free solid name. */
    icon: PropTypes.string.isRequired,
    /** What happened, as a heading. */
    header: PropTypes.string.isRequired,
    /** Why, in one line. */
    description: PropTypes.string.isRequired,
    /** The way back, named for its list: "Back to call-offs". */
    backText: PropTypes.string.isRequired,
    /** Closes the Panel: the way back and Close. */
    onClose: PropTypes.func.isRequired,
};

export default GonePanel;
