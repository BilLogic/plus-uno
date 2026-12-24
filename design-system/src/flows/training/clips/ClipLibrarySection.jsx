import React, { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { announce } from '@ui-sdk/core';

import {
    Button,
    EmptyState,
    Illustration,
    PopupSelect,
    SearchField,
    Skeleton,
    Tabs,
    VisuallyHidden,
    Card,
    Section,
} from '@/components';

import ClipCard from './ClipCard.jsx';
import { CLIPS, COMPETENCIES } from './fixtures.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Navigation'];

/** The view tabs over the library. */
export const VIEWS = [
    { key: 'all', label: 'All' },
    { key: 'saved', label: 'Saved' },
];

/** A competency group shows this many clips; the rest wait behind See all. */
export const GROUP_LIMIT = 4;

// Cards in a row: as many as keep each card at its minimum width, with the grid gutter between.
const GRID = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-sm), 1fr))',
    gap: 'var(--grid-gutter)',
};

const subtleCount = {
    color: 'var(--ds-text-subtle)',
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 'var(--type-weight-regular)',
};

const clipWord = (n) => (n === 1 ? 'clip' : 'clips');

/** A value the caller may hold, or the library holds itself when the caller leaves it off. */
const useHeld = (value, initial, onChange) => {
    const [own, setOwn] = useState(initial);
    const held = value !== undefined ? value : own;
    const set = (next) => {
        setOwn(next);
        onChange?.(next);
    };
    return [held, set];
};

/** The text a search reads: the title, the competency and the lesson it shows. */
const searchText = (clip, competency) => [clip.title, competency?.title, clip.lesson].join(' ').toLowerCase();

/**
 * The skeletons while the clips load: three groups, at the real size of a
 * heading, its count, the lessons link (and See all in the first), and its cards.
 */
const LoadingGroups = () => (
    <div aria-busy="true" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-xl)' }}>
        {[4, 2, 4].map((cards, g) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={g} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                <div data-skeleton-group-header style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                    <Skeleton shape="text" width="var(--width-1000)" height="var(--height-150)" />
                    <Skeleton shape="text" width="4%" height="var(--height-100)" />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-xl)', marginInlineStart: 'auto' }}>
                        <Skeleton shape="text" width="var(--width-1000)" height="var(--height-100)" />
                        {g === 0 ? <Skeleton shape="rect" width="var(--width-500)" height="var(--control-md)" /> : null}
                    </div>
                </div>
                <div style={GRID}>
                    {Array.from({ length: cards }, (_, i) => (
                        // eslint-disable-next-line react/no-array-index-key
                        <Card key={i} surface="sunken" imageRatio="16:9" image={<Skeleton shape="rect" width="100%" height="100%" />}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                                <Skeleton shape="text" width="80%" height="var(--height-125)" />
                                <Skeleton shape="text" width="55%" height="var(--height-100)" />
                            </div>
                        </Card>
                    ))}
                </div>
            </div>
        ))}
    </div>
);

/** One competency group: its heading and count, the link to its lessons, See all past four, and up to four clips. */
const CompetencyGroup = ({ competency, clips, onSeeAll, onOpenLessons, onOpenClip }) => (
    <Section
        id={`clips-${competency.id}`}
        title={(
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 'var(--inline-sm)' }}>
                <span>{competency.title}</span>
                <span className="body-sm" style={subtleCount}>{`${clips.length} ${clipWord(clips.length)}`}</span>
            </span>
        )}
        actions={(
            <>
                <Button
                    appearance="link"
                    spacing="default"
                    iconBefore="book"
                    text="Lessons in this competency"
                    aria-label={`Lessons in this competency: ${competency.title}`}
                    onClick={() => onOpenLessons?.(competency.id)}
                />
                {clips.length > GROUP_LIMIT ? (
                    <Button appearance="subtle" text={`See all ${clips.length}`} onClick={() => onSeeAll(competency.id)} />
                ) : null}
            </>
        )}
    >
        <div style={GRID}>
            {clips.slice(0, GROUP_LIMIT).map((clip) => (
                <ClipCard key={clip.id} clip={clip} competency={competency} onOpen={onOpenClip} />
            ))}
        </div>
    </Section>
);

CompetencyGroup.propTypes = {
    competency: PropTypes.shape({ id: PropTypes.string.isRequired, title: PropTypes.string.isRequired }).isRequired,
    clips: PropTypes.arrayOf(PropTypes.object).isRequired,
    onSeeAll: PropTypes.func.isRequired,
    onOpenLessons: PropTypes.func,
    onOpenClip: PropTypes.func,
};

/**
 * The library of clips: view tabs (All, Saved), then Search and the Competency
 * filter on one bar, then one group of clips for each competency. Filtering,
 * searching or the Saved view drops the groups for one grid whose cards carry
 * their competency tag; the count follows the bar once a competency is picked.
 * Suggest a clip sits in the page header, outside the library.
 */
export const ClipLibrarySection = ({
    clips = CLIPS,
    competencies = COMPETENCIES,
    savedIds = [],
    status = 'ready',
    view: viewProp,
    defaultView = 'all',
    onViewChange,
    competency: competencyProp,
    defaultCompetency = 'all',
    onCompetencyChange,
    search: searchProp,
    defaultSearch = '',
    onSearchChange,
    onOpenClip,
    onOpenLessons,
    onRetry,
}) => {
    const menuId = useId();
    const libraryId = useId();
    const [view, setView] = useHeld(viewProp, defaultView, onViewChange);
    const [competencyId, setCompetency] = useHeld(competencyProp, defaultCompetency, onCompetencyChange);
    const [search, setSearch] = useHeld(searchProp, defaultSearch, onSearchChange);

    const byId = Object.fromEntries(competencies.map((c) => [c.id, c]));
    const picked = competencyId === 'all' ? null : byId[competencyId];
    const query = search.trim().toLowerCase();
    const isFiltered = Boolean(picked) || Boolean(query);

    const shown = clips.filter((clip) => (
        (view !== 'saved' || savedIds.includes(clip.id))
        && (!picked || clip.competency === picked.id)
        && (!query || searchText(clip, byId[clip.competency]).includes(query))
    ));
    const isGrouped = view === 'all' && !isFiltered;
    const isReady = status === 'ready';
    const hasNoMatches = isReady && isFiltered && shown.length === 0;

    // The count is out of the clips in this view: every clip under All, the saved ones under Saved.
    const viewTotal = view === 'saved' ? clips.filter((clip) => savedIds.includes(clip.id)).length : clips.length;
    const count = (picked || query) && isReady ? `${shown.length} of ${viewTotal} ${clipWord(viewTotal)}` : undefined;

    const resetFilters = () => {
        setCompetency('all');
        setSearch('');
    };

    // See all swaps the group (and its button) for one grid, so focus goes to the filter it just set.
    const isFocusingFilter = useRef(false);
    const seeAll = (id) => {
        isFocusingFilter.current = true;
        setCompetency(id);
    };
    useEffect(() => {
        if (!isFocusingFilter.current) return;
        isFocusingFilter.current = false;
        document.getElementById(libraryId)?.querySelector('button[aria-haspopup]')?.focus();
    }, [competencyId, libraryId]);

    // The load's hidden status, always mounted, its text set after mount: "Loading clips…", then "Clips loaded".
    const [loadStatus, setLoadStatus] = useState('');
    const wasLoading = useRef(false);
    useEffect(() => {
        if (status === 'loading') {
            wasLoading.current = true;
            setLoadStatus('Loading clips…');
        } else if (wasLoading.current) {
            wasLoading.current = false;
            setLoadStatus(status === 'ready' ? 'Clips loaded' : '');
        }
    }, [status]);
    // The bar's count mounts with its text, so a filter's first count is announced here; the bar says each change after it.
    const wasPicked = useRef(Boolean(picked));
    useEffect(() => {
        if (picked && !wasPicked.current && count) announce(count);
        wasPicked.current = Boolean(picked);
    }, [picked, count]);

    // The search result count is announced once per settled change, nothing on mount.
    const lastQuery = useRef(query);
    useEffect(() => {
        if (lastQuery.current === query) return;
        lastQuery.current = query;
        if (query && count) announce(count);
    }, [query, count]);

    // Only the drawn sentence is built: a search inside a competency.
    const noMatchText = query && picked ? `Nothing for “${search.trim()}” in ${picked.title}. Try another word or reset the filters.` : undefined;

    const body = () => {
        if (status === 'loading') return <LoadingGroups />;
        if (status === 'error') {
            return (
                <div role="alert">
                    <EmptyState
                        image={<Illustration scene="couldnt-load" size={240} />}
                        header="Could not load clips"
                        description="Something went wrong loading the clip library. Try again."
                        primaryAction={<Button appearance="default" text="Try again" onClick={onRetry} />}
                    />
                </div>
            );
        }
        if (hasNoMatches) {
            return (
                <EmptyState
                    image={<Illustration scene="no-matches" size={240} />}
                    header="No clips match"
                    description={noMatchText}
                    primaryAction={<Button appearance="default" text="Reset filters" onClick={resetFilters} />}
                />
            );
        }
        if (shown.length === 0 && view === 'saved') {
            return (
                <EmptyState
                    icon="bookmark"
                    header="Nothing saved yet"
                    description="Open a clip and choose Save. Saved clips wait here."
                    primaryAction={<Button appearance="default" text="Browse all clips" onClick={() => setView('all')} />}
                />
            );
        }
        if (isGrouped) {
            return competencies
                .map((c) => ({ competency: c, clips: shown.filter((clip) => clip.competency === c.id) }))
                .filter((g) => g.clips.length > 0)
                .map((g) => (
                    <CompetencyGroup
                        key={g.competency.id}
                        competency={g.competency}
                        clips={g.clips}
                        onSeeAll={seeAll}
                        onOpenLessons={onOpenLessons}
                        onOpenClip={onOpenClip}
                    />
                ));
        }
        return (
            <div style={GRID}>
                {shown.map((clip) => (
                    <ClipCard key={clip.id} clip={clip} competency={byId[clip.competency]} hasCompetencyTag onOpen={onOpenClip} />
                ))}
            </div>
        );
    };

    return (
        <>
            <Section
                id={libraryId}
                title="Clip library"
                layout={isReady && isGrouped && !hasNoMatches ? 'subsections' : 'single'}
                views={(
                    <Tabs appearance="pill" value={view} onValueChange={setView} aria-label="Clips">
                        {VIEWS.map((v) => <Tabs.Tab key={v.key} value={v.key}>{v.label}</Tabs.Tab>)}
                    </Tabs>
                )}
                search={<SearchField placeholder="Search clips" spacing="compact" value={search} onValueChange={setSearch} />}
                filters={[{
                    key: 'competency',
                    label: 'Competency',
                    text: picked ? picked.title : 'All',
                    isSelected: Boolean(picked),
                    menu: (trigger) => (
                        <PopupSelect
                            id={menuId}
                            label="Competency"
                            trigger={trigger}
                            value={competencyId}
                            options={[{ value: 'all', label: 'All' }, ...competencies.map((c) => ({ value: c.id, label: c.title }))]}
                            onValueChange={setCompetency}
                            isSearchable={false}
                            marker="check"
                        />
                    ),
                }]}
                count={count}
                onClearAll={resetFilters}
                hasNoMatches={hasNoMatches}
            >
                {body()}
            </Section>
            <VisuallyHidden role="status">{loadStatus}</VisuallyHidden>
        </>
    );
};

const clipShape = PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    length: PropTypes.string.isRequired,
    by: PropTypes.string.isRequired,
    level: PropTypes.string.isRequired,
    competency: PropTypes.string.isRequired,
    lesson: PropTypes.string,
});

ClipLibrarySection.propTypes = {
    /** Every clip in the library, newest first; each names its `competency` by id. */
    clips: PropTypes.arrayOf(clipShape),
    /** The competencies, in the order the library groups them: `id`, `title`, CompetencyTag `subject`, thumbnail `color`. */
    competencies: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.string.isRequired,
        subject: PropTypes.string.isRequired,
        color: PropTypes.string.isRequired,
    })),
    /** The ids of the clips the tutor saved, for the Saved view. */
    savedIds: PropTypes.arrayOf(PropTypes.string),
    /** `ready`, `loading` (the bar stays live; the clips draw as skeletons) or `error`. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** The view tab, `all` or `saved`. When omitted, the library holds its own, from `defaultView`. */
    view: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** The view the library opens on when it holds its own. */
    defaultView: PropTypes.oneOf(VIEWS.map((v) => v.key)),
    /** Called with the view's key when the tab changes. */
    onViewChange: PropTypes.func,
    /** The competency filter: `all` or a competency id. When omitted, the library holds its own, from `defaultCompetency`. */
    competency: PropTypes.string,
    /** The competency the library opens on when it holds its own. */
    defaultCompetency: PropTypes.string,
    /** Called with `all` or a competency id when the filter changes (the menu, See all, Reset filters). */
    onCompetencyChange: PropTypes.func,
    /** The search text. When omitted, the library holds its own, from `defaultSearch`. */
    search: PropTypes.string,
    /** The search text the library opens with when it holds its own. */
    defaultSearch: PropTypes.string,
    /** Called with the search text on every edit. */
    onSearchChange: PropTypes.func,
    /** Called with a clip's id when its card is opened. */
    onOpenClip: PropTypes.func,
    /** Called with a competency id from its "Lessons in this competency" button. */
    onOpenLessons: PropTypes.func,
    /** Try again, when the clips could not load. */
    onRetry: PropTypes.func,
};

export default ClipLibrarySection;
