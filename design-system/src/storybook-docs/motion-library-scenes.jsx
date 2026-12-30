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
import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { motion } from 'motion/react';
import {
    AiSourceTrail,
    Banner,
    Breadcrumb,
    Button,
    Card,
    CountTag,
    DynamicTable,
    EmptyState,
    EvidenceBlock,
    FilterButton,
    Flag,
    Frame,
    IconButton,
    Modal,
    NotificationItem,
    PageHeader,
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
    StatusTag,
    Tabs,
    Tag,
    TextField,
    Tooltip,
} from '@/components';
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
const Roster = ({ rows = ROSTER, label = 'Session roster', selected }) => (
    // docs-literal: lifts the page minimum width inside a card; no token is a zero width
    <div style={{ width: '100%', '--content-min-width': '0px', zoom: selected === undefined ? 1 : 0.8 }}>
    <DynamicTable
        label={label}
        {...(selected === undefined ? {} : { isSelectable: true, selectedRowKeys: selected, onSelectionChange: NOOP, bulkActions: [{ label: 'Message', onClick: NOOP }] })}
        head={{ cells: [{ key: 'student', content: 'Student' }, { key: 'status', content: 'Status' }] }}
        rows={rows.map(([student, status]) => ({
            key: student,
            cells: [{ key: 'student', content: student }, { key: 'status', content: status }],
        }))}
    />
    </div>
);
Roster.propTypes = { rows: PropTypes.array, label: PropTypes.string, selected: PropTypes.array };

/** The app at 1024 × 600, scaled to the card: the real Frame and Sidebar. */
const APP = { width: 1024, height: 600, scale: 0.7 };
/** The card shows the part of the app that moves, at a size that can be read. */
const APP_VIEW = { width: 420, height: 280 };

/** True in a large Motion library tile: the app shows more of itself, near real size. */
export const RoomyContext = createContext(false);
const ROOMY = { scale: 0.85, height: 460, minWidth: 400 };

export const MiniApp = ({ sidebarDocked = true, panel, panelOpen = false, activeTab = 'home', overlay, children }) => {
    const roomy = useContext(RoomyContext);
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
    }, [roomy]);
    const large = roomy && room >= ROOMY.minWidth;
    const scale = large ? ROOMY.scale : APP.scale;
    const view = large
        ? { width: Math.min(room, APP.width * scale), height: Math.min(ROOMY.height, APP.height * scale) }
        : { width: APP_VIEW.width * APP.scale, height: APP_VIEW.height * APP.scale };
    return (
        <div ref={ref} style={{ display: 'flex', justifyContent: 'center', width: roomy ? '100%' : undefined }}>
            <div style={{ position: 'relative', flex: 'none', width: view.width, height: view.height, overflow: 'hidden', borderRadius: 'var(--radius-md)', boxShadow: 'var(--ds-shadow-raised)' }}>
                {/* A side panel opens on the right, so its pictures show that end of the app. */}
                <div style={{ position: 'absolute', insetBlockStart: 0, insetInlineStart: panel ? view.width - APP.width * scale : 0, width: APP.width, height: APP.height, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
                    <Frame
                        contentAs="div"
                        style={{ width: APP.width, height: APP.height, minHeight: 0 }}
                        sidebarDocked={sidebarDocked}
                        panel={panel}
                        panelOpen={panelOpen}
                        onPanelOpenChange={NOOP}
                        panelStorageKey={null}
                        sidebar={<Sidebar user="tutor" activeTabId={activeTab} account={ACCOUNT} storageKey={null} />}
                    >
                        {children}
                    </Frame>
                </div>
                {overlay}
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
    children: PropTypes.node,
};

const SessionPage = ({ title = 'Today’s sessions' }) => (
    <Column gap="var(--stack-lg)">
        <PageHeader title={title} titleAs="div" />
        <Roster />
    </Column>
);
SessionPage.propTypes = { title: PropTypes.string };

/** A 4-column dialog is wider than a card, so its picture is scaled down whole. */
const SessionDialog = ({ title = 'Move this session?', children, primary = 'Move session' }) => (
    <div style={{ zoom: useContext(RoomyContext) ? 0.85 : 0.6, display: 'flex', justifyContent: 'center', width: '100%' }}>
    <Modal
        inline="static"
        open
        type="active"
        width="4-col"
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

const PopupSurface = ({ children }) => (
    <div className="plus-popup" style={{ maxWidth: '100%', boxSizing: 'border-box', padding: 'var(--card-pad)', borderRadius: 'var(--radius-lg)', background: 'var(--ds-surface-overlay)', boxShadow: 'var(--ds-shadow-overlay)' }}>
        {children}
    </div>
);
PopupSurface.propTypes = { children: PropTypes.node };

const SessionDetailsPopup = () => (
    <PopupSurface>
        <Text>Room 204 · 4:00 to 5:00 PM</Text>
        <Text>Bring fraction tiles.</Text>
    </PopupSurface>
);

const isExit = (event) => /(?:exit|close|cancel|dismiss|timeout|climb|shrink|undock|reset)$/.test(event?.event ?? '');
/** Whether the moving part is on screen at this step. */
const present = (event, step) => (isExit(event) ? !landed(step) : landed(step));

const overlayScene = (node, from = { opacity: 0 }) => ({ event, step, spec }) => (
    <Move show={present(event, step)} spec={spec} from={from} style={{ width: '100%' }}>{node}</Move>
);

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

/* Containers ------------------------------------------------------------- */

const CONTAINER_SCENES = {
    Blanket: ({ event, step, spec }) => (
        <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
            <Column><Roster /></Column>
            <Move show={present(event, step)} spec={spec} style={{ position: 'absolute', inset: 0, background: 'var(--ds-blanket)', borderRadius: 'var(--radius-md)' }} />
        </div>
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
        if (event?.event === 'tabs-shadow') {
            return (
                <Column>
                    <div style={{ boxShadow: landed(step) ? 'var(--ds-shadow-raised)' : 'none', background: 'var(--ds-surface)' }}>
                        <Tabs aria-label="Student" value="goals" onValueChange={NOOP}>
                            <Tabs.Tab value="goals">Goals</Tabs.Tab>
                            <Tabs.Tab value="notes">Notes</Tabs.Tab>
                        </Tabs>
                    </div>
                    <Text>Compare fractions on a number line.</Text>
                </Column>
            );
        }
        return (
            <div style={{ width: '100%', height: 132, overflow: 'hidden' }}>
                <motion.div initial={false} animate={{ y: landed(step) ? -48 : 0 }} transition={spec}>
                    <Column>
                        <PageHeader title="Ava Thompson" titleAs="div" />
                        <Roster label="Past sessions" rows={[['Nov 9', 'Fractions'], ['Nov 16', 'Ratios']]} />
                    </Column>
                </motion.div>
            </div>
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
    Popup: ({ event, step, spec }) => (
        <Column>
            <Row><Button onClick={NOOP} iconAfter="angle-down">Session details</Button></Row>
            <Row><Move show={present(event, step)} spec={spec}><SessionDetailsPopup /></Move></Row>
        </Column>
    ),
    Section: ({ event, step, spec }) => {
        const name = event?.event;
        const on = landed(step);
        return (
            <div style={{ width: '100%' }}>
                <Section
                    title="Students"
                    actions={name === 'view-bar' && on ? <Button onClick={NOOP}>Message 2 selected</Button> : <Button appearance="primary" onClick={NOOP}>Add student</Button>}
                    footer={name === 'footer' ? <ProgressIndicator label="Pages" values={['1', '2', '3']} selectedIndex={on ? 1 : 0} /> : undefined}
                >
                    {name === 'body' && !on ? <Skeleton preset="paragraph" lines={3} /> : <Roster rows={ROSTER.slice(0, 2)} />}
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
                <SessionDialog title="Call off this session?" primary="Call off" />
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
                ? <Move show spec={spec}><Card><Text>Ava compared fractions on a number line.</Text></Card></Move>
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
        const trigger = <FilterButton text={on && name === 'count-change' ? 'Status: 2' : 'Status'} trailingMetric={name.startsWith('count') && on ? (name === 'count-change' ? 2 : 1) : undefined} isSelected={name.startsWith('count') && on} onClick={NOOP} />;
        if (name === 'menu-open' || name === 'menu-close') {
            return (
                <Column>
                    <Row>{trigger}</Row>
                    <Row>
                        <Move show={present(event, step)} spec={spec}>
                            <PopupSurface><Text>✓ Upcoming</Text><Text>Completed</Text></PopupSurface>
                        </Move>
                    </Row>
                </Column>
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
            return (
                <MiniApp activeTab={name === 'area' && on ? 'training' : 'home'}>
                    <Move key={step} show spec={spec}>
                        <SessionPage title={name === 'area' ? (on ? 'Training' : 'Home') : (on ? 'Ava Thompson' : 'Students')} />
                    </Move>
                </MiniApp>
            );
        }
        if (name === 'view' || name === 'swap') {
            return (
                <Column>
                    <Tabs aria-label="Sessions" value={on ? 'past' : 'upcoming'} onValueChange={NOOP}>
                        <Tabs.Tab value="upcoming">Upcoming</Tabs.Tab>
                        <Tabs.Tab value="past">Past</Tabs.Tab>
                    </Tabs>
                    <Move key={step} show spec={spec}><Roster rows={on ? [['Nov 9', 'Done'], ['Nov 16', 'Done']] : ROSTER.slice(0, 2)} /></Move>
                </Column>
            );
        }
        const deep = name === 'drill' ? on : !on;
        return (
            <Column>
                <Breadcrumb label="Student breadcrumb" items={deep ? [{ text: 'Students', onClick: NOOP }, { text: 'Ava Thompson', onClick: NOOP }] : [{ text: 'Students', onClick: NOOP }]} />
                <Move key={step} show spec={spec} from={{ opacity: 0, x: name === 'drill' ? 24 : -24 }}>
                    {deep ? <Card title="Ava Thompson" description="Grade 6 Math · 2 goals" /> : <Roster />}
                </Move>
            </Column>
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
    Overflow: ({ event, step, spec }) => {
        if (event?.event === 'truncate') {
            return (
                <Column>
                    <Row><Move show={landed(step)} spec={spec}><div className="plus-tooltip">Fractions, ratios and proportional reasoning</div></Move></Row>
                    <Row>
                        <Tooltip text="Fractions, ratios and proportional reasoning" open={false}>
                            <Tag maxWidth={120}>Fractions, ratios and proportional reasoning</Tag>
                        </Tooltip>
                    </Row>
                </Column>
            );
        }
        return (
            <Column>
                <Row><Tag>Algebra</Tag><Tag>Ratios</Tag><Button appearance="subtle" onClick={NOOP}>+3</Button></Row>
                <Row>
                    <Move show={present(event, step)} spec={spec}>
                        <PopupSurface><Text>Decimals</Text><Text>Percents</Text><Text>Geometry</Text></PopupSurface>
                    </Move>
                </Row>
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
    Search: ({ event, step, spec }) => {
        const name = event?.event;
        const on = landed(step);
        const open = name === 'grow' ? on : name === 'shrink' ? !on : true;
        const field = <SearchField label="Search students" placeholder="Search students" value={(name === 'narrow' && on) || name === 'panel' ? 'Ava' : ''} onValueChange={NOOP} />;
        return (
            <Column>
                <Row justify="flex-end">
                    {open
                        ? <motion.div key="field" initial={{ width: 40 }} animate={{ width: '100%' }} transition={spec} style={{ overflow: 'hidden' }}>{field}</motion.div>
                        : <IconButton icon="magnifying-glass" label="Search students" isTooltipDisabled onClick={NOOP} />}
                </Row>
                {name === 'narrow' && <Move key={step} show spec={spec}><Roster rows={on ? ROSTER.slice(0, 1) : ROSTER} /></Move>}
                {name === 'panel' && <Move show={on} spec={spec}><PopupSurface><Text>Ava Thompson · Grade 6</Text><Text>Ava Ruiz · Grade 7</Text></PopupSurface></Move>}
            </Column>
        );
    },
};

/* Components that need the app around them --------------------------------- */

const APP_SCENES = {
    AiChat: ({ event, step, spec }) => {
        const name = event?.event ?? '';
        return (
            <div style={{ width: '100%' }}>
                <Move show={present(event, step) || !/enter|exit|open|close/.test(name)} spec={spec} from={{ opacity: 0 }}>
                    <PopupSurface>
                        <Column>
                            <Text>Sparky · How can I help with this session?</Text>
                            <AiSourceTrail read={landed(step) ? 1 : 0} sources={[{ key: 'notes', icon: 'file-lines', label: 'Past session notes', status: 'Reading past notes', lines: [{ text: 'Number lines', hit: true }] }]} />
                        </Column>
                    </PopupSurface>
                </Move>
            </div>
        );
    },
    Sidebar: ({ step, event }) => {
        const closing = isExit(event);
        return <MiniApp sidebarDocked={closing ? !landed(step) : landed(step)}><SessionPage /></MiniApp>;
    },
    Spotlight: overlayScene(
        <PopupSurface>
            <Column>
                <Text>Your roster lives here. Open it before each session.</Text>
                <Row justify="flex-end"><Button appearance="primary" onClick={NOOP}>Got it</Button></Row>
            </Column>
        </PopupSurface>,
    ),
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
