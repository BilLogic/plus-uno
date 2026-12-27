import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import { VisuallyHidden } from '@/components';

/**
 * A load's hidden status, mounted in every state: `loading`'s words, then
 * `loaded`'s once it has been loading. A list that opens loaded says nothing,
 * and neither does a load that failed: the failure is announced by `LoadFailed`.
 * The words are set after mount, so a page that opens loading is read too.
 */
export const LoadStatus = ({ status = 'ready', loading, loaded }) => {
    const [text, setText] = useState('');
    const wasLoading = useRef(false);
    useEffect(() => {
        if (status === 'loading') {
            wasLoading.current = true;
            setText(loading);
        } else if (wasLoading.current) {
            wasLoading.current = false;
            setText(status === 'ready' ? loaded : '');
        } else if (status === 'error') {
            setText('');
        }
    }, [status, loading, loaded]);
    return <VisuallyHidden role="status">{text}</VisuallyHidden>;
};

LoadStatus.propTypes = {
    /** `loading`, `ready` or `error`. */
    status: PropTypes.oneOf(['loading', 'ready', 'error']),
    /** Said while it loads: "Loading students…". */
    loading: PropTypes.string.isRequired,
    /** Said once it has loaded: "Students loaded". */
    loaded: PropTypes.string.isRequired,
};

export default LoadStatus;
