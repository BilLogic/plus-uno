import React from 'react';
import PropTypes from 'prop-types';

import { FlagGroup, Icon } from '@/components';

/** The Flags for sends that failed after their form was closed: each stays until it is dismissed or tried again. */
const SubmitFailedFlags = ({ failures }) => (failures.length ? (
    <FlagGroup
        position="top-end"
        containerPosition="fixed"
        data-testid="submit-failed-flags"
        flags={failures.map(({ id, title, retry, dismiss }) => ({
            id,
            appearance: 'error',
            icon: <Icon name="triangle-exclamation" color="danger" />,
            defaultExpanded: true,
            sound: false,
            title,
            children: 'Check your connection, then Try again.',
            actions: [{ text: 'Try again', onClick: retry }],
            autohide: false,
            onDismiss: dismiss,
        }))}
    />
) : null);

SubmitFailedFlags.propTypes = {
    failures: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        retry: PropTypes.func.isRequired,
        dismiss: PropTypes.func.isRequired,
    })).isRequired,
};

export default SubmitFailedFlags;
