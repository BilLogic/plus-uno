import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Button,
    Card,
    CheckboxGroup,
    EmptyState,
    Facts,
    HeadingContextProvider,
    Illustration,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    PanelOverlay,
    Section,
    Skeleton,
    StatusTag,
    useBlockedSubmit,
} from '@/components';
import { isSecondHalf } from '@/lib/onePress';

import GonePanel from '../../shared/GonePanel.jsx';
import { useGoneWhileOpen } from '../../shared/useGoneWhileOpen.js';
import { useRowPanel } from '../../shared/useRowPanel.js';
import { dateLabel, dateOf } from '../../toolkit/sessions/slotDates.js';
import { ClipThumbnail } from '../../training/clips/ClipCard.jsx';
import { column, PanelSteps, row, subtle, titleIn } from '../sessions/panelPieces.jsx';
import SessionsToolbar from '../sessions/SessionsToolbar.jsx';
import { LoadFailed } from '../sessions/tableStates.jsx';
import HighlightCard, { SourceMark, standingOf, suggestedBy } from './HighlightCard.jsx';
import { DAY_OF_REMINDER, DAYS_TO_ANSWER, PLACES, SKILLS, SOURCES } from './highlightFixtures.js';
import { ClipStill } from './RecordingPlayer.jsx';
import { formatAt } from './reviewModel.js';
import StudentCheck from './StudentCheck.jsx';
import { needsYes } from './useHighlights.jsx';

/** The patterns this Part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Filtering', 'Search', 'Empty', 'Loading', 'Errors', 'Common actions', 'Notifications'];

const ALL = 'all';
const firstNameOf = (name) => name.split(' ')[0];

const STATUSES = [
    { value: 'approve', label: 'To approve' },
    { value: 'waiting', label: 'Waiting on tutor' },
    { value: 'shared', label: 'Shared' },
    { value: 'private', label: 'Not shared' },
];
const SOURCE_OPTIONS = [{ value: ALL, label: 'All' }, ...SOURCES.map((value) => ({ value, label: value }))];
const SKILL_OPTIONS = [{ value: ALL, label: 'All' }, ...SKILLS.map((value) => ({ value, label: value }))];

const GRID = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, var(--card-min-width-sm)), 1fr))', gap: 'var(--grid-gutter)', alignItems: 'stretch' };

const matches = (h, query) => [h.title, h.tutor, h.school, h.skill, h.why, h.quote].some((text) => text?.toLowerCase().includes(query));

const EMPTY = {
    approve: { header: 'No highlights to approve', description: 'Add one from any recording you review, or wait for the next suggestion.' },
    waiting: { header: 'No clips waiting on a tutor', description: 'Clips you approve for sharing wait here for the tutor’s yes.' },
    shared: { header: 'No shared clips yet', description: 'A clip shows here once its tutor says yes.' },
    private: { header: 'Every clip was shared', description: 'Clips a tutor kept private, or never answered about, show here.' },
};

/** One highlight, open: its clip and words, then where it goes. */
const HighlightPanel = ({ highlight, picks, onPicks, onDecide, onPrevious, onNext, onClose }) => {
    const [isAsked, setIsAsked] = useState(false);
    const [isChecked, setIsChecked] = useState(false);
    // The check is of one clip, so it never carries over to the next.
    useEffect(() => {
        setIsAsked(false);
        setIsChecked(false);
    }, [highlight.id]);
    const formRef = useRef(null);
    const { showFirstField } = useBlockedSubmit(formRef);
    const first = firstNameOf(highlight.tutor);
    const standing = standingOf(highlight);
    const isOpen = highlight.status === 'approve';
    const asks = needsYes(picks);

    const approve = (event) => {
        if (isSecondHalf(event)) return;
        if (picks.length === 0 || (asks && !isChecked)) {
            setIsAsked(true);
            showFirstField();
        } else onDecide(picks);
    };

    return (
        <HeadingContextProvider value={2}>
            <PanelContainer data-highlight-panel="">
                <PanelHeader title={highlight.title} actions={<PanelCloseAction onClick={onClose} />} />
                {/* With nothing to press in it, the body takes focus itself, so it scrolls by key. */}
                <PanelBody {...(isOpen ? {} : { tabIndex: 0, role: 'group', 'aria-label': 'Highlight details' })}>
                    <div style={column('var(--stack-xl)')}>
                        <div style={{ position: 'relative', aspectRatio: '16 / 9', overflow: 'hidden', borderRadius: 'var(--radius-md)' }}>
                            <ClipThumbnail length={formatAt(highlight.length)} color="gray" still={<ClipStill tutor={highlight.tutor} />} />
                        </div>
                        {standing && <div><StatusTag appearance={standing.appearance}>{standing.text}</StatusTag></div>}
                        {highlight.quote && <p className="body-default" style={{ margin: 0 }}>{`“${highlight.quote}”`}</p>}
                        <Facts
                            items={[
                                { label: 'Tutor', value: highlight.tutor },
                                { label: 'Session', value: `${highlight.school}, ${dateLabel(dateOf(highlight.session))}` },
                                { label: 'Skill', value: highlight.skill },
                                { label: 'From', value: <span style={row}><SourceMark source={highlight.source} by={highlight.by} />{suggestedBy(highlight)}</span> },
                                ...(highlight.why ? [{ label: 'Why', value: highlight.why }] : []),
                                ...(!isOpen && highlight.places ? [{ label: 'Goes to', value: PLACES.filter((p) => highlight.places.includes(p.value)).map((p) => p.label).join(', ') }] : []),
                            ]}
                        />
                        {isOpen && (
                            <div ref={formRef} style={column('var(--stack-lg)')}>
                                <CheckboxGroup
                                    legend="Send it to"
                                    options={PLACES.map(({ value, label, description }) => ({ value, label, description: value === 'lesson' && highlight.lesson ? highlight.lesson : description }))}
                                    value={picks}
                                    onValueChange={onPicks}
                                    error={isAsked && picks.length === 0 ? 'Choose at least one place' : undefined}
                                />
                                {asks && <StudentCheck isChecked={isChecked} onCheckedChange={setIsChecked} isMissing={isAsked && !isChecked} wayOut={`If you see or hear one, send it only to ${first}’s coach review.`} />}
                                <span className="body-sm" style={subtle}>
                                    {asks
                                        ? `${first} is asked first and gets ${DAYS_TO_ANSWER} days, with one Slack reminder on day ${DAY_OF_REMINDER}. With no answer, it isn’t shared.`
                                        : `Only ${first} sees it, so there’s nothing to ask.`}
                                </span>
                            </div>
                        )}
                        {highlight.status === 'waiting' && (
                            <span className="body-sm" style={subtle}>{`${first} chooses whether to share it, with or without their name. They get one Slack reminder on day ${DAY_OF_REMINDER}.`}</span>
                        )}
                    </div>
                </PanelBody>
                <PanelFooter>
                    <div style={{ ...row, flexWrap: 'wrap', justifyContent: 'space-between', inlineSize: '100%' }}>
                        <PanelSteps noun="highlight" onPrevious={onPrevious} onNext={onNext} />
                        {isOpen && (
                            <div style={row}>
                                <Button appearance="default" text="Skip" onClick={(event) => { if (!isSecondHalf(event)) onDecide([]); }} data-agent-confirm="Takes it off the list" />
                                <Button
                                    appearance="primary"
                                    text={asks ? `Approve and ask ${first}` : 'Approve'}
                                    onClick={approve}
                                    data-agent-confirm={asks ? `Approves the highlight\nAsks ${first} whether it may be shared` : 'Approves the highlight'}
                                />
                            </div>
                        )}
                    </div>
                </PanelFooter>
            </PanelContainer>
        </HeadingContextProvider>
    );
};

HighlightPanel.propTypes = {
    highlight: PropTypes.object.isRequired,
    picks: PropTypes.arrayOf(PropTypes.string).isRequired,
    onPicks: PropTypes.func.isRequired,
    /** Called with the places it goes; none means it is not a highlight. */
    onDecide: PropTypes.func.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
    onClose: PropTypes.func.isRequired,
};

/**
 * Admin › Coaching, Highlights: good moments people, the AI and the research
 * team suggested, as cards. One opens in the Panel, where the supervisor picks
 * where it goes, and checks it for students' faces and names before anyone but
 * its tutor can see it. Only the tutor sees a clip until they agree to share it.
 */
const HighlightsView = ({
    held,
    defaultStatus = 'approve',
    defaultSearch = '',
    defaultSelectedId = null,
    isActive = true,
    panelContainer,
    onPanelOpenChange,
    status = 'ready',
    onRetry,
    onGoToFlags,
}) => {
    const { rows, picksOf, setPicks, decide, grid } = held;
    const [host, setHost] = useState(null);
    const [filters, setFilters] = useState({ status: defaultStatus, source: ALL, skill: ALL });
    const [search, setSearch] = useState(defaultSearch);
    const query = search.trim().toLowerCase();

    const base = rows.filter((h) => h.status === filters.status);
    const shown = base.filter((h) => (filters.source === ALL || h.source === filters.source)
        && (filters.skill === ALL || h.skill === filters.skill)
        && (!query || matches(h, query)));
    const order = shown.map((h) => h.id);
    const cardFor = (id) => host?.querySelector(`[data-highlight="${id}"]`) ?? null;
    const panel = useRowPanel({
        host,
        panel: '[data-highlight-panel]',
        order,
        linkFor: cardFor,
        fallback: () => titleIn(host),
        defaultSelectedId,
        isActive,
    });
    const selected = status === 'ready' ? shown.find((h) => h.id === panel.selectedId) ?? null : null;
    const deciding = useRef(null);
    const gone = useGoneWhileOpen({
        open: selected,
        index: panel.index,
        isGone: (h) => h.id === panel.selectedId && deciding.current !== h.id && rows.find((r) => r.id === h.id)?.status !== h.status,
        words: (h) => `“${h.title}” was already decided.`,
    });
    const isPanelOpen = Boolean(selected || gone);
    useEffect(() => { onPanelOpenChange?.(isPanelOpen); }, [isPanelOpen, onPanelOpenChange]);
    grid.current = { onPutBack: (h) => { if (isActive && filters.status === 'approve') panel.focusNext.current = () => cardFor(h.id); } };

    const setFilter = (key, value) => {
        setFilters((was) => ({ ...was, [key]: value }));
        panel.close();
    };
    const reset = () => {
        setFilters((was) => ({ ...was, source: ALL, skill: ALL }));
        setSearch('');
    };
    const isNarrowed = Boolean(query) || filters.source !== ALL || filters.skill !== ALL;

    const handleDecide = (places) => {
        const { id } = selected;
        const at = order.indexOf(id);
        const neighbor = order[at + 1] ?? order[at - 1] ?? null;
        deciding.current = id;
        decide(selected, places);
        panel.close();
        panel.focusNext.current = () => (neighbor && cardFor(neighbor)) ?? titleIn(host);
    };

    const toolbar = (
        <SessionsToolbar
            searchLabel="Search highlights"
            search={search}
            onSearch={setSearch}
            filters={[
                { key: 'status', label: 'Status', value: filters.status, options: STATUSES, onChange: (value) => setFilter('status', value) },
                { key: 'source', label: 'Suggested by', value: filters.source, options: SOURCE_OPTIONS, isSelected: filters.source !== ALL, onChange: (value) => setFilter('source', value) },
                { key: 'skill', label: 'Skill', value: filters.skill, options: SKILL_OPTIONS, isSelected: filters.skill !== ALL, onChange: (value) => setFilter('skill', value) },
            ]}
            count={isNarrowed && base.length > 0 ? `${shown.length} of ${base.length} highlights` : undefined}
            onReset={shown.length > 0 ? reset : undefined}
        />
    );

    const body = () => {
        if (status === 'error') return <LoadFailed what="Highlights" onRetry={onRetry} />;
        if (status === 'loading') {
            return (
                <div style={GRID} aria-busy="true">
                    {[0, 1, 2].map((i) => (
                        <Card key={i} surface="sunken" imageRatio="16:9" image={<Skeleton shape="rect" width="100%" height="100%" />}>
                            <div style={column('var(--stack-md)')}>
                                <Skeleton shape="text" width="80%" />
                                <Skeleton shape="text" width="55%" />
                                <Skeleton shape="text" width="90%" />
                            </div>
                        </Card>
                    ))}
                </div>
            );
        }
        if (base.length === 0) {
            return (
                <EmptyState
                    image={<Illustration scene="all-caught-up" size={160} />}
                    spacing="compact"
                    header={EMPTY[filters.status].header}
                    description={EMPTY[filters.status].description}
                    primaryAction={filters.status === 'approve' && onGoToFlags ? <Button appearance="default" text="Go to Flags" onClick={onGoToFlags} /> : undefined}
                />
            );
        }
        if (shown.length === 0) {
            return (
                <EmptyState
                    spacing="compact"
                    image={<Illustration scene="no-matches" size={160} />}
                    header={query ? `No highlights match “${search.trim()}”` : 'No highlights match these filters'}
                    primaryAction={<Button appearance="default" text="Reset filters" onClick={reset} />}
                />
            );
        }
        return (
            <div style={GRID}>
                {shown.map((h) => <HighlightCard key={h.id} highlight={h} isOpen={h.id === selected?.id} onOpen={panel.show} />)}
            </div>
        );
    };

    return (
        <div ref={setHost} data-testid="highlights" style={{ position: 'relative' }}>
            <Section title="Highlights" isTitleHidden search={toolbar} isLoading={status === 'loading'}>{body()}</Section>
            {(panelContainer ?? host) && (
                <PanelOverlay
                    open={isPanelOpen}
                    onOpenChange={(open) => { if (!open) panel.close(); }}
                    placement="end"
                    label={selected?.title ?? 'Highlight'}
                    container={panelContainer ?? host}
                    triggerRef={panel.triggerRef}
                >
                    {selected && (
                        <HighlightPanel
                            highlight={selected}
                            picks={picksOf(selected.id)}
                            onPicks={(places) => setPicks(selected.id, places)}
                            onDecide={handleDecide}
                            onPrevious={panel.previous}
                            onNext={panel.next}
                            onClose={panel.close}
                        />
                    )}
                    {!selected && gone && (
                        <GonePanel
                            title={gone.record.title}
                            icon="star"
                            header="This highlight was already decided"
                            description="Another supervisor got to it first. Their choice stands."
                            backText="Back to highlights"
                            onClose={panel.close}
                        />
                    )}
                </PanelOverlay>
            )}
        </div>
    );
};

HighlightsView.propTypes = {
    /** What `useHighlights` returns, kept by the page. */
    held: PropTypes.object.isRequired,
    /** The status filter at first: to approve, waiting on tutor, shared or not shared. */
    defaultStatus: PropTypes.oneOf(STATUSES.map(({ value }) => value)),
    /** Search text it opens with. */
    defaultSearch: PropTypes.string,
    /** The highlight open at first. */
    defaultSelectedId: PropTypes.string,
    /** False while its tab is out of sight, which closes its Panel. */
    isActive: PropTypes.bool,
    /** The positioned element the Panel floats in. Its own box when left out. */
    panelContainer: PropTypes.object,
    /** Called with whether the Panel is open when that changes. */
    onPanelOpenChange: PropTypes.func,
    /** Whether it is ready, on its way, or failed to load. */
    status: PropTypes.oneOf(['ready', 'loading', 'error']),
    /** Called when Try again is pressed after it failed to load. */
    onRetry: PropTypes.func,
    /** Leads from an empty list to the Flags tab. */
    onGoToFlags: PropTypes.func,
};

export default HighlightsView;
