import React from 'react';
import PropTypes from 'prop-types';

import { SectionMessage } from '@/components';

/** The message at the top of a form whose Submit failed. Its footer button reads Try again meanwhile. */
const SubmitFailedMessage = ({ title }) => (
    <SectionMessage appearance="danger" title={title} dismissible={false}>
        Check your connection, then Try again. Your answers are still here.
    </SectionMessage>
);

SubmitFailedMessage.propTypes = {
    title: PropTypes.string.isRequired,
};

export default SubmitFailedMessage;
