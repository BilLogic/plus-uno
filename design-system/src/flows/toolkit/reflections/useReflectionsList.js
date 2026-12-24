import { useMemo, useState } from 'react';

const FIRST = { view: 'all', sort: undefined, page: undefined };

/**
 * How the tutor left the Reflections list: its view, sort and page. A page
 * that replaces the list with a form calls this above both, so the list comes
 * back as it was. `listProps` goes to the page; `reset` starts the list over.
 *
 * @returns {{ listProps: object, reset: () => void }}
 */
const useReflectionsList = () => {
    const [list, setList] = useState(FIRST);
    return useMemo(() => {
        const change = (key) => (value) => setList((all) => ({ ...all, [key]: value }));
        return {
            listProps: { ...list, onViewChange: change('view'), onSortChange: change('sort'), onPageChange: change('page') },
            reset: () => setList(FIRST),
        };
    }, [list]);
};

export default useReflectionsList;
