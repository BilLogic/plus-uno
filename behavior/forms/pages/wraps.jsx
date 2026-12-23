import React, { useState } from 'react';
import { Accordion, Button, Fieldset, Modal, Popup } from '@/components';
import { PanelContainer, PanelOverlay } from '@/components/containers/Panel/Panel.jsx';

const InModal = ({ children }) => {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button text="Open modal" onClick={() => setOpen(true)} />
            <Modal title="Host modal" open={open} onOpenChange={setOpen} type="default"
                primaryButton={{ text: 'Done', onClick: () => setOpen(false) }}>
                <div data-host="modal">{children}<button>Modal end</button></div>
            </Modal>
        </>
    );
};
const InPanel = ({ children }) => {
    const [open, setOpen] = useState(false);
    const ref = React.useRef(null);
    return (
        <div style={{ position: 'relative', height: 640 }}>
            <button ref={ref} onClick={() => setOpen((o) => !o)}>Open panel</button>
            <PanelOverlay open={open} onOpenChange={setOpen} placement="end" label="Host panel" triggerRef={ref}>
                <PanelContainer><div data-host="panel" style={{ padding: 16 }}>{children}<button>Panel end</button></div></PanelContainer>
            </PanelOverlay>
        </div>
    );
};
const InPopup = ({ children }) => (
    <Popup trigger={<Button text="Open popup" />} label="Host popup" placement="bottom-start" width="4-col">
        <div data-host="popup">{children}<button>Popup end</button></div>
    </Popup>
);
const InTable = ({ children }) => (
    <table>
        <thead><tr><th>Student</th><th>Value</th></tr></thead>
        <tbody>{['Ada Moss', 'Ben Ortiz'].map((n, i) => (
            <tr key={n}><td>{n}</td><td>{i === 0 ? <div data-host="table">{children}</div> : '—'}</td></tr>
        ))}</tbody>
    </table>
);
const InAccordion = ({ children }) => (
    <Accordion items={[{ value: 'a', header: 'Section one', body: <div data-host="accordion">{children}</div> }, { value: 'b', header: 'Section two', body: 'Text' }]} defaultValue="a" />
);
const InScroll = ({ children }) => (
    <div data-host="scroll" tabIndex={-1} style={{ height: 220, overflow: 'auto', border: '1px solid' }}>
        <div style={{ height: 120 }} />{children}<div style={{ height: 600 }} />
    </div>
);
const InDisabled = ({ children }) => {
    const [disabled, setDisabled] = useState(true);
    window.setDisabled = setDisabled;
    return <Fieldset legend="Session details" disabled={disabled}><div data-host="disabled">{children}</div></Fieldset>;
};
const InForm = ({ children }) => (
    <form data-host="form" onSubmit={(e) => { e.preventDefault(); window.log.push(['submit', Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]))]); }}>
        {children}<button type="submit">Send</button><button type="reset">Reset</button>
    </form>
);
export const wraps = { modal: InModal, panel: InPanel, popup: InPopup, table: InTable, accordion: InAccordion, scroll: InScroll, disabled: InDisabled, form: InForm };
export const Wrapped = ({ wraps: names, children }) => names.reduceRight((inner, name) => {
    const Wrap = wraps[name];
    return <Wrap>{inner}</Wrap>;
}, children);
