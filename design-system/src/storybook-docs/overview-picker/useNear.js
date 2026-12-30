import { useEffect, useState } from 'react';

/** Whether an element is within a couple of screens of the viewport. */
export const useNear = (ref) => {
    const [near, setNear] = useState(false);
    useEffect(() => {
        if (typeof IntersectionObserver === 'undefined' || !ref.current) return undefined;
        const observer = new IntersectionObserver(
            (entries) => setNear(entries[entries.length - 1].isIntersecting),
            { rootMargin: '1200px 0px' }, /* docs-literal: not a size on the page; how far outside the viewport a picture stays loaded */
        );
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [ref]);
    return near;
};
