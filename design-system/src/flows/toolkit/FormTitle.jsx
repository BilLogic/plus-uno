import React from 'react';
import PropTypes from 'prop-types';

import { Heading, PageHeader } from '@/components';

import { sessionLine } from '../shared/sessionTimes.js';

/** A session form's header: the page title, and under it which session it is about. */
const FormTitle = ({ title, session, aside }) => (
    <PageHeader
        disableTitleStyles
        title={(
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                    <Heading size="xxl">{title}</Heading>
                    {aside}
                </span>
                <span className="body-default" style={{ color: 'var(--ds-text-subtle)' }}>{sessionLine(session)}</span>
            </div>
        )}
    />
);

FormTitle.propTypes = {
    title: PropTypes.string.isRequired,
    session: PropTypes.shape({ school: PropTypes.string, teacher: PropTypes.string, date: PropTypes.string, time: PropTypes.string }).isRequired,
    /** Drawn beside the title. */
    aside: PropTypes.node,
};

export default FormTitle;
