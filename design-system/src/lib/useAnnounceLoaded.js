import { useEffect, useRef } from 'react';

import { announce } from '@ui-sdk/core';

/**
 * Says `words` when what was loading is ready: a load announces both ends. For a
 * page whose loading status leaves with the skeleton, so it cannot say this itself.
 */
export const useAnnounceLoaded = (status, words) => {
    const wasLoading = useRef(false);
    useEffect(() => {
        if (status === 'loading') wasLoading.current = true;
        else if (wasLoading.current) {
            wasLoading.current = false;
            if (status === 'ready') announce(words);
        }
    }, [status, words]);
};
