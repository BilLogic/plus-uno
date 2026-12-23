/* One component at a time, with the props a stress test needs to change while it is in use. */
import React, { useEffect, useState } from 'react';
import {
    Banner, Breadcrumb, Button, ButtonItem, Card, CommandMenu, Dialog, DropdownMenu, EmptyState, Flag, FlagGroup, Frame, InlineMessage, Link, Modal, NavigationMenu,
    NotificationItem, Page, Pagination, PanelContainer, PanelHeader, Popup, Section, SectionMessage, Sidebar, Tabs, TextField, Tooltip, useFlagQueue,
} from '@/components';
import { log } from './log';

/** Scripts change props from outside with `window.set({ … })`. */
const useOutside = (initial) => {
    const [state, setState] = useState(initial);
    useEffect(() => { window.set = (next) => setState((now) => ({ ...now, ...next })); }, []);
    return [state, setState];
};

export const TabsLab = () => {
    const [state] = useOutside({ count: 4, width: 900, disabled: [], value: undefined, appearance: 'default', labels: null, overflow: 'auto', keepValue: false });
    const [value, setValue] = useState('t0');
    const keys = Array.from({ length: state.count }, (_, i) => `t${i}`);
    return (
        <main>
            <h1>Lab</h1>
            <button type="button">Before</button>
            <div style={{ width: state.width }}>
                <Tabs aria-label="Views" value={state.value ?? value} appearance={state.appearance} overflow={state.overflow} onValueChange={(next) => { log('tab', next); if (!state.keepValue) setValue(next); }}>
                    {keys.map((key, i) => <Tabs.Tab key={key} value={key} disabled={state.disabled.includes(key)}>{state.labels?.[i] ?? `View ${i}`}</Tabs.Tab>)}
                    {keys.map((key, i) => <Tabs.Panel key={`p${key}`} value={key}>Panel {i} <button type="button">In panel {i}</button></Tabs.Panel>)}
                </Tabs>
            </div>
            <button type="button">After</button>
        </main>
    );
};

export const TwoTabs = () => (
    <main><h1>Lab</h1>
        {['One', 'Two'].map((name) => (
            <Tabs key={name} aria-label={name} defaultValue="a"><Tabs.Tab value="a">Alpha</Tabs.Tab><Tabs.Tab value="b">Beta</Tabs.Tab><Tabs.Panel value="a">{name} alpha</Tabs.Panel><Tabs.Panel value="b">{name} beta</Tabs.Panel></Tabs>
        ))}
    </main>
);

export const PaginationLab = () => {
    const [state] = useOutside({ pageCount: 10, delay: 0, navigator: 'icon', refuse: false });
    const [page, setPage] = useState(1);
    return (
        <main><h1>Lab</h1><button type="button">Before</button>
            <Pagination page={page} pageCount={state.pageCount} navigator={state.navigator} onPageChange={(next) => { log('page', next); if (state.refuse) return; if (state.delay) setTimeout(() => setPage(next), state.delay); else setPage(next); }} />
            <button type="button">After</button><p>Now {page}</p>
        </main>
    );
};
export const PaginationOwn = () => { const [state] = useOutside({ pageCount: 10 }); return <main><h1>Lab</h1><Pagination defaultPage={9} pageCount={state.pageCount} onPageChange={(p) => log('page', p)} /></main>; };

export const BreadcrumbLab = () => {
    const [state] = useOutside({ items: ['Home', 'Sessions', 'Algebra', 'Unit 1', 'Unit 2', 'Lesson'] });
    return <main><h1>Lab</h1><Breadcrumb items={state.items.map((text, i) => ({ text, href: `#/${i}`, onClick: () => log('open', `${i} ${text}`) }))} /><button type="button">After</button></main>;
};

export const PopupLab = () => {
    const [state] = useOutside({ has: true, disabled: false, type: 'click', cancel: false, body: 1 });
    return (
        <main style={{ padding: 200 }}><h1>Lab</h1>
            {state.has && <Popup trigger={<Button text="Open popup" disabled={state.disabled} />} title="Aside" triggerType={state.type} placement="bottom" onOpenChange={(next, d) => { log(`popup ${next}`, d.reason); if (!next && state.cancel) d.cancel(); }}><p>Text</p>{Array.from({ length: state.body }, (_, i) => <button key={i} type="button" onClick={() => log('in', i)}>Inside {i}</button>)}</Popup>}
            <InlineMessage label="About" title="Message" onOpenChange={(next, d) => { log(`message ${next}`, d.reason); if (!next && state.cancel) d.cancel(); }}>Text <button type="button">In message</button></InlineMessage>
            <DropdownMenu trigger={<Button text="Open menu" />} onOpenChange={(next, d) => { log(`menu ${next}`, d.reason); if (!next && state.cancel) d.cancel(); }}><ButtonItem>First</ButtonItem></DropdownMenu>
            <button type="button">After</button>
        </main>
    );
};

export const ModalLab = () => {
    const [state, setState] = useOutside({ open: false, mounted: true, trigger: true, loading: false, saving: false, type: undefined, long: false, tabs: false, blanket: true, keyboard: true });
    return (
        <main><h1>Lab</h1>
            {state.trigger && <Button text="Open modal" onClick={() => setState((s) => ({ ...s, open: true }))} />}
            <button type="button">After</button>
            {state.mounted && (
                <Modal open={state.open} type={state.type} title="Edit" loading={state.loading} blanket={state.blanket} keyboard={state.keyboard}
                    tabs={state.tabs ? [{ key: 'a', label: 'Alpha', content: <TextField label="A" /> }, { key: 'b', label: 'Beta', content: <TextField label="B" /> }] : undefined}
                    onOpenChange={(next, d) => { log('modal', d.reason); setState((s) => ({ ...s, open: next })); }}
                    secondaryButton={{ text: 'Discard', onClick: () => { log('discard'); setState((s) => ({ ...s, open: false })); } }}
                    primaryButton={{ text: 'Save', onClick: () => { log('save'); setState((s) => ({ ...s, open: false })); } }}>
                    <TextField label="Name" />
                    {state.extra && <button type="button" onClick={() => setState((s) => ({ ...s, extra: false }))}>Leaves</button>}
                    {state.long && <div style={{ height: 2000 }}>Long</div>}
                </Modal>
            )}
        </main>
    );
};

export const SectionLab = () => {
    const [state] = useOutside({ detail: true, applied: 1 });
    const [open, setOpen] = useState(false);
    const [applied, setApplied] = useState(true);
    return (
        <main><h1>Lab</h1>
            <Section title="Tutors" detailTitle="More" detail={state.detail ? <><DropdownMenu trigger={<Button text="Detail menu" />}><ButtonItem>First</ButtonItem></DropdownMenu><Tooltip text="Tip"><button type="button">Tipped</button></Tooltip><Section title="Inner" detailTitle="Inner more" detail={<button type="button">Deep</button>} /></> : null} detailOpen={open} onDetailOpenChange={(next) => { log('detail', next); setOpen(next); }}
                filters={[{ key: 's', label: 'Status', text: applied ? 'Upcoming' : 'All', isSelected: applied, onClick: () => setApplied(true) }]} count={applied ? '3 of 12' : undefined} onClearAll={() => { log('reset'); setApplied(false); }}>
                <p>Body</p>
            </Section>
            <button type="button">After</button>
        </main>
    );
};

const NAV = [
    { value: 'tutors', label: 'Tutors', links: [{ label: 'Apply', href: '#apply', onClick: () => log('apply') }, { label: 'Train', href: '#train' }] },
    { value: 'schools', label: 'Schools', links: [{ label: 'Pricing', href: '#pricing' }, { label: 'Stories', href: '#stories' }] },
    { value: 'off', label: 'Closed', disabled: true, links: [{ label: 'X', href: '#x' }] },
    { label: 'About', href: '#about', onClick: () => log('about') },
];
export const NavLab = () => {
    const [state] = useOutside({ width: 900, drop: false });
    return <main><h1>Lab</h1><button type="button">Before</button><div style={{ width: state.width }}><NavigationMenu label="Site" items={state.drop ? NAV.slice(1) : NAV} onValueChange={(v, d) => log(`nav ${v}`, d?.reason)} /></div><button type="button">After</button><div style={{ height: 500 }} /></main>;
};

export const InboxLab = () => {
    const [notes, setNotes] = useState([1, 2, 3].map((id) => ({ id, unread: true })));
    return <main><h1>Lab</h1>{notes.map((n) => <NotificationItem key={n.id} title={`Update ${n.id}`} href={`#n${n.id}`} unread={n.unread} onMarkRead={() => { log('read', n.id); setNotes((all) => all.map((each) => (each.id === n.id ? { ...each, unread: false } : each))); }} />)}<button type="button">After</button></main>;
};

export const MessageLab = () => (
    <main><h1>Lab</h1><button type="button">Before</button>
        <SectionMessage title="Note" onDismiss={() => log('dismissed')} actions={[{ text: 'Fix it', onClick: () => log('fix') }]}>Body</SectionMessage>
        <button type="button">After</button></main>
);

export const FlagLab = () => {
    const [state] = useOutside({ delay: 8000 });
    const [flags, setFlags] = useState([]);
    useEffect(() => { window.addFlag = (flag) => setFlags((all) => [...all, { id: String(Math.random()), autohide: false, title: 'Saved', ...flag }]); }, []);
    return <main><h1>Lab</h1><button type="button">Page</button><FlagGroup data-delay={state.delay} flags={flags} onDismiss={(id, d) => { log('dismiss', d.reason); setFlags((all) => all.filter((f) => f.id !== id)); }} aria-label="Notifications" /></main>;
};
export const LoneFlags = () => { const [open, setOpen] = useState([true, true]); return <main><h1>Lab</h1><button type="button">Page</button>{open.map((is, i) => <Flag key={i} open={is} autohide={false} title={`Flag ${i}`} actions={[{ text: 'Undo', onClick: () => log('undo', i) }]} onOpenChange={(next, d) => { log(`flag${i}`, d.reason); setOpen((all) => all.map((each, j) => (j === i ? next : each))); }}>Text</Flag>)}<button type="button">After</button></main>; };

export const CardLab = () => <main><h1>Lab</h1><form onSubmit={(e) => { e.preventDefault(); log('submit'); }}><Card role="button" title="Whole card" onClick={() => log('card')} /></form><Card title="Holds a button" onClick={() => log('area')}><Button text="Main action" onClick={() => log('main')} /><DropdownMenu trigger={<Button text="Card menu" />}><ButtonItem onClick={() => log('row')}>Row</ButtonItem></DropdownMenu><Popup trigger={<Button text="Card popup" />} title="Aside"><button type="button" onClick={() => log('in popup')}>In popup</button></Popup></Card><Link href="#x" onClick={() => log('link')}>A link</Link></main>;

export const CommandLab = () => {
    const [state] = useOutside({ n: 500, loading: false, items: null, filter: true });
    const [open, setOpen] = useState(false);
    const actions = state.items ?? Array.from({ length: state.n }, (_, i) => ({ value: `a${i}`, label: `Action ${i}` }));
    return <main><h1>Lab</h1><Button text="Open commands" onClick={() => setOpen(true)} /><CommandMenu open={open} actions={actions} loading={state.loading} filter={state.filter} onOpenChange={(next, d) => { log(`menu ${next}`, d?.reason); setOpen(next); }} onAction={(v) => log('run', v)} onQueryChange={(q) => log('query', q)} /></main>;
};

export const TooltipLab = () => {
    const [state] = useOutside({ has: true, text: 'A tip' });
    return <main style={{ padding: 100 }}><h1>Lab</h1>{state.has && <Tooltip text={state.text}><button type="button">Tipped</button></Tooltip>}<Tooltip text="Longer words" toggleable>Toggletip</Tooltip><Tooltip text="Second"><button type="button">Tipped two</button></Tooltip><button type="button">After</button></main>;
};
export const InnerSidebar = () => {
    const [inner, setInner] = useState(false);
    const [active, setActive] = useState('home');
    const [tabs, setTabs] = useState({ sessions: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, label: `Session ${id}` })) });
    return <main><h1>Lab</h1><div style={{ width: 240, height: 600 }}><Sidebar storageKey={null} activeId={active} groups={[{ id: 'g', title: 'Work', items: [{ id: 'home', text: 'Home', icon: 'house' }, { id: 'sessions', text: 'Sessions', icon: 'calendar' }] }]} tabs={tabs} onSelect={(id) => { log('select', id); setActive(id); }} onSelectTab={(t) => { log('tab', t.id); setActive(t.id); setInner(true); }} onCloseTab={(t) => { log('close', t.id); setTabs((all) => ({ sessions: all.sessions.filter((e) => e.id !== t.id) })); }} onCloseAllTabs={() => { log('close-all'); setTabs({ sessions: [] }); }} onBack={() => setInner(false)} inner={inner ? { areaLabel: 'Sessions', switcher: { label: 'Session', value: 'a', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], onChange: (id) => log('switch', id) }, rows: [{ id: 'r1', text: 'Plan' }, { id: 'r2', text: 'Live', disabled: true, disabledText: 'Not yet' }] } : undefined} /></div><button type="button">After</button></main>;
};

/** Two of the same on a page: one controlled, one not. */
export const Twins = () => {
    const [both, setBoth] = useState([false, false]);
    const [open, setOpen] = useState(false);
    return (
        <main style={{ padding: 60 }}><h1>Lab</h1>
            <Popup trigger={<Button text="Pop" />} title="Twin" open={open} onOpenChange={setOpen} placement="bottom">Text</Popup>
            <Popup trigger={<Button text="Pop" />} title="Twin" placement="bottom">Text</Popup>
            <InlineMessage label="Info" title="A">One</InlineMessage><InlineMessage label="Info" title="A">Two</InlineMessage>
            <Button text="Both modals" onClick={() => setBoth([true, true])} />
            <Modal open={both[0]} title="First" onOpenChange={(n, d) => { log('first', d.reason); setBoth(([, b]) => [n, b]); }}>One</Modal>
            <Modal open={both[1]} title="Second" onOpenChange={(n, d) => { log('second', d.reason); setBoth(([a]) => [a, n]); }}>Two</Modal>
        </main>
    );
};
const SIDE = [{ id: 'a', title: 'Lists', items: [{ id: 'x', text: 'Students', icon: 'user' }] }];
export const TwinRest = () => (
    <main><h1>Lab</h1>
        {[1, 2].map((n) => (
            <div key={n}>
                <Breadcrumb label={`B${n}`} items={[{ text: 'Home', href: '#h' }]} /><Pagination label={`P${n}`} pageCount={5} defaultPage={1} />
                <NavigationMenu label={`N${n}`} items={[{ value: 'v', label: 'Group', links: [{ label: 'L', href: '#l' }] }]} />
                <Section title="Same" detailTitle="More" detail="Text"><Card title="Same card">x</Card></Section>
                <SectionMessage title="Same">Text</SectionMessage><NotificationItem title="Same" unread onMarkRead={() => {}} />
                <Tooltip text="Tip"><button type="button">Tipped {n}</button></Tooltip><Link href="#q">Same link</Link>
                <Banner>Same</Banner><EmptyState header="None" description="Yet" /><Dialog title="Same dialog" width="4-col">x</Dialog>
                <Page>Page</Page><PanelContainer><PanelHeader title="Same" /></PanelContainer>
                <div style={{ width: 240, height: 200 }}><Sidebar groups={SIDE} label={`S${n}`} storageKey={null} /></div>
            </div>
        ))}
    </main>
);

/** The queue the app uses for Flags, newest pushed last. */
export const FlagQueue = () => {
    const { visible, push, dismiss } = useFlagQueue();
    useEffect(() => { window.pushFlag = push; }, [push]);
    return <main><h1>Lab</h1><button type="button">Page</button><FlagGroup flags={visible} onDismiss={(id, d) => { log('dismiss', d.reason); dismiss(id); }} aria-label="Notifications" /></main>;
};

export const TwoCommands = () => {
    const [open, setOpen] = useState(null);
    return <main><h1>Lab</h1><Button text="Open B" onClick={() => setOpen('b')} />{['a', 'b'].map((id) => <CommandMenu key={id} label={id.toUpperCase()} shortcut={id === 'a' ? 'mod+k' : undefined} open={open === id} actions={[{ value: 'x', label: 'Same' }]} onOpenChange={(next) => setOpen(next ? id : null)} onAction={() => log('run', id)} />)}</main>;
};
export const TwoFrames = () => (
    <div><h1>Lab</h1>
        {[1, 2].map((n) => <div key={n} style={{ height: 380, width: 1200 }}><Frame style={{ height: '100%' }} panelStorageKey={null} sidebar={<Sidebar storageKey={null} label={`S${n}`} groups={[{ id: 'a', items: [{ id: 'x', text: 'A very long name for a row '.repeat(6), icon: 'user' }] }]} />}><p>Frame {n}</p></Frame></div>)}
        <Frame><p>Bare frame</p></Frame>
    </div>
);
