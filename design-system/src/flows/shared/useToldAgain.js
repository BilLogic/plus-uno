import { useEffect, useState } from 'react';

/**
 * Whether to show the message for the latest failure, given how many times it
 * has happened. A message already on the page is not read out again, so when
 * `times` changes this is false for one render: the message leaves, comes back
 * as a new one, and a screen reader says it again. Before you start does the
 * same for a second failed agreement, through its `saving` status.
 */
export const useToldAgain = (times) => {
    const [told, setTold] = useState(times);
    useEffect(() => { setTold(times); }, [times]);
    return told === times;
};

export default useToldAgain;
