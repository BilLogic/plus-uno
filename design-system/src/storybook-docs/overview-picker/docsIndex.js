import { useEffect, useState } from 'react';

/**
 * The overview pickers list what Storybook's own index lists, so a new page is
 * linked the day it is added. The index sits beside the preview frame, in
 * `storybook dev` and in the built site, in sidebar order.
 */
let request;

const load = () => {
    request ??= fetch('index.json')
        .then((response) => {
            if (!response.ok) throw new Error(`index.json answered ${response.status}`);
            return response.json();
        })
        .then(({ entries }) => Object.values(entries))
        .catch((error) => {
            request = undefined;
            throw error;
        });
    return request;
};

/** `{ entries, failed }`: `entries` is null until the index has arrived. */
export const useDocsIndex = () => {
    const [state, setState] = useState({ entries: null, failed: false });
    useEffect(() => {
        let live = true;
        load().then(
            (entries) => live && setState({ entries, failed: false }),
            () => live && setState({ entries: null, failed: true }),
        );
        return () => { live = false; };
    }, []);
    return state;
};

/** Docs pages under a sidebar root, each with its title split after the root. */
export const pagesUnder = (entries, root) => (entries ?? [])
    .filter((entry) => entry.type === 'docs' && entry.title.startsWith(`${root}/`))
    .map((entry) => ({ ...entry, path: entry.title.slice(root.length + 1).split('/') }));

/** `[[key, items]]` in first-seen order. */
export const groupBy = (items, keyOf) => {
    const groups = new Map();
    for (const item of items) {
        const key = keyOf(item);
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(item);
    }
    return [...groups];
};

/** The stories a docs page is written from, in file order. */
export const storiesOf = (entries, page) => {
    const files = [page.importPath, ...(page.storiesImports ?? [])];
    return (entries ?? []).filter((entry) => entry.type === 'story' && (entry.title === page.title || files.includes(entry.importPath)));
};
