/* Layers inside layers, the way a screen would hold them. Fictional names only. */
import React, { useRef, useState } from 'react';
import {
    Accordion, Banner, Breadcrumb, Button, ButtonItem, Card, CommandMenu, DatePicker, Dialog, DropdownMenu, EmptyState, Flag, FlagGroup, Frame, IconButton, InlineMessage,
    Link, Modal, NavigationMenu, NotificationItem, Page, Pagination, PanelBody, PanelCloseAction, PanelContainer, PanelHeader, PanelOverlay, Popup, Section, SectionMessage,
    Select, Sidebar, Spotlight, SpotlightAction, StaticTable, Tabs, TextField, Tooltip, usePanelControl,
} from '@/components';
import { log } from './log';

const OPTIONS = ['Ada Park', 'Bo Reyes', 'Cy Lund'].map((label) => ({ value: label, label }));

export const Menu = ({ name = 'More', onPick }) => (
    <DropdownMenu trigger={<Button text={name} />}>
        <ButtonItem onClick={() => { log(`${name} first`); onPick?.(); }}>First</ButtonItem>
        <ButtonItem onClick={() => log(`${name} second`)}>Second</ButtonItem>
    </DropdownMenu>
);

/** Modal > Popup > menu, and a Select, a DatePicker, an InlineMessage, a Section detail and an Accordion in the same Modal. */
export const ModalDeep = () => {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(null);
    return (
        <main>
            <h1>Lab</h1>
            <button type="button">Before</button>
            <Button text="Open modal" onClick={() => setOpen(true)} />
            <button type="button">After</button>
            <Modal open={open} title="Edit session" onOpenChange={(next, details) => { log('modal', details.reason); setOpen(next); }} primaryButton={{ text: 'Save', onClick: () => { log('save'); setOpen(false); } }} secondaryButton={{ text: 'Discard', onClick: () => setOpen(false) }}>
                <Popup trigger={<Button text="Open popup" />} title="Aside" placement="bottom-start">
                    <Menu name="Popup menu" />
                    <Tooltip text="A tip"><button type="button">Tipped</button></Tooltip>
                    <Popup trigger={<Button text="Open inner popup" />} title="Inner" placement="right"><Menu name="Inner menu" /></Popup>
                </Popup>
                <Select label="Tutor" options={OPTIONS} value={value} onValueChange={setValue} />
                <DatePicker label="Day" />
                <InlineMessage label="About tutors" title="Tutors"><button type="button">Inside message</button></InlineMessage>
                <Section title="Part" detail={<><Menu name="Detail menu" /><button type="button">In detail</button></>} detailTitle="More detail" />
                <Accordion items={[{ key: 'a', header: 'Notes', body: <Menu name="Accordion menu" />, title: 'Notes', content: <Menu name="Accordion menu" /> }]} />
            </Modal>
        </main>
    );
};

/** A floating Panel (PanelOverlay) holding a menu, a Popup, a Select and a button that opens a Modal. */
export const PanelDeep = () => {
    const [open, setOpen] = useState(false);
    const [modal, setModal] = useState(false);
    const [value, setValue] = useState(null);
    const host = useRef(null);
    const bell = useRef(null);
    return (
        <main ref={host} style={{ position: 'relative', height: 640 }}>
            <h1>Lab</h1>
            <Button ref={bell} text="Open panel" onClick={() => setOpen((is) => !is)} />
            <button type="button">Page button</button>
            <PanelOverlay open={open} onOpenChange={(next, details) => { log('panel', details.reason); setOpen(next); }} label="Inbox" placement="end" container={host} triggerRef={bell}>
                <PanelContainer>
                    <PanelHeader title="Inbox" actions={<PanelCloseAction onClick={() => setOpen(false)} />} />
                    <PanelBody>
                        <Menu name="Panel menu" />
                        <Popup trigger={<Button text="Open popup" />} title="Aside" placement="bottom"><Menu name="Popup menu" /></Popup>
                        <Select label="Tutor" options={OPTIONS} value={value} onValueChange={setValue} />
                        <Button text="Open modal" onClick={() => setModal(true)} />
                        <DropdownMenu trigger={<Button text="Row actions" />}><ButtonItem onClick={() => setModal(true)}>Remove</ButtonItem></DropdownMenu>
                    </PanelBody>
                </PanelContainer>
            </PanelOverlay>
            <Modal type="confirm" open={modal} title="Remove this note?" onOpenChange={(next, details) => { log('modal', details.reason); setModal(next); }} secondaryButton={{ text: 'Keep', onClick: () => setModal(false) }} primaryButton={{ text: 'Remove note', appearance: 'danger', onClick: () => { log('removed'); setModal(false); } }} />
        </main>
    );
};

/** Three Popups, each opened from the one before. */
export const PopupsInPopups = () => (
    <main>
        <h1>Lab</h1>
        <Popup trigger={<Button text="One" />} title="First" placement="bottom-start" onOpenChange={(next, d) => log(`one ${next}`, d.reason)}>
            <button type="button">In one</button>
            <Popup trigger={<Button text="Two" />} title="Second" placement="right-start" onOpenChange={(next, d) => log(`two ${next}`, d.reason)}>
                <button type="button">In two</button>
                <Popup trigger={<Button text="Three" />} title="Third" placement="right-start" onOpenChange={(next, d) => log(`three ${next}`, d.reason)}>
                    <button type="button">In three</button>
                    <Menu name="Deep menu" />
                </Popup>
            </Popup>
        </Popup>
        <button type="button">After</button>
    </main>
);

const ROWS = ['Ada Park', 'Bo Reyes', 'Cy Lund'];

/** A table row's menu opens a Modal; confirming removes the row, and with it the trigger. */
export const RowMenuModal = () => {
    const [rows, setRows] = useState(ROWS);
    const [asked, setAsked] = useState(null);
    return (
        <main>
            <h1>Lab</h1>
            <table>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row}>
                            <td>{row}</td>
                            <td>
                                <DropdownMenu trigger={<IconButton icon="ellipsis" label={`Actions for ${row}`} />}>
                                    <ButtonItem onClick={() => log('edit', row)}>Edit</ButtonItem>
                                    <ButtonItem onClick={() => setAsked(row)}>Remove</ButtonItem>
                                </DropdownMenu>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <button type="button">After table</button>
            <Modal type="confirm" open={Boolean(asked)} title={`Remove ${asked}?`} onOpenChange={(next, d) => { log('modal', d.reason); if (!next) setAsked(null); }} secondaryButton={{ text: 'Keep', onClick: () => setAsked(null) }} primaryButton={{ text: 'Remove tutor', appearance: 'danger', onClick: () => { log('remove', asked); setRows((all) => all.filter((row) => row !== asked)); setAsked(null); } }} />
        </main>
    );
};

/** One Modal closes as the next opens: "Next" in the first shows the second. */
export const ModalToModal = () => {
    const [which, setWhich] = useState(null);
    return (
        <main>
            <h1>Lab</h1>
            <Button text="Start" onClick={() => setWhich('a')} />
            <Modal open={which === 'a'} title="Step one" onOpenChange={(next, d) => { log('a', d.reason); if (!next) setWhich(null); }} primaryButton={{ text: 'Next', onClick: () => setWhich('b') }} />
            <Modal open={which === 'b'} title="Step two" onOpenChange={(next, d) => { log('b', d.reason); if (!next) setWhich(null); }} primaryButton={{ text: 'Finish', onClick: () => { log('finish'); setWhich(null); } }} />
        </main>
    );
};

/** A Modal in place in a Card, with the page around it live. */
export const ModalInPlace = () => {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState(null);
    return (
        <main>
            <h1>Lab</h1>
            <button type="button">Page before</button>
            <div style={{ position: 'relative', height: 480, width: 720 }}>
                <Button text="Open in place" onClick={() => setOpen(true)} />
                <button type="button">Behind</button>
                <Modal inline open={open} title="In place" onOpenChange={(next, d) => { log('modal', d.reason); setOpen(next); }} primaryButton={{ text: 'Save', onClick: () => { log('save'); setOpen(false); } }}>
                    <Menu name="Place menu" />
                    <Popup trigger={<Button text="Open popup" />} title="Aside" placement="right"><Menu name="Popup menu" /></Popup>
                    <Select label="Tutor" options={OPTIONS} value={value} onValueChange={setValue} />
                </Modal>
            </div>
            <button type="button">Page after</button>
        </main>
    );
};

const PanelOpener = () => {
    const control = usePanelControl();
    return <Button text="Open details" aria-controls={control.panelId} onClick={() => control.setOpen(true)} />;
};
const Details = () => {
    const control = usePanelControl();
    const [modal, setModal] = useState(false);
    const [value, setValue] = useState(null);
    return (
        <PanelContainer>
            <PanelHeader title="Ada Park" actions={<PanelCloseAction onClick={() => control.setOpen(false)} />} />
            <PanelBody>
                <TextField label="Note" />
                <Menu name="Details menu" />
                <Popup trigger={<Button text="Open popup" />} title="Aside" placement="bottom-start"><Menu name="Popup menu" /></Popup>
                <Select label="Tutor" options={OPTIONS} value={value} onValueChange={setValue} />
                <Section title="Part" detailTitle="More detail" detail={<Menu name="Detail menu" />} />
                <Button text="Open modal" onClick={() => setModal(true)} />
                <Modal type="confirm" open={modal} title="Send this note?" onOpenChange={(next, d) => { log('modal', d.reason); setModal(next); }} secondaryButton={{ text: 'Keep', onClick: () => setModal(false) }} primaryButton={{ text: 'Send note', onClick: () => { log('sent'); setModal(false); } }} />
            </PanelBody>
        </PanelContainer>
    );
};

/** A whole Frame: Sidebar with tabs and account, Inbox, Details Panel with layers in it. */
export const FrameDeep = () => {
    const [inbox, setInbox] = useState(false);
    const [tabs, setTabs] = useState({ sessions: [1, 2, 3, 4, 5].map((n) => ({ id: `s${n}`, label: `${n}:00 PM · Reyes` })) });
    const [active, setActive] = useState('home');
    const host = useRef(null);
    const bell = useRef(null);
    const [modal, setModal] = useState(false);
    const [notes, setNotes] = useState([1, 2, 3].map((n) => ({ id: n, unread: true })));
    const kind = new URLSearchParams(location.search).get('kind') ?? 'details';
    return (
        <div ref={host} style={{ position: 'relative', height: '100vh' }}>
            <Frame
                panelStorageKey={null}
                panelKind={kind}
                panelLabel="Details"
                panel={<Details />}
                style={{ height: '100%' }}
                sidebar={(
                    <Sidebar
                        groups={[{ id: 'top', items: [{ id: 'home', text: 'Home', icon: 'house' }] }, { id: 'work', title: 'Work', items: [{ id: 'sessions', text: 'Sessions', icon: 'calendar' }, { id: 'students', text: 'Students', icon: 'user' }] }]}
                        tabs={tabs}
                        activeId={active}
                        storageKey={null}
                        onSelect={(id) => { log('select', id); setActive(id); }}
                        onSelectTab={(tab) => { log('tab', tab.id); setActive(tab.id); }}
                        onCloseTab={(tab) => { log('close', tab.id); setTabs((all) => ({ sessions: all.sessions.filter((each) => each.id !== tab.id) })); }}
                        onCloseAllTabs={() => { log('close-all'); setTabs({ sessions: [] }); }}
                        account={{ id: 'x', name: 'Dana Fields', role: 'Tutor' }}
                        onProfile={() => setModal(true)}
                        onSignOut={() => log('sign-out')}
                        inboxCount={notes.filter((note) => note.unread).length}
                        inboxOpen={inbox}
                        onInbox={() => { bell.current = document.querySelector('.plus-sidebar-account__bell'); setInbox((is) => !is); }}
                    />
                )}
            >
                <h1>Sessions</h1>
                <PanelOpener />
                <Button text="Open modal from page" onClick={() => setModal(true)} />
                <Menu name="Page menu" />
                <TextField label="Page field" />
            </Frame>
            <PanelOverlay open={inbox} onOpenChange={(next, d) => { log('inbox', d.reason); setInbox(next); }} label="Inbox" container={host} triggerRef={bell}>
                <PanelContainer>
                    <PanelHeader title="Inbox" actions={<PanelCloseAction onClick={() => setInbox(false)} />} />
                    <PanelBody>
                        {notes.map((note) => <NotificationItem key={note.id} title={`Update ${note.id}`} unread={note.unread} onMarkRead={() => { log('read', note.id); setNotes((all) => all.map((each) => (each.id === note.id ? { ...each, unread: false } : each))); }} />)}
                        <Menu name="Inbox menu" />
                    </PanelBody>
                </PanelContainer>
            </PanelOverlay>
            <Modal open={modal} title="Profile" onOpenChange={(next, d) => { log('modal', d.reason); setModal(next); }} primaryButton={{ text: 'Save', onClick: () => { log('save'); setModal(false); } }}>
                <TextField label="Name" />
            </Modal>
        </div>
    );
};

/** Flags over a Modal, with a menu trigger behind both. */
export const FlagsOverModal = () => {
    const [open, setOpen] = useState(false);
    const [flags, setFlags] = useState([]);
    const add = () => setFlags((all) => [...all, { id: `f${all.length}${Date.now()}`, title: `Saved ${all.length + 1}`, children: 'Your note is safe.', autohide: false, actions: [{ text: 'Undo', onClick: () => { log('undo'); return new Promise((done) => { setTimeout(done, 400); }); } }] }]);
    return (
        <main>
            <h1>Lab</h1>
            <Button text="Open modal" onClick={() => setOpen(true)} />
            <Button text="Add flag" onClick={add} />
            <Modal open={open} title="Edit" onOpenChange={(next, d) => { log('modal', d.reason); setOpen(next); }} primaryButton={{ text: 'Add a flag', onClick: add }}><TextField label="Name" /></Modal>
            <FlagGroup flags={flags} onDismiss={(id, d) => { log('flag', d.reason); setFlags((all) => all.filter((flag) => flag.id !== id)); }} aria-label="Notifications" />
        </main>
    );
};

/** CommandMenu opened by its shortcut from the page, a Popup, a Panel and with a Modal already open. */
export const CommandAnywhere = () => {
    const [open, setOpen] = useState(false);
    const [modal, setModal] = useState(false);
    const actions = [
        { value: 'home', label: 'Go home' }, { value: 'slow', label: 'Slow save' }, { value: 'fail', label: 'Failing save' },
        { value: 'off', label: 'Unavailable', disabled: true }, { value: 'modal', label: 'Open a modal' },
    ];
    return (
        <main>
            <h1>Lab</h1>
            <Button text="Open commands" onClick={() => setOpen(true)} />
            <Popup trigger={<Button text="Open popup" />} title="Aside" placement="bottom"><button type="button">In popup</button></Popup>
            <Button text="Open modal" onClick={() => setModal(true)} />
            <TextField label="Page field" />
            <CommandMenu
                open={open}
                shortcut="mod+k"
                actions={actions}
                onOpenChange={(next, d) => { log(`menu ${next}`, d?.reason); setOpen(next); }}
                onAction={(value) => {
                    log('run', value);
                    if (value === 'slow') return new Promise((done) => { setTimeout(done, 600); });
                    if (value === 'fail') return new Promise((_, fail) => { setTimeout(() => fail(new Error('no')), 300); });
                    if (value === 'modal') setModal(true);
                    return undefined;
                }}
            />
            <Modal open={modal} title="Other" onOpenChange={(next, d) => { log('modal', d.reason); setModal(next); }}><TextField label="Name" /></Modal>
        </main>
    );
};

/** Everything that opens, inside a disabled fieldset. */
export const DisabledGroup = () => {
    const [value, setValue] = useState(null);
    return (
        <main>
            <h1>Lab</h1>
            <fieldset disabled>
                <legend>Off</legend>
                <Menu name="Off menu" />
                <Popup trigger={<Button text="Off popup" />} title="Aside" onOpenChange={() => log('popup')}>Text</Popup>
                <InlineMessage label="Off message" title="T" onOpenChange={() => log('message')}>Text</InlineMessage>
                <Tabs defaultValue="a" onValueChange={(v) => log('tab', v)}><Tabs.Tab value="a">Alpha</Tabs.Tab><Tabs.Tab value="b">Beta</Tabs.Tab></Tabs>
                <Card role="button" onClick={() => log('card')} title="Off card" />
                <Section title="Part" detailTitle="Off detail" detail="Text" onDetailOpenChange={() => log('detail')} />
                <Select label="Tutor" options={OPTIONS} value={value} onValueChange={setValue} />
            </fieldset>
            <button type="button">After</button>
        </main>
    );
};

/** A Spotlight beside other layers, on a target that can leave. */
export const SpotlightNest = () => {
    const [open, setOpen] = useState(false);
    const [has, setHas] = useState(true);
    const target = useRef(null);
    return (
        <main style={{ padding: 40 }}>
            <h1>Lab</h1>
            <Button text="Show tip" onClick={() => setOpen(true)} />
            {has && <button type="button" ref={target}>Target</button>}
            <Menu name="Page menu" />
            <Spotlight target={target} open={open} headline="New here" onOpenChange={(next, d) => { log('spot', d.reason); setOpen(next); }} primaryAction={<SpotlightAction onClick={() => { log('ok'); setOpen(false); }}>Got it</SpotlightAction>} secondaryAction={<SpotlightAction appearance="secondary" onClick={() => setHas(false)}>Drop target</SpotlightAction>}>Try this.</Spotlight>
        </main>
    );
};

/** A scrolling area with a menu and a Popup deep in it. */
export const InScroller = () => (
    <main>
        <h1>Lab</h1>
        <div data-testid="scroller" tabIndex={0} style={{ height: 240, overflow: 'auto', border: '1px solid' }}>
            <div style={{ height: 400 }} />
            <Menu name="Scrolled menu" />
            <Popup trigger={<Button text="Scrolled popup" />} title="Aside" placement="bottom">Text <button type="button">In popup</button></Popup>
            <div style={{ height: 800 }} />
        </div>
    </main>
);
export const BannerPage = () => <Page banner={<Banner>Down at noon. <a href="#spot">See when</a></Banner>} title="Lab"><p>Text</p><div style={{ height: 1400 }} /><h2 id="spot">Spot</h2><button type="button">Next stop</button></Page>;
export const FlagsPage = () => {
    const [open, setOpen] = useState(true);
    return <main><h1>Lab</h1><button type="button">Page</button><Flag open={open} title="Saved" autohide={false} onOpenChange={(n, d) => { log('flag', d.reason); setOpen(n); }}>Text</Flag><SectionMessage title="Note" onDismiss={() => log('dismissed')} actions={[{ text: 'Fix it', onClick: () => log('fix') }]}>Body</SectionMessage><button type="button">Below</button></main>;
};

/** A Popup whose own trigger for a second Popup sits between two other controls. */
export const PopupMiddle = () => (
    <main>
        <h1>Lab</h1>
        <Popup trigger={<Button text="One" />} title="First" placement="bottom-start" onOpenChange={(next, d) => log(`one ${next}`, d.reason)}>
            <button type="button">In one</button>
            <Popup trigger={<Button text="Two" />} title="Second" placement="right-start" onOpenChange={(next, d) => log(`two ${next}`, d.reason)}><button type="button">In two</button></Popup>
            <button type="button">Last in one</button>
        </Popup>
        <button type="button">After</button>
    </main>
);

/** The navigation and message parts, held in a Modal that is long enough to scroll. */
export const PartsInModal = () => {
    const [open, setOpen] = useState(false);
    const [state, setState] = useState({ banner: false, message: false, notes: 1, title: 'Update', loading: false, header: 'Nothing yet' });
    const [page, setPage] = useState(1);
    React.useEffect(() => { window.set = (next) => setState((now) => ({ ...now, ...next })); }, []);
    return (
        <main>
            <h1>Lab</h1>
            <Button text="Open modal" onClick={() => setOpen(true)} />
            <Modal open={open} title="Parts" width="10-col" onOpenChange={(next, d) => { log('modal', d.reason); setOpen(next); }}>
                {state.banner && <Banner>Down at noon</Banner>}
                {state.message && <SectionMessage title="Late">Body</SectionMessage>}
                <Breadcrumb items={['Home', 'A', 'B', 'C', 'D'].map((text) => ({ text, href: `#${text}`, onClick: () => log('crumb', text) }))} />
                <NavigationMenu label="Site" items={[{ value: 'g', label: 'Group', links: [{ label: 'Inner link', href: '#i', onClick: () => log('nav link') }] }, { label: 'Plain', href: '#p' }]} />
                <Pagination page={page} pageCount={5} onPageChange={(next) => { log('page', next); setPage(next); }} />
                {Array.from({ length: state.notes }, (_, i) => <NotificationItem key={i} title={`${state.title} ${i}`} unread onMarkRead={() => log('read', i)} />)}
                <EmptyState header={state.header} description="Add one." primaryAction={<Button text="Add" onClick={() => log('add')} />} />
                <SpotlightHost />
                <Dialog title="Drawn dialog" width="4-col" loading={state.loading} onClose={() => log('dialog close')} primaryButton={{ text: 'Go', onClick: () => log('go') }}><Link href="#l" onClick={() => log('link')}>Inside link</Link></Dialog>
                <Page title="Drawn page"><Button text="On page" onClick={() => log('on page')} /></Page>
                <InlineMessage label="Why" title="Because"><button type="button">Reason</button></InlineMessage>
            </Modal>
        </main>
    );
};
const SpotlightHost = () => {
    const [open, setOpen] = useState(false);
    const at = useRef(null);
    return <><button type="button" ref={at} onClick={() => setOpen(true)}>Teach</button><Spotlight target={at} open={open} headline="Tip" onOpenChange={(next, d) => { log('spot', d.reason); setOpen(next); }} primaryAction={<SpotlightAction onClick={() => { log('ok'); setOpen(false); }}>Got it</SpotlightAction>}>Text</Spotlight></>;
};

/** A PLUS table cell and an Accordion, on the page and in a Modal, each holding layers. */
const CellAndAccordion = ({ where }) => (
    <>
        <StaticTable label={`Table ${where}`} head={['Tutor', 'Actions']} columns={['Tutor', 'Actions']} rows={[['Ada Park', <React.Fragment key="c"><Menu name={`Cell menu ${where}`} /><Popup trigger={<Button text={`Cell popup ${where}`} />} title="Cell aside" placement="bottom"><Menu name="Cell inner" /></Popup><InlineMessage label={`Cell note ${where}`} title="Note"><button type="button">Noted</button></InlineMessage><Tooltip text="Cell tip"><button type="button">Cell tipped {where}</button></Tooltip></React.Fragment>]]} />
        <Accordion>
            <Accordion.Item value="n" header={`Notes ${where}`}><Menu name={`Fold menu ${where}`} /><Popup trigger={<Button text={`Fold popup ${where}`} />} title="Fold aside" placement="bottom"><Menu name="Fold inner" /></Popup></Accordion.Item>
        </Accordion>
    </>
);
export const CellsAndFolds = () => {
    const [open, setOpen] = useState(false);
    return (
        <main>
            <h1>Lab</h1>
            <CellAndAccordion where="page" />
            <Button text="Open modal" onClick={() => setOpen(true)} />
            <Modal open={open} title="Holds a table" width="10-col" onOpenChange={(next, d) => { log('modal', d.reason); setOpen(next); }}><CellAndAccordion where="modal" /></Modal>
        </main>
    );
};

/** The quiet parts together, each changed from outside while someone is on it. */
export const QuietParts = () => {
    const [s, setS] = useState({ card: 'Card', extra: false, words: 'Text', banner: 1, crumb: true, link: 'Next page', appearance: 'information' });
    const [spot, setSpot] = useState(false);
    const target = useRef(null);
    React.useEffect(() => { window.set = (next) => setS((now) => ({ ...now, ...next })); }, []);
    return (
        <Page title="Lab" banner={<>{Array.from({ length: s.banner }, (_, i) => <Banner key={i}>{s.words} <a href="#b">More {i}</a></Banner>)}</>}>
            <Card title={s.card}><button type="button">In card</button>{s.extra && <button type="button">Extra</button>}</Card>
            <Breadcrumb items={['Home', 'A', 'B', 'C', 'D'].map((text) => ({ text, href: `#${text}`, onClick: () => log('crumb', text) }))} />
            <Link href="#x" onClick={() => log('link')}>{s.link}</Link>
            <SectionMessage title={s.words} appearance={s.appearance} onDismiss={() => log('dismissed')} actions={[{ text: 'Fix it', onClick: () => log('fix') }]}>{s.words}</SectionMessage>
            <InlineMessage label="Why" title={s.words}>{s.words} <button type="button">Reason</button></InlineMessage>
            <EmptyState header={s.words} primaryAction={<Button text="Add" onClick={() => log("add")} />} />
            <button type="button" ref={target} onClick={() => setSpot(true)}>Target</button>
            <Spotlight target={target} open={spot} headline={s.words} onOpenChange={setSpot} primaryAction={<SpotlightAction onClick={() => setSpot(false)}>Got it</SpotlightAction>}>{s.words}</Spotlight>
        </Page>
    );
};
