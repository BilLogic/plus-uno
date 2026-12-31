/**
 * Motion · Library scenes: the container and pattern cards (and the components
 * that need the app around them) drawn with real PLUS components on PLUS
 * tutoring content, moving on the event's own registry token.
 *
 * Each scene is `({ event, step, spec }) => node`. `step` goes from `start` to
 * `landing`; `spec` is the transition read from the event's token. A scene is a
 * picture: the stage renders it `inert`, so nothing in it takes focus or adds a
 * second page landmark.
 */
import React, { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { motion } from 'motion/react';
import {
    AiChat,
    Banner,
    Breadcrumb,
    Button,
    Card,
    CountTag,
    DynamicTable,
    EmptyState,
    EvidenceBlock,
    FilterButton,
    FilterMenu,
    Flag,
    Frame,
    IconButton,
    Modal,
    NotificationItem,
    PageHeader,
    Pagination,
    Popup,
    PanelBody,
    PanelContainer,
    PanelFooter,
    PanelHeader,
    PanelCloseAction,
    ProgressBar,
    ProgressIndicator,
    ProvenanceIndicator,
    SearchField,
    Section,
    SectionMessage,
    Sidebar,
    Skeleton,
    Spinner,
    Spotlight,
    SpotlightAction,
    StatusTag,
    Tabs,
    Tag,
    TextField,
    Tooltip,
    useAiChat,
} from '@/components';
import { OverlayContainer } from '@/lib/overlay';
import { typeStyle } from './lib/type-style.js';

const NOOP = () => {};
const ACCOUNT = { id: 'motion-library', name: 'Maya Rodriguez', role: 'Tutor' };

const ROSTER = [
    ['Ava Thompson', 'Present'],
    ['Leo Park', 'Joined'],
    ['Noah Kim', 'Not here'],
];

/** `true` once the event has landed; an exit event is the other way round. */
const landed = (step) => step === 'landing';

const HIDDEN = { opacity: 0 };
const SHOWN = { opacity: 1, x: 0, y: 0, scale: 1 };

/** One moving part: at `from` while hidden, at rest while shown. */
const Move = ({ show, spec, from = HIDDEN, style, children }) => (
    <motion.div initial={false} animate={show ? SHOWN : { opacity: 1, x: 0, y: 0, scale: 1, ...from }} transition={spec} style={style}>
        {children}
    </motion.div>
);

Move.propTypes = {
    show: PropTypes.bool.isRequired,
    spec: PropTypes.object,
    from: PropTypes.object,
    style: PropTypes.object,
    children: PropTypes.node,
};

const Column = ({ gap = 'var(--stack-md)', children }) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap, width: '100%' }}>{children}</div>
);
Column.propTypes = { gap: PropTypes.string, children: PropTypes.node };

const Row = ({ children, justify = 'center' }) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: justify, gap: 'var(--inline-sm)', width: '100%' }}>
        {children}
    </div>
);
Row.propTypes = { children: PropTypes.node, justify: PropTypes.string };

const Text = ({ children }) => (
    <p style={{ margin: 0, ...typeStyle('body-sm'), color: 'var(--ds-text)' }}>{children}</p>
);
Text.propTypes = { children: PropTypes.node };

/** A two-column table fits a card, so its page minimum width is lifted. */
const Roster = ({ rows = ROSTER, label = 'Session roster', columns = ['Student', 'Status'], selected }) => (
    // docs-literal: lifts the page minimum width inside a card; no token is a zero width
    <div style={{ width: '100%', '--content-min-width': '0px' }}>
    <DynamicTable
        label={label}
        {...(selected === undefined ? {} : { isSelectable: true, selectedRowKeys: selected, onSelectionChange: NOOP, bulkActions: [{ label: 'Message', onClick: NOOP }] })}
        head={{ cells: [{ key: 'student', content: columns[0] }, { key: 'status', content: columns[1] }] }}
        rows={rows.map(([student, status]) => ({
            key: student,
            cells: [{ key: 'student', content: student }, { key: 'status', content: status }],
        }))}
    />
    </div>
);
Roster.propTypes = { rows: PropTypes.array, label: PropTypes.string, columns: PropTypes.array, selected: PropTypes.array };

/* A screen is always shown whole, scaled to the width its tile has, so no column or
 * control is ever cut. It is the real app, at its smallest desktop proportions. */
const APP = { width: 1024, height: 640 };

/** True in a large Motion library tile: a dialog there is shown over the app. */
export const RoomyContext = createContext(false);

export const MiniApp = ({ sidebarDocked = true, panel, panelOpen = false, activeTab = 'home', activeId, tabs, overlay, children }) => {
    const ref = useRef(null);
    const [room, setRoom] = useState(0);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const measure = () => setRoom(el.clientWidth);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    const scale = room ? Math.min(1, room / APP.width) : 0.3;
    return (
        <div ref={ref} style={{ display: 'flex', justifyContent: 'center', width: '100%', minWidth: 0 }}>
            <div style={{ position: 'relative', flex: 'none', width: APP.width * scale, height: APP.height * scale, overflow: 'hidden', borderRadius: 'var(--radius-md)', boxShadow: 'var(--ds-shadow-raised)' }}>
                <div style={{ position: 'absolute', insetBlockStart: 0, insetInlineStart: 0, width: APP.width, height: APP.height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                    <Frame
                        contentAs="div"
                        style={{ width: APP.width, height: APP.height, minHeight: 0 }}
                        sidebarDocked={sidebarDocked}
                        panel={panel}
                        panelOpen={panelOpen}
                        onPanelOpenChange={NOOP}
                        panelStorageKey={null}
                        sidebar={<Sidebar user="tutor" activeTabId={activeTab} activeId={activeId} tabs={tabs} account={ACCOUNT} storageKey={null} />}
                    >
                        {children}
                    </Frame>
                    {overlay}
                </div>
            </div>
        </div>
    );
};
MiniApp.propTypes = {
    overlay: PropTypes.node,
    sidebarDocked: PropTypes.bool,
    panel: PropTypes.node,
    panelOpen: PropTypes.bool,
    activeTab: PropTypes.string,
    activeId: PropTypes.string,
    tabs: PropTypes.object,
    children: PropTypes.node,
};

const SessionPage = ({ title = 'Today’s sessions' }) => (
    <Column gap="var(--stack-lg)">
        <PageHeader title={title} titleAs="div" />
        <Roster />
    </Column>
);
SessionPage.propTypes = { title: PropTypes.string };

const SessionDialog = ({ title = 'Move this session?', children, primary = 'Move session' }) => (
    <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
    <Modal
        inline="static"
        open
        type="active"
        // Its own width over the app, and the card's inside a card, where the 4-column step is cut.
        width={useContext(RoomyContext) ? '4-col' : '100%'}
        title={title}
        secondaryButton={{ text: 'Cancel', onClick: NOOP }}
        primaryButton={{ text: primary, onClick: NOOP }}
        onOpenChange={NOOP}
    >
        {children ?? <Text>Ava Thompson’s session moves to Thursday at 4:30 PM.</Text>}
    </Modal>
    </div>
);
SessionDialog.propTypes = { title: PropTypes.string, children: PropTypes.node, primary: PropTypes.string };

const StudentPanel = () => (
    <PanelContainer width="100%">
        <PanelHeader title="Ava Thompson" actions={<PanelCloseAction onClick={NOOP} />} />
        <PanelBody>
            <Text>Grade 6 Math · Compare fractions on a number line.</Text>
        </PanelBody>
        <PanelFooter>
            <Button appearance="primary" shouldFitContainer onClick={NOOP}>Add a note</Button>
        </PanelFooter>
    </PanelContainer>
);

const isExit = (event) => /(?:exit|close|cancel|dismiss|timeout|climb|shrink|undock|reset)$/.test(event?.event ?? '');
/** Whether the moving part is on screen at this step. */
const present = (event, step) => (isExit(event) ? !landed(step) : landed(step));

/**
 * A layer of the card's own for a real overlay (Popup, Tooltip, FilterMenu, Spotlight) to open
 * in, so it stays inside the preview. It sits in the same box as what opens it, and is inert in a
 * scene, so opening takes no focus.
 */
export const ContainedLayer = ({ style, children }) => {
    const [layer, setLayer] = useState(null);
    return (
        <div style={{ position: 'relative', ...style }}>
            {layer ? <OverlayContainer container={layer}>{children}</OverlayContainer> : null}
            {/* Over the whole box, so what opens is placed against it and not squeezed into a line. */}
            <div ref={setLayer} inert={true} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
        </div>
    );
};
ContainedLayer.propTypes = { style: PropTypes.object, children: PropTypes.node };

/** Room for a surface that opens below its control. */
const BELOW = { display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', minHeight: 'var(--field-width-xs)' };

/** The real Popup under its trigger, open while `open`. */
const SessionPopup = ({ open, label = 'Session details', title, children }) => (
    <ContainedLayer style={BELOW}>
        <Popup
            trigger={<Button onClick={NOOP} iconAfter="angle-down">{label}</Button>}
            title={title}
            placement="bottom"
            open={open}
            onOpenChange={NOOP}
            rootClose={false}
            initialFocus={false}
        >
            {children}
        </Popup>
    </ContainedLayer>
);
SessionPopup.propTypes = { open: PropTypes.bool.isRequired, label: PropTypes.string, title: PropTypes.string, children: PropTypes.node };

/** A large tile shows the dialog where it opens: over the app. */
const OverApp = ({ children }) => {
    if (!useContext(RoomyContext)) return children;
    return (
        <MiniApp overlay={<div style={{ position: 'absolute', inset: 0, display: 'grid', alignContent: 'center', background: 'var(--ds-blanket)' }}><div style={{ '--ds-blanket': 'transparent' }}>{children}</div></div>}>
            <SessionPage />
        </MiniApp>
    );
};
OverApp.propTypes = { children: PropTypes.node };

const modalDialog = ({ event, step, spec }) => {
        if (event?.event === 'swap') {
            return (
                <SessionDialog title={landed(step) ? 'Session moved' : 'Move this session?'} primary={landed(step) ? 'Done' : 'Move session'}>
                    <Move key={step} show={landed(step) || step === 'start'} spec={spec}>
                        <Text>{landed(step) ? 'Ava and her family get an email with the new time.' : 'Ava Thompson’s session moves to Thursday at 4:30 PM.'}</Text>
                    </Move>
                </SessionDialog>
            );
        }
        return (
            <Move show={present(event, step)} spec={spec} from={{ opacity: 0, scale: isExit(event) ? 0.98 : 0.96 }}>
                <SessionDialog />
            </Move>
        );
};

/* Where only layering matters the screen is drawn whole, its parts as grey blocks,
 * and the one part that moves stays real. */
const Block = ({ style }) => <div style={{ background: 'var(--ds-background-neutral)', borderRadius: 'var(--radius-sm)', ...style }} />;
Block.propTypes = { style: PropTypes.object };

const GreyScreen = ({ children }) => (
    <div style={{ position: 'relative', display: 'flex', gap: 'var(--inline-sm)', width: '100%', aspectRatio: '16 / 10', padding: 'var(--stack-md)', overflow: 'hidden', borderRadius: 'var(--radius-md)', background: 'var(--ds-surface)', boxShadow: 'var(--ds-shadow-raised)' }}>
        <Block style={{ width: '18%' }} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
            <Block style={{ width: '45%', height: '12%' }} />
            {[0, 1, 2, 3].map((row) => <Block key={row} style={{ flex: 1 }} />)}
        </div>
        {children}
    </div>
);
GreyScreen.propTypes = { children: PropTypes.node };

/* Containers ------------------------------------------------------------- */

const CONTAINER_SCENES = {
    Blanket: ({ event, step, spec }) => (
        <GreyScreen>
            <Move show={present(event, step)} spec={spec} style={{ position: 'absolute', inset: 0, display: 'grid', alignContent: 'center', background: 'var(--ds-blanket)' }}>
                <div style={{ '--ds-blanket': 'transparent' }}><SessionDialog /></div>
            </Move>
        </GreyScreen>
    ),
    Card: ({ event, step }) => (
        <div style={{ width: '100%' }}>
            {event?.event === 'milestone' && !landed(step) ? (
                <Card><Skeleton preset="paragraph" lines={3} /></Card>
            ) : (
                <Card
                    title={event?.event === 'milestone' ? 'Onboarding complete' : 'Ava Thompson'}
                    description={event?.event === 'milestone' ? 'All six modules done.' : 'Grade 6 Math · 4:00 PM'}
                    surface={event?.event === 'change' && landed(step) ? 'raised' : 'sunken'}
                />
            )}
        </div>
    ),
    Frame: ({ event, step }) => {
        const name = event?.event ?? '';
        if (name.startsWith('sidebar')) {
            const open = name === 'sidebar-open' ? landed(step) : !landed(step);
            return <MiniApp sidebarDocked={open}><SessionPage /></MiniApp>;
        }
        if (name === 'step') {
            return (
                <MiniApp>
                    <Column gap="var(--stack-lg)">
                        <PageHeader title="New session" titleAs="div" />
                        <ProgressIndicator label="Session setup" values={['Students', 'Time', 'Review']} selectedIndex={landed(step) ? 1 : 0} />
                        <TextField label={landed(step) ? 'Start time' : 'Student'} value={landed(step) ? '4:00 PM' : 'Ava Thompson'} onChange={NOOP} />
                    </Column>
                </MiniApp>
            );
        }
        const open = name === 'panel-dock' ? landed(step) : !landed(step);
        return <MiniApp panel={<StudentPanel />} panelOpen={open}><SessionPage /></MiniApp>;
    },
    Modal: (props) => <OverApp>{modalDialog(props)}</OverApp>,
    Page: ({ event, step, spec }) => {
        const tabsOnly = event?.event === 'tabs-shadow';
        const scrolled = tabsOnly || landed(step);
        return (
            <MiniApp>
                <motion.div initial={false} animate={{ y: !tabsOnly && landed(step) ? -64 : 0 }} transition={spec}>
                    <Column gap="var(--stack-lg)">
                        <PageHeader title="Ava Thompson" titleAs="div" />
                        <div style={{ boxShadow: tabsOnly && scrolled && landed(step) ? 'var(--ds-shadow-raised)' : 'none', background: 'var(--ds-surface)' }}>
                            <Row justify="space-between">
                                <Tabs aria-label="Student" value="goals" onValueChange={NOOP}>
                                    <Tabs.Tab value="goals">Goals</Tabs.Tab>
                                    <Tabs.Tab value="notes">Notes</Tabs.Tab>
                                </Tabs>
                                {!tabsOnly && (
                                    <Move show={landed(step)} spec={spec}>
                                        {event?.event === 'anchor' ? <Button appearance="primary" spacing="compact" onClick={NOOP}>Add note</Button> : <Text>Ava Thompson</Text>}
                                    </Move>
                                )}
                            </Row>
                        </div>
                        <Roster label="Past sessions" columns={['Date', 'Topic']} rows={[['Nov 9', 'Fractions'], ['Nov 16', 'Ratios'], ['Nov 23', 'Number lines']]} />
                    </Column>
                </motion.div>
            </MiniApp>
        );
    },
    Panel: ({ event, step, spec }) => {
        const name = event?.event ?? '';
        const fade = name.startsWith('start-');
        const from = fade ? { opacity: 0 } : { opacity: 0, x: name.startsWith('narrow') ? 0 : 48, y: name.startsWith('narrow') ? 48 : 0 };
        return (
            <Move show={present(event, step)} spec={spec} from={from} style={{ width: '100%', boxShadow: 'var(--ds-shadow-raised)' }}>
                <StudentPanel />
            </Move>
        );
    },
    Popup: ({ event, step }) => (
        <SessionPopup open={present(event, step)} title="Room 204">
            <Text>4:00 to 5:00 PM. Bring fraction tiles.</Text>
        </SessionPopup>
    ),
    Section: ({ event, step, spec }) => {
        const name = event?.event;
        const on = landed(step);
        const views = name === 'view-bar' ? (
            <Tabs appearance="pill" aria-label="Students" value={on ? 'waiting' : 'all'} onValueChange={NOOP}>
                <Tabs.Tab key="all" value="all">All</Tabs.Tab>
                <Tabs.Tab key="waiting" value="waiting">Waiting</Tabs.Tab>
            </Tabs>
        ) : undefined;
        const secondPage = on && (name === 'footer' || name === 'view-bar');
        return (
            <div style={{ width: '100%' }}>
                <Section
                    title="Students"
                    views={views}
                    actions={<Button appearance="primary" onClick={NOOP}>Add student</Button>}
                    footer={name === 'footer' ? <Pagination label="Student pages" page={on ? 2 : 1} pageCount={3} spacing="compact" onPageChange={NOOP} /> : undefined}
                >
                    {name === 'body' && !on ? <Skeleton preset="paragraph" lines={3} /> : <Roster rows={secondPage ? ROSTER.slice(1) : ROSTER.slice(0, 2)} />}
                    {name === 'detail' && (
                        <Move show={on} spec={spec} from={{ opacity: 0, y: -8 }}>
                            <Card><Text>Ava Thompson · 2 goals this week</Text></Card>
                        </Move>
                    )}
                </Section>
            </div>
        );
    },
    Table: ({ step }) => <Column><Roster selected={landed(step) ? ['Leo Park'] : []} /></Column>,
};

/* Patterns ---------------------------------------------------------------- */

const PATTERN_SCENES = {
    'AI suggests, you decide': ({ step, spec }) => (
        <Column>
            <EvidenceBlock lines={[{ speaker: 'Ava', time: '4:09', text: 'Sorry, my link was slow today.', highlight: true }]} />
            <Row>
                <Button appearance="subtle" onClick={NOOP}>Dismiss</Button>
                <Button appearance="primary" isSelected={landed(step)} onClick={NOOP}>Accept</Button>
            </Row>
            <Move show={landed(step)} spec={spec}>
                <ProvenanceIndicator source="ai" decision="approved" />
            </Move>
        </Column>
    ),
    'Common actions': ({ event, step, spec }) => {
        const name = event?.event;
        if (name === 'selection') {
            return <Column><Roster selected={landed(step) ? ['Ava Thompson'] : []} /></Column>;
        }
        if (name === 'undo') {
            return (
                <Column>
                    <Roster rows={ROSTER.slice(0, 2)} />
                    <Move show={landed(step)} spec={spec} from={{ opacity: 0, y: -8 }}>
                        <SectionMessage appearance="info" title="Noah Kim is back on the roster" headingLevel={4} dismissible={false} actions={[]}>Added a minute ago.</SectionMessage>
                    </Move>
                </Column>
            );
        }
        return (
            <Move show={present(event, step)} spec={spec}>
                <SessionDialog title="Call off this session?" primary="Call off">
                    <Text>Ava Thompson and her family get an email.</Text>
                </SessionDialog>
            </Move>
        );
    },
    Disabled: ({ step }) => (
        <Column>
            <TextField label="Session link" value="plus.app/session/204" disabled={landed(step)} onChange={NOOP} />
            <Row><Button appearance="primary" disabled={landed(step)} onClick={NOOP}>Join session</Button></Row>
        </Column>
    ),
    Empty: ({ event, step, spec }) => {
        const filled = event?.event === 'filled';
        const empty = <EmptyState spacing="compact" header="No notes yet" description="Notes from this session show here." />;
        if (filled) {
            return landed(step)
                ? <Move show spec={spec} style={{ width: '100%' }}><Card><Text>Ava compared fractions on a number line.</Text></Card></Move>
                : empty;
        }
        return <Move show={landed(step)} spec={spec}>{empty}</Move>;
    },
    Errors: ({ event, step, spec }) => {
        const name = event?.event;
        const on = landed(step);
        if (name === 'appear') {
            return (
                <Move show={on} spec={spec} from={{ opacity: 0 }} style={{ width: '100%' }}>
                    <SectionMessage appearance="danger" title="Notes didn’t save" headingLevel={4} dismissible={false} actions={[]}>
                        Check your connection, then try again.
                    </SectionMessage>
                </Move>
            );
        }
        return (
            <Column>
                <motion.div key={`${name}-${step}`} animate={name === 'blocked' && on ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
                    <TextField label="Session title" value="" invalid={on} errorMessage={on ? 'Add a title.' : undefined} onChange={NOOP} />
                </motion.div>
                <Row><Button appearance="primary" onClick={NOOP}>Save session</Button></Row>
            </Column>
        );
    },
    Filtering: ({ event, step, spec }) => {
        const name = event?.event ?? '';
        const on = landed(step);
        const trigger = <FilterButton text="Status" trailingMetric={name.startsWith('count') && on ? (name === 'count-change' ? 2 : 1) : undefined} isSelected={name.startsWith('count') && on} onClick={NOOP} />;
        if (name === 'menu-open' || name === 'menu-close') {
            return (
                <ContainedLayer style={{ ...BELOW, minHeight: 'var(--field-width-sm)' }}>
                    <FilterMenu
                        label="Session filters"
                        layout="stacked"
                        categories={[{ id: 'status', label: 'Status', options: ['Upcoming', 'Completed'] }]}
                        value={{ status: ['Upcoming'] }}
                        open={present(event, step)}
                        onOpenChange={NOOP}
                        onApply={NOOP}
                    />
                </ContainedLayer>
            );
        }
        if (name === 'search') {
            return <Column><SearchField label="Search students" placeholder="Search students" value={on ? 'Ava' : ''} onValueChange={NOOP} /><Roster rows={on ? ROSTER.slice(0, 1) : ROSTER} /></Column>;
        }
        if (name === 'tag') {
            return (
                <Column>
                    <Row>{trigger}<Move show={on} spec={spec} from={{ opacity: 0, scale: 0.85 }}><Tag isRemovable>Upcoming</Tag></Move></Row>
                    <Roster rows={ROSTER.slice(0, 2)} />
                </Column>
            );
        }
        if (name === 'reset') {
            return <Column><Row><Move show={!on} spec={spec}><Tag isRemovable>Upcoming</Tag></Move>{trigger}</Row><Roster rows={on ? ROSTER : ROSTER.slice(0, 1)} /></Column>;
        }
        if (name.startsWith('results')) {
            if (name === 'results-load' && !on) return <Column><Row>{trigger}</Row><Skeleton preset="paragraph" lines={3} /></Column>;
            return <Column><Row>{trigger}</Row><Move key={step} show spec={spec}><Roster rows={on ? ROSTER.slice(0, 1) : ROSTER} /></Move></Column>;
        }
        return <Column><Row>{trigger}</Row><Roster rows={ROSTER.slice(0, 2)} /></Column>;
    },
    Forms: ({ event, step, spec }) => {
        const name = event?.event;
        const on = landed(step);
        if (name === 'steps') {
            return (
                <Column>
                    <ProgressIndicator label="Session setup" values={['Students', 'Time', 'Review']} selectedIndex={on ? 1 : 0} />
                    <Move key={step} show spec={spec}><TextField label={on ? 'Start time' : 'Student'} value={on ? '4:00 PM' : 'Ava Thompson'} onChange={NOOP} /></Move>
                </Column>
            );
        }
        const invalid = on && (name === 'error' || name === 'blocked');
        return (
            <Column>
                {name === 'failed' && (
                    <Move show={on} spec={spec} from={{ opacity: 0, y: -8 }}>
                        <SectionMessage appearance="danger" title="Sign-up didn’t go through" headingLevel={4} dismissible={false} actions={[]}>Your answers are kept. Try again.</SectionMessage>
                    </Move>
                )}
                <motion.div key={`${name}-${step}`} animate={name === 'blocked' && on ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
                    <TextField
                        label="Session title"
                        value={invalid ? '' : 'Fractions and ratios'}
                        invalid={invalid}
                        errorMessage={invalid ? 'Add a title.' : undefined}
                        className={name === 'focus' && on ? 'focus-visible' : undefined}
                        onChange={NOOP}
                    />
                </motion.div>
                <Row>
                    <Button appearance="primary" isLoading={name === 'saving' && on} onClick={NOOP}>{name === 'success' && on ? 'Signed up' : 'Sign up'}</Button>
                </Row>
            </Column>
        );
    },
    Indicators: ({ event, step, spec }) => {
        const on = landed(step);
        if (event?.event === 'progress') {
            return <Column><Text>Onboarding</Text><ProgressBar ariaLabel="Onboarding progress" value={on ? 80 : 20} /></Column>;
        }
        if (event?.event === 'count-first') {
            return <Row><Text>Reflections to write</Text><Move show={on} spec={spec} from={{ opacity: 0, y: -10 }}><CountTag value={3} /></Move></Row>;
        }
        return (
            <Row>
                <Text>Ava Thompson</Text>
                <Move key={step} show spec={spec}><StatusTag appearance={on ? 'success' : 'neutral'}>{on ? 'Present' : 'Waiting'}</StatusTag></Move>
            </Row>
        );
    },
    Loading: ({ event, step, spec }) => {
        const on = landed(step);
        if (event?.event === 'action') {
            return <Row><Button appearance="primary" isLoading={!on} onClick={NOOP}>{on ? 'Notes saved' : 'Save notes'}</Button><Spinner size={24} label="Saving notes" /></Row>;
        }
        return on
            ? <Move show spec={spec} style={{ width: '100%' }}><Roster /></Move>
            : <Column><Skeleton preset="paragraph" lines={4} /></Column>;
    },
    Navigation: ({ event, step, spec }) => {
        const name = event?.event;
        const on = landed(step);
        if (name === 'area' || name === 'open-item') {
            const opened = name === 'open-item' && on;
            const area = name === 'area' ? (on ? 'lessons' : 'home') : 'toolkit-students';
            return (
                <MiniApp
                    activeTab={area}
                    activeId={opened ? 'ava' : area}
                    tabs={opened ? { 'toolkit-students': [{ id: 'ava', label: 'Ava Thompson' }] } : {}}
                >
                    <Move key={step} show spec={spec}>
                        <SessionPage title={name === 'area' ? (on ? 'Lessons' : 'Home') : (on ? 'Ava Thompson' : 'Students')} />
                    </Move>
                </MiniApp>
            );
        }
        if (name === 'view' || name === 'swap') {
            return (
                <MiniApp activeTab="sessions">
                <Column gap="var(--stack-lg)">
                    <PageHeader title="Sessions" titleAs="div" />
                    <Tabs aria-label="Sessions" value={on ? 'past' : 'upcoming'} onValueChange={NOOP}>
                        <Tabs.Tab value="upcoming">Upcoming</Tabs.Tab>
                        <Tabs.Tab value="past">Past</Tabs.Tab>
                    </Tabs>
                    <Move key={step} show spec={spec}><Roster columns={on ? ['Date', 'Status'] : undefined} rows={on ? [['Nov 9', 'Done'], ['Nov 16', 'Done']] : ROSTER.slice(0, 2)} /></Move>
                </Column>
                </MiniApp>
            );
        }
        const deep = name === 'drill' ? on : !on;
        return (
            <MiniApp activeTab="toolkit-students">
            <Column gap="var(--stack-lg)">
                <Breadcrumb label="Student breadcrumb" items={deep ? [{ text: 'Students', onClick: NOOP }, { text: 'Ava Thompson', onClick: NOOP }] : [{ text: 'Students', onClick: NOOP }]} />
                <Move key={step} show spec={spec} from={{ opacity: 0, x: name === 'drill' ? 24 : -24 }}>
                    {deep ? <Card title="Ava Thompson" description="Grade 6 Math · 2 goals" /> : <Roster />}
                </Move>
            </Column>
            </MiniApp>
        );
    },
    Notifications: ({ event, step, spec }) => {
        const name = event?.event ?? '';
        const on = present(event, step);
        const flag = (title) => (
            <Flag title={title} appearance="success" open autohide={false} sound={false} onOpenChange={NOOP}>Ava Thompson, Thursday 4:30 PM.</Flag>
        );
        if (name === 'stack') {
            return <Column gap="var(--stack-sm)"><Move show={landed(step)} spec={spec} from={{ opacity: 0, y: -12 }}>{flag('Notes saved')}</Move>{flag('Session moved')}</Column>;
        }
        if (name === 'message') {
            return (
                <Move show={landed(step)} spec={spec} from={{ opacity: 0, y: -8 }} style={{ width: '100%' }}>
                    <NotificationItem title="Leo Park joined the waiting room" meta="Now · Grade 6 Math" unread onClick={(e) => e.preventDefault()} onMarkRead={NOOP} />
                </Move>
            );
        }
        if (name === 'banner') {
            return (
                <Move show={landed(step)} spec={spec} from={{ opacity: 0, y: -16 }} style={{ width: '100%' }}>
                    <Banner appearance="warning">Sessions start late Monday.</Banner>
                </Move>
            );
        }
        return <Move show={on} spec={spec} from={{ opacity: 0, x: name === 'flag-dismiss' ? 0 : 32 }} style={{ width: '100%' }}>{flag('Session moved')}</Move>;
    },
    Overflow: ({ event, step }) => {
        if (event?.event === 'truncate') {
            return (
                <ContainedLayer style={{ ...BELOW, justifyContent: 'flex-end' }}>
                    <Tooltip text="Fractions, ratios and proportional reasoning" open={landed(step)}>
                        <Tag maxWidth={120}>Fractions, ratios and proportional reasoning</Tag>
                    </Tooltip>
                </ContainedLayer>
            );
        }
        return (
            <Column>
                <Row><Tag>Algebra</Tag><Tag>Ratios</Tag></Row>
                <SessionPopup open={present(event, step)} label="+3" title="More topics">
                    <Text>Decimals, percents and geometry</Text>
                </SessionPopup>
            </Column>
        );
    },
    'Read-only': ({ step }) => (
        <Column>
            <TextField
                label="Session time"
                value="Thursday, 4:00 PM"
                readOnly={landed(step)}
                caption={landed(step) ? 'Only a supervisor can change the time.' : undefined}
                onChange={NOOP}
            />
        </Column>
    ),
    Search: (props) => <SearchScene event={props.event} step={props.step} spec={props.spec} />,
};

const SearchScene = ({ event, step, spec }) => {
    const name = event?.event;
    const on = landed(step);
    const anchor = useRef(null);
    const open = name === 'grow' ? on : name === 'shrink' ? !on : true;
    const field = <SearchField label="Search students" placeholder="Search students" value={(name === 'narrow' && on) || name === 'panel' ? 'Ava' : ''} onValueChange={NOOP} />;
    const row = (
        <Row justify="flex-end">
            {open
                ? <motion.div key="field" initial={{ width: 40 }} animate={{ width: '100%' }} transition={spec} style={{ overflow: 'hidden' }}>{field}</motion.div>
                : <IconButton icon="magnifying-glass" label="Search students" isTooltipDisabled onClick={NOOP} />}
        </Row>
    );
    if (name === 'panel') {
        return (
            <ContainedLayer style={BELOW}>
                <div ref={anchor} style={{ width: '100%' }}>{row}</div>
                <Popup anchor={anchor} label="Matching students" placement="bottom" triggerType="manual" open={on} onOpenChange={NOOP} initialFocus={false}>
                    <Text>Ava Thompson · Grade 6</Text>
                    <Text>Ava Ruiz · Grade 7</Text>
                </Popup>
            </ContainedLayer>
        );
    }
    return (
        <Column>
            {row}
            {name === 'narrow' && <Move key={step} show spec={spec}><Roster rows={on ? ROSTER.slice(0, 1) : ROSTER} /></Move>}
        </Column>
    );
};
SearchScene.propTypes = { event: PropTypes.object, step: PropTypes.string, spec: PropTypes.object };

/* Components that need the app around them --------------------------------- */

/** Moves the real chat through its own context: open or closed, popup or docked. */
const ChatDriver = ({ open, mode }) => {
    const { dispatch } = useAiChat();
    useEffect(() => {
        dispatch({ type: 'setMode', mode });
        dispatch({ type: open ? 'open' : 'close' });
    }, [dispatch, open, mode]);
    return null;
};
ChatDriver.propTypes = { open: PropTypes.bool.isRequired, mode: PropTypes.string.isRequired };

/* The narrowest the chat's header holds its title beside its five controls. */
const CHAT = { width: 320, height: 440 };

/**
 * The real AiChat, its popup alone, scaled whole to the width its tile has. The box holds the
 * popup's fixed position, and the chat's size tokens are set to the box.
 */
const ChatApp = ({ open, mode }) => {
    const ref = useRef(null);
    const [room, setRoom] = useState(0);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const measure = () => setRoom(el.clientWidth);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);
    const scale = room ? Math.min(1, room / CHAT.width) : 0.7;
    return (
        <div ref={ref} style={{ display: 'flex', justifyContent: 'center', width: '100%', minWidth: 0 }}>
            <div style={{ position: 'relative', flex: 'none', width: CHAT.width * scale, height: CHAT.height * scale }}>
                <div
                    style={{
                        position: 'absolute',
                        insetBlockStart: 0,
                        insetInlineStart: 0,
                        width: CHAT.width,
                        height: CHAT.height,
                        overflow: 'hidden',
                        borderRadius: 'var(--radius-md)',
                        transform: `scale(${scale})`,
                        transformOrigin: 'top left',
                        '--ai-chat-width': '100%',
                        '--ai-chat-height': '100%',
                        '--ai-chat-fab-size': '0px', // docs-literal: the card has no launcher
                        '--page-pad': '0px', // docs-literal: the card has no page to pad
                    }}
                >
                    <AiChat
                        launcher={false}
                        storageKey={null}
                        title="Sparky"
                        emptyText="How can I help with this session?"
                        starters={[{ id: 'recap', label: 'Summarize session notes' }]}
                        contentAs="div"
                        panelStorageKey={null}
                        style={{ height: '100%', minHeight: 0 }}
                    >
                        <SessionPage />
                        <ChatDriver open={open} mode={mode} />
                    </AiChat>
                </div>
            </div>
        </div>
    );
};
ChatApp.propTypes = { open: PropTypes.bool.isRequired, mode: PropTypes.string.isRequired };

const SpotlightScene = ({ event, step }) => {
    const target = useRef(null);
    return (
        // The callout at a width the card holds.
        <ContainedLayer style={{ ...BELOW, minHeight: 'var(--field-width-md)', '--spotlight-width': 'calc(var(--field-width-sm) * 1.3)' }}>
            <span ref={target}><Button onClick={NOOP}>Students</Button></span>
            <Spotlight
                target={target}
                placement="bottom"
                headline="Your roster"
                open={present(event, step)}
                onOpenChange={NOOP}
                primaryAction={<SpotlightAction appearance="primary" onClick={NOOP}>Got it</SpotlightAction>}
            >
                Open it before each session.
            </Spotlight>
        </ContainedLayer>
    );
};
SpotlightScene.propTypes = { event: PropTypes.object, step: PropTypes.string };

const APP_SCENES = {
    AiChat: ({ event, step }) => {
        const name = event?.event ?? '';
        const open = /enter|exit/.test(name) ? present(event, step) : true;
        return <ChatApp open={open} mode={name.startsWith('docked') ? 'panel' : 'popup'} />;
    },
    Sidebar: ({ step, event }) => {
        const closing = isExit(event);
        return <MiniApp sidebarDocked={closing ? !landed(step) : landed(step)}><SessionPage /></MiniApp>;
    },
    Spotlight: (props) => <SpotlightScene event={props.event} step={props.step} />,
    Preferences: ({ step }) => (
        <Column gap={landed(step) ? 'var(--stack-sm)' : 'var(--stack-lg)'}>
            <Button onClick={NOOP}>{landed(step) ? 'Compact rows: on' : 'Compact rows: off'}</Button>
            <Roster />
        </Column>
    ),
};

/** Scenes by `tier:name`, as the registry names its rows. */
export const MOTION_SCENES = Object.freeze({
    ...Object.fromEntries(Object.entries(CONTAINER_SCENES).map(([name, scene]) => [`container:${name}`, scene])),
    ...Object.fromEntries(Object.entries(PATTERN_SCENES).map(([name, scene]) => [`pattern:${name}`, scene])),
    ...Object.fromEntries(Object.entries(APP_SCENES).map(([name, scene]) => [`component:${name}`, scene])),
});
