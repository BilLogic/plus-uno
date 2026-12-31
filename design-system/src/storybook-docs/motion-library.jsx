import React, { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
    Button,
    Code,
    EmptyState,
    FilterMenu,
    IconButton,
    Link,
    SearchField,
    SegmentedControl,
    Tabs,
    Tag,
    Card,
} from '@/components';
import { HeadingContextProvider } from '@/lib/headingLevel';
import { SwapInPlace } from '@/lib/swapMotion';
import {
    MOTION_FAMILIES,
    MOTION_TIERS,
    MOTION_TRANSITIONS,
    filterMotionLibrary,
} from '../../../scripts/lib/tokens/motion-docs.mjs';
import { motionLibraryOf } from '../../../scripts/lib/tokens/motion-library.mjs';
import { BEAT, MotionDemo, SPEEDS, SPEED_LABELS } from './illustrations/motion.jsx';
import { useMotionReduced } from '@/lib/motionPreference';
import useAutoRepeat, { useCssPace } from './motion-library-repeat.js';
import {
    COMPONENT_SUBJECTS,
    MOTION_SCENES,
    renderComponentSubject,
} from './motion-library-subjects.jsx';
import {
    climbOneScene,
    drillScene,
    goToScene,
    stepScene,
    switchViewsScene,
} from './illustrations/motion-transitions.jsx';
import {
    addRemoveScene,
    attentionScene,
    confirmScene,
    dockScene,
    errFieldScene,
    errModalScene,
    expandScene,
    flagScene,
    floatPanelScene,
    loadScene,
    modalScene,
    popupScene,
    reorderScene,
    scrollToScene,
    swapScene,
    updateScene,
} from './illustrations/motion-transitions-place.jsx';
import { SoundCell } from './motion-section.jsx';
import { typeStyle } from './lib/type-style.js';
import { RoomyContext } from './motion-library-scenes.jsx';
import { opensOnPress } from './motion-library-live.jsx';
import './motion-library.css';

const TIER_TITLES = {
    container: 'Containers',
    pattern: 'Patterns',
    component: 'Components',
};

const CLOSING_EVENT_RE = /(?:^|-)(?:exit|close|undock|dismiss|timeout|cancel|shrink|remove|reset)$/;

const firstSentence = (text) => String(text).match(/^.*?[.!?](?=\s+[A-Z]|$)/)?.[0] ?? text;

const isClosingEvent = (event) => CLOSING_EVENT_RE.test(event?.event ?? '');

const motionTokenLabel = (token) => (String(token).startsWith('motion.') ? token : `motion.${token}`);

const spatialTokenOf = (event) =>
    event?.spatial ??
    event?.tokens?.find((t) => t.startsWith('spatial.') || t === 'linear') ??
    undefined;

const appearanceTokenOf = (event) =>
    event?.appearance ??
    event?.tokens?.find((t) => t.startsWith('appearance.') || t === 'loop') ??
    undefined;

/**
 * Productive by default; an event whose name, note or sound marks a milestone
 * or completion runs Expressive (`springFor(token, 'expressive')`).
 */
export function modeForEvent(event) {
    if (!event) return 'productive';
    if (
        event.event === 'milestone' ||
        event.sound?.token?.startsWith('done.') ||
        /\b(?:expressive|milestone)\b/i.test(event.note ?? '')
    ) {
        return 'expressive';
    }
    return 'productive';
}

/**
 * Maps each of the 14 locked transition names to its kit Do scene factory,
 * parameterized by the event's own `spatial` and `appearance` tokens.
 */
export const TRANSITION_SCENE_FACTORIES = Object.freeze({
    'Go to another area': ({ id, event }) =>
        goToScene({
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Drill into and climb back out': ({ id, event }) => {
        const tokens = {
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        };
        if (isClosingEvent(event) || event.event === 'climb') return climbOneScene(tokens);
        return drillScene(tokens);
    },
    'Switch views': ({ id, event }) =>
        switchViewsScene({
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Step to the next or previous': ({ id, event }) =>
        stepScene({
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Scroll to a spot on the page': ({ id, event }) =>
        scrollToScene({
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Swap content in place': ({ id, event }) =>
        swapScene({
            id,
            crossfade: false,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Add or remove an item': ({ id, event }) =>
        addRemoveScene({
            id,
            removing: isClosingEvent(event),
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Reorder items': ({ id, event }) =>
        reorderScene({
            id,
            spatial: spatialTokenOf(event),
        }),
    'Expand and collapse': ({ id, event }) =>
        expandScene({
            id,
            closing: isClosingEvent(event),
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Load content': ({ id, event }) =>
        loadScene({
            id,
            skeleton: true,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        }),
    'Open and close an overlay': ({ id, row, event }) => {
        const closing = isClosingEvent(event);
        const tokens = {
            id,
            closing,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        };
        if (row.name === 'Flag' || event.event.startsWith('flag-')) return flagScene(tokens);
        if (event.event === 'confirm' || event.event === 'cancel') {
            return confirmScene({
                id,
                confirm: event.event === 'confirm',
                spatial: spatialTokenOf(event),
                appearance: appearanceTokenOf(event),
            });
        }
        if (
            row.name === 'Modal' ||
            row.name === 'Blanket' ||
            event.event.startsWith('narrow-')
        ) {
            return modalScene(tokens);
        }
        return popupScene(tokens);
    },
    'Dock and undock a panel': ({ id, event }) => {
        const closing = isClosingEvent(event);
        if (event.event.startsWith('floating-') && !closing) {
            return floatPanelScene({ id, spatial: spatialTokenOf(event) });
        }
        return dockScene({
            id,
            closing,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        });
    },
    'Update a value or state': ({ id, event }) =>
        updateScene({
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
            fadeAppearance: appearanceTokenOf(event),
        }),
    'Call attention': ({ id, row, event }) => {
        const tokens = {
            id,
            spatial: spatialTokenOf(event),
            appearance: appearanceTokenOf(event),
        };
        if (row.name === 'Form' || row.name === 'Forms' || event.event === 'error') {
            return errFieldScene({ ...tokens, early: false });
        }
        if (row.name === 'Modal') {
            return errModalScene({ ...tokens, shakes: false });
        }
        return attentionScene({
            id,
            appearance: appearanceTokenOf(event),
        });
    },
});

/**
 * Builds the Do scene for a registry row's event, running on that event's own
 * `spatial` and `appearance` tokens.
 */
export function sceneForEvent(row, event) {
    const id = `${row.tier}-${row.name}-${event.event}`
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
    const factory = TRANSITION_SCENE_FACTORIES[event.transition] ?? TRANSITION_SCENE_FACTORIES['Update a value or state'];
    const base = factory({ id, row, event });
    return {
        ...base,
        id,
        title: '',
        caption: '',
        verdict: undefined,
    };
}

export { COMPONENT_SUBJECTS, MOTION_SCENES, renderComponentSubject };

/**
 * One animated card in the Motion · Library gallery.
 *
 * Plays the selected event's transition when scrolled into view and, with
 * `autoRepeat`, again after a rest for as long as it is on screen, until paused. `subject` (a node or render
 * function `(row, event, { replayKey, reduced, mode }) => node`) defaults to
 * `renderComponentSubject` so every row renders real PLUS components; a row
 * with neither a component nor a scene falls back to the kit drawing.
 */
export const MotionLibraryCard = ({
    row,
    defaultEvent,
    subject = renderComponentSubject,
    reduced,
    fastForward = 1,
    playOnInView = true,
    autoRepeat = false,
    speed = 1,
    allPaused = false,
}) => {
    const titleId = useId();
    const events = row.events ?? [];
    const initialKey =
        defaultEvent && events.some((e) => e.event === defaultEvent)
            ? defaultEvent
            : (events[0]?.event ?? '');
    const [selectedKey, setSelectedKey] = useState(initialKey);
    const [replayKey, setReplayKey] = useState(0);
    // The card's own press wins until "Pause all" or "Play all" is pressed again.
    const [own, setOwn] = useState({ all: allPaused, paused: null });
    if (own.all !== allPaused) setOwn({ all: allPaused, paused: null });
    const paused = (own.all === allPaused ? own.paused : null) ?? allPaused;
    const subjectRef = useRef(null);
    const prefersReduced = useMotionReduced();
    const isReduced = reduced ?? prefersReduced;
    // Under reduced motion nothing repeats: the card waits for its Play button.
    // A menu or picker moves when the reader presses it, so there is nothing to repeat.
    const onPress = opensOnPress(row);
    const repeats = autoRepeat && !isReduced && !onPress;

    const activeEvent = events.find((e) => e.event === selectedKey) ?? events[0];
    const mode = modeForEvent(activeEvent);
    const scenes = useMemo(
        () => (activeEvent ? [sceneForEvent(row, activeEvent)] : []),
        [row, activeEvent],
    );

    const rate = fastForward * speed;
    useAutoRepeat(subjectRef, {
        enabled: repeats && !paused && Boolean(activeEvent),
        rest: (BEAT * 3000) / rate,
        onRepeat: () => setReplayKey((n) => n + 1),
    });

    useCssPace(subjectRef, { rate: speed, paused: repeats && paused });

    if (!activeEvent) return null;

    const handleSelectEvent = (nextKey) => {
        setSelectedKey(String(nextKey));
        setReplayKey(0);
    };

    const handleReplay = () => {
        setReplayKey((n) => n + 1);
    };

    const customSubject =
        typeof subject === 'function'
            ? subject(row, activeEvent, { replayKey, reduced, mode, fastForward: rate, playOnInView })
            : subject;

    return (
        <Card
            role="group"
            aria-labelledby={titleId}
            minWidth="var(--card-min-width-md)"
            data-motion-card={`${row.tier}:${row.name}`}
            data-tier={row.tier}
            data-active-event={activeEvent.event}
            data-active-mode={mode}
            data-active-transition={activeEvent.transition}
            header={
                <div className="plus-container-card-header--default">
                    <div className="plus-container-card-heading">
                        <span id={titleId} className="plus-container-card-title">
                            {row.name}
                        </span>
                    </div>
                    <div className="plus-container-card-actions">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                            {repeats && (
                                <IconButton
                                    icon={paused ? 'play' : 'pause'}
                                    appearance="subtle"
                                    spacing="compact"
                                    label={paused ? `Play ${row.name} motion` : `Pause ${row.name} motion`}
                                    data-motion-pause
                                    onClick={() => setOwn({ all: allPaused, paused: !paused })}
                                />
                            )}
                            <IconButton
                                icon={reduced ? 'play' : 'rotate-right'}
                                appearance="subtle"
                                spacing="compact"
                                label={
                                    reduced
                                        ? `Play ${row.name} ${activeEvent.event} motion once`
                                        : `Replay ${row.name} ${activeEvent.event} motion`
                                }
                                data-motion-replay
                                onClick={handleReplay}
                            />
                        </div>
                    </div>
                </div>
            }
            footer={
                row.href ? (
                    <Link href={row.href}>Motion section</Link>
                ) : null
            }
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--card-stack-md)' }}>
                <Tabs
                    appearance="pill"
                    spacing="compact"
                    aria-label="Event"
                    value={activeEvent.event}
                    onValueChange={handleSelectEvent}
                >
                    {events.map((e) => (
                        <Tabs.Tab key={e.event} value={e.event}>
                            {e.event}
                        </Tabs.Tab>
                    ))}
                </Tabs>

                <div ref={subjectRef} data-motion-card-subject>
                    {customSubject ?? (
                        <MotionDemo
                            scenes={scenes}
                            mode={mode}
                            loop={false}
                            playOnInView={playOnInView}
                            replayKey={replayKey}
                            controls={false}
                            reduced={reduced}
                            fastForward={rate}
                        />
                    )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 'var(--inline-sm)',
                            ...typeStyle('body-sm'),
                            color: 'var(--ds-text-subtle)',
                        }}
                    >
                        <span>{activeEvent.transition}</span>
                        {onPress && <span>· press the demo to play it</span>}
                        {mode === 'expressive' && <Tag color="purple">expressive</Tag>}
                    </div>

                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 'var(--inline-sm)',
                        }}
                    >
                        {activeEvent.tokens.map((t) => (
                            <Code key={t}>{motionTokenLabel(t)}</Code>
                        ))}
                    </div>

                    {activeEvent.note && (
                        <p
                            style={{
                                margin: 0,
                                ...typeStyle('body-sm'),
                                color: 'var(--ds-text-subtle)',
                            }}
                        >
                            {firstSentence(activeEvent.note)}
                        </p>
                    )}

                    {activeEvent.sound && (
                        <div style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>
                            <SoundCell sound={activeEvent.sound} />
                        </div>
                    )}
                </div>
            </div>
        </Card>
    );
};

MotionLibraryCard.propTypes = {
    row: PropTypes.shape({
        name: PropTypes.string.isRequired,
        tier: PropTypes.oneOf(MOTION_TIERS).isRequired,
        href: PropTypes.string,
        transitions: PropTypes.arrayOf(PropTypes.string),
        families: PropTypes.arrayOf(PropTypes.string),
        sounds: PropTypes.arrayOf(PropTypes.string),
        events: PropTypes.arrayOf(
            PropTypes.shape({
                event: PropTypes.string.isRequired,
                transition: PropTypes.string.isRequired,
                spatial: PropTypes.string,
                appearance: PropTypes.string,
                tokens: PropTypes.arrayOf(PropTypes.string).isRequired,
                note: PropTypes.string,
                sound: PropTypes.object,
            }),
        ).isRequired,
    }).isRequired,
    defaultEvent: PropTypes.string,
    subject: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
    reduced: PropTypes.bool,
    fastForward: PropTypes.number,
    playOnInView: PropTypes.bool,
    autoRepeat: PropTypes.bool,
    speed: PropTypes.number,
    allPaused: PropTypes.bool,
};

const BLANK_FILTERS = Object.freeze({
    tiers: [],
    transitions: [],
    families: [],
    sounds: [],
});

/* A card is large when its demo draws a whole screen or dialog, wide when it draws a
 * table, and small otherwise. Sizes follow what is drawn, not the tier. */
const HERO_ROWS = new Set(['container:Frame', 'container:Modal', 'container:Page', 'pattern:Navigation', 'component:Sidebar']);
const WIDE_ROWS = new Set(['component:DynamicTable', 'component:TreeTable', 'component:FileItem', 'component:FileUpload', 'component:ProgressTracker', 'component:NavigationMenu', 'component:Cascader', 'component:AiNoteCleanup', 'component:TimeTracks', 'component:Canvas', 'container:Blanket']);
const sizeOf = (row) => {
    const key = `${row.tier}:${row.name}`;
    if (HERO_ROWS.has(key)) return 'hero';
    return WIDE_ROWS.has(key) ? 'wide' : 'small';
};

/**
 * Packs rows, in their given order, into bands that always fill the width, so no
 * filter or column count leaves an empty cell. A screen takes a band to itself,
 * so it fills the width and the band takes its height.
 */
export function packBento(rows, columns) {
    const bands = [];
    let open = [];
    let used = 0;
    const close = () => {
        if (open.length) bands.push({ cells: open });
        open = [];
        used = 0;
    };
    rows.forEach((row) => {
        const size = columns === 1 ? 'small' : sizeOf(row);
        const span = { hero: columns, wide: 2, small: 1 }[size];
        if (used + span > columns) close();
        open.push({ row, size, span });
        used += span;
        if (used >= columns) close();
    });
    close();
    // A lone small tile stretched across the page reads as empty: share the band above.
    bands.forEach((band, i) => {
        const prior = bands[i - 1];
        if (columns >= 3 && band.cells.length === 1 && band.cells[0].size === 'small' && prior?.cells.length === 3) {
            band.cells.unshift(prior.cells.pop());
        }
    });
    return bands;
}

const columnsFor = (width) => (width >= 840 ? 3 : width >= 560 ? 2 : 1);

/** The bento itself: it repacks when the cards or the width change. */
const BentoGrid = ({ rows, renderCard }) => {
    const ref = useRef(null);
    const [columns, setColumns] = useState(3);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const measure = () => setColumns(columnsFor(el.clientWidth));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    const tile = (cell) => (
        <div
            key={`${cell.row.tier}:${cell.row.name}`}
            className="sb-ds-bento__tile"
            data-size={cell.size}
            style={{ flexGrow: cell.span, flexBasis: 0 }}
        >
            <RoomyContext.Provider value={cell.size === 'hero'}>{renderCard(cell.row)}</RoomyContext.Provider>
        </div>
    );
    return (
        <div ref={ref} className="sb-ds-bento" data-columns={columns}>
            {packBento(rows, columns).map((band) => (
                <div key={band.cells[0].row.name} className="sb-ds-bento__band">
                    {band.cells.map(tile)}
                </div>
            ))}
        </div>
    );
};

BentoGrid.propTypes = {
    rows: PropTypes.arrayOf(MotionLibraryCard.propTypes.row).isRequired,
    renderCard: PropTypes.func.isRequired,
};

/**
 * The Motion · Library gallery: one animated card per row in the motion
 * registry, grouped containers → patterns → components when no tier filter is
 * active, with search by name and facet filters for tier, transition, token
 * family and sound.
 */
export const MotionLibrary = ({
    rows: rowsProp,
    renderSubject,
    reduced,
    fastForward = 1,
    playOnInView = true,
    autoRepeat = true,
}) => {
    const [speed, setSpeed] = useState(1);
    const [allPaused, setAllPaused] = useState(false);
    const prefersReduced = useMotionReduced();
    const repeats = autoRepeat && !(reduced ?? prefersReduced);
    const baseRows = useMemo(() => rowsProp ?? motionLibraryOf(), [rowsProp]);
    const [query, setQuery] = useState('');
    const [appliedFilters, setAppliedFilters] = useState(BLANK_FILTERS);

    const soundTokens = useMemo(
        () => [...new Set(baseRows.flatMap((r) => r.sounds ?? []))].sort(),
        [baseRows],
    );

    const categories = useMemo(() => {
        const list = [
            {
                id: 'tiers',
                label: 'Tier',
                options: MOTION_TIERS.map((tier) => ({
                    value: tier,
                    label: TIER_TITLES[tier] ?? tier,
                })),
            },
            {
                id: 'transitions',
                label: 'Transition',
                options: [...MOTION_TRANSITIONS],
            },
            {
                id: 'families',
                label: 'Token family',
                options: [...MOTION_FAMILIES],
            },
        ];
        if (soundTokens.length > 0) {
            list.push({
                id: 'sounds',
                label: 'Sound',
                options: soundTokens.map((token) => ({
                    value: token,
                    label: `sound.${token}`,
                })),
            });
        }
        return list;
    }, [soundTokens]);

    const filteredRows = useMemo(
        () =>
            filterMotionLibrary(baseRows, {
                query,
                tiers: appliedFilters.tiers,
                transitions: appliedFilters.transitions,
                families: appliedFilters.families,
                sounds: appliedFilters.sounds,
            }),
        [baseRows, query, appliedFilters],
    );

    const appliedFilterCount = useMemo(
        () =>
            Object.values(appliedFilters).reduce(
                (sum, picked) => sum + (picked?.length ?? 0),
                0,
            ),
        [appliedFilters],
    );
    const hasQuery = query.trim().length > 0;
    const isFiltered = hasQuery || appliedFilterCount > 0;
    const hasTierFilter = (appliedFilters.tiers?.length ?? 0) > 0;

    const groups = useMemo(
        () =>
            MOTION_TIERS.map((tier) => ({
                tier,
                title: TIER_TITLES[tier] ?? tier,
                rows: filteredRows.filter((r) => r.tier === tier),
            })).filter((g) => g.rows.length > 0),
        [filteredRows],
    );

    const handleResetAll = () => {
        setQuery('');
        setAppliedFilters(BLANK_FILTERS);
    };

    const renderCards = (cardRows) => (
        <BentoGrid
            rows={cardRows}
            renderCard={(row) => (
                <MotionLibraryCard
                    row={row}
                    subject={renderSubject}
                    reduced={reduced}
                    fastForward={fastForward}
                    playOnInView={playOnInView}
                    autoRepeat={autoRepeat}
                    speed={speed}
                    allPaused={allPaused}
                />
            )}
        />
    );

    const swapKey = `${query.trim().toLowerCase()}|${JSON.stringify(appliedFilters)}`;

    let resultsContent;
    if (filteredRows.length === 0) {
        resultsContent = (
            <HeadingContextProvider value={2}>
                <EmptyState
                    spacing="compact"
                    icon="magnifying-glass"
                    header="No motion matches these filters"
                    description="Reset the filters to see every container, pattern and component."
                    primaryAction={
                        <Button
                            text="Reset filters"
                            appearance="default"
                            spacing="default"
                            onClick={handleResetAll}
                        />
                    }
                />
            </HeadingContextProvider>
        );
    } else if (hasTierFilter) {
        resultsContent = renderCards(filteredRows);
    } else {
        resultsContent = (
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 'var(--stack-2xl)',
                }}
            >
                {groups.map((group) => (
                    <section
                        key={group.tier}
                        data-motion-tier-group={group.tier}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-xl)',
                        }}
                    >
                        <h3 style={{ margin: 0, ...typeStyle('heading-md'), color: 'var(--ds-text)' }}>
                            {group.title}
                        </h3>
                        {renderCards(group.rows)}
                    </section>
                ))}
            </div>
        );
    }

    return (
        <div
            className="not-prose"
            data-motion-library
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-xl)',
            }}
        >
            <div
                data-motion-library-bar
                className="sb-ds-motion-bar"
                style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 'var(--inline-md)',
                }}
            >
                <span
                    role="status"
                    aria-live="polite"
                    data-motion-library-count
                    style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}
                >
                    {`${filteredRows.length} of ${baseRows.length}`}
                </span>
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 'var(--inline-sm)',
                        marginInlineStart: 'auto',
                    }}
                >
                    {isFiltered && filteredRows.length > 0 && (
                        <Button
                            text="Reset filters"
                            appearance="subtle"
                            spacing="default"
                            onClick={handleResetAll}
                        />
                    )}
                    {repeats && <SegmentedControl
                        label="Playback speed"
                        spacing="compact"
                        value={String(speed)}
                        onValueChange={(value) => setSpeed(Number(value))}
                        options={SPEEDS.map((s, i) => ({ value: String(s), label: SPEED_LABELS[i] }))}
                    />}
                    {repeats && (
                        <Button
                            text={allPaused ? 'Play all' : 'Pause all'}
                            iconBefore={allPaused ? 'play' : 'pause'}
                            appearance="default"
                            spacing="compact"
                            onClick={() => setAllPaused((p) => !p)}
                        />
                    )}
                    <SearchField
                        placeholder="Search by name"
                        spacing="compact"
                        value={query}
                        onValueChange={setQuery}
                    />
                    <FilterMenu
                        label="Filters"
                        categories={categories}
                        value={appliedFilters}
                        onApply={(next) => setAppliedFilters({ ...BLANK_FILTERS, ...next })}
                        width="4-col"
                    />
                </div>
            </div>

            <SwapInPlace swapKey={swapKey} reducedMotion={reduced}>
                {resultsContent}
            </SwapInPlace>
        </div>
    );
};

MotionLibrary.propTypes = {
    rows: PropTypes.arrayOf(MotionLibraryCard.propTypes.row),
    renderSubject: PropTypes.oneOfType([PropTypes.node, PropTypes.func]),
    reduced: PropTypes.bool,
    fastForward: PropTypes.number,
    playOnInView: PropTypes.bool,
    autoRepeat: PropTypes.bool,
};

export default MotionLibrary;
