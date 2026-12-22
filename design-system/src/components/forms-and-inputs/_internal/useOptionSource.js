import { useEffect, useMemo, useRef, useState } from 'react';
import { useAsyncOptions } from '@ui-sdk/react/async-options';

/** `loadOptions` asks for this many options at a time. */
const PAGE_SIZE = 50;

/** The option's words as a string, for filtering and the input; a node label falls back to `text`. */
export const labelOf = (option) => (typeof option.label === 'string' ? option.label : option.text ?? String(option.value));

/**
 * Where a picker's options come from: the `options` it was given, or pages
 * from `loadOptions`, plus any the user created.
 *
 * With a loader, ui-sdk's `useAsyncOptions` does the loading: the first page as
 * the list opens and again whenever `filter` changes, and the next page through
 * `paging.loadMore`, which the list's `onLoadMore` calls. A newer request aborts
 * the one before it, so a late answer never replaces a newer one.
 *
 * Every option seen stays known by value, so a picked value keeps its label
 * after it leaves the list (a new search, a new page).
 *
 * @param {object} options
 * @param {Array} options.options the given options, when there is no loader
 * @param {Function} [options.loadOptions] `(text, { offset, limit, signal })` → `Promise<{ options, total }>`
 * @param {string} options.filter the typed text
 * @param {boolean} [options.composing] an input method is still writing `filter`; the load waits for the finished word
 * @param {boolean} options.shown the list is open
 */
export default function useOptionSource({ options, loadOptions, filter, composing = false, shown }) {
    const [created, setCreated] = useState([]);
    const hasLoader = Boolean(loadOptions);
    // What ui-sdk's helper doesn't keep: how many options there are in all, how
    // many are in (a server may send short pages), and which page was asked for last.
    const pages = useRef({ total: 0, count: 0, asked: 0 });
    const loaded = useAsyncOptions(async (text, { page, signal }) => {
        pages.current.asked = page;
        const offset = page === 0 ? 0 : pages.current.count;
        const result = await loadOptions(text, { offset, limit: PAGE_SIZE, signal });
        const count = offset + result.options.length;
        const total = result.total ?? result.options.length;
        if (!signal.aborted) Object.assign(pages.current, { total, count });
        return { items: result.options, hasMore: count < total };
        // Loads start as soon as the text changes, with no pause.
    }, { debounce: 0 });
    const { items, status, setQuery } = loaded;
    const known = useRef(new Map());
    const all = useMemo(
        () => [...(hasLoader ? items : options), ...created],
        [hasLoader, items, options, created]
    );
    all.forEach((option) => known.current.set(option.value, option));
    const optionFor = (optionValue) => known.current.get(optionValue);
    const textFor = (optionValue) => {
        const option = optionFor(optionValue);
        return option ? labelOf(option) : String(optionValue);
    };

    const addCreated = (option) => {
        setCreated((prev) => [...prev, option]);
        known.current.set(option.value, option);
    };

    /* ---------- loadOptions ---------- */
    useEffect(() => {
        if (shown && hasLoader && !composing) setQuery(filter);
    }, [shown, filter, composing, hasLoader, setQuery]);

    const busy = status === 'loading';
    const failed = status === 'error';
    const firstFailed = failed && pages.current.asked === 0;
    const loadMore = () => {
        // A failed page waits for Retry rather than asking again on every scroll.
        if (hasLoader && !failed) loaded.loadMore();
    };
    // Retry asks again for the page that failed: the first, or the next.
    const retry = () => {
        if (firstFailed) loaded.reload();
        else if (failed) loaded.loadMore();
    };

    return {
        all,
        optionFor,
        textFor,
        addCreated,
        /** Loader paging: how many are in, of how many, and whether a page is on its way. */
        paging: {
            count: items.length,
            total: pages.current.total,
            busy,
            more: hasLoader && loaded.hasMore,
            /** The last request failed: on the first page of a search, or on a later one. `retry` asks for it again. */
            failed,
            firstFailed,
            retry,
            /** The next page, for the list's `onLoadMore`: ui-sdk asks when scroll or the highlight reaches the last row. */
            loadMore,
            /** The first page is on its way and the list has nothing to show yet. */
            firstPage: hasLoader && busy && items.length === 0,
        },
    };
}
