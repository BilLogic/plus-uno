import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { dragAndDrop } from '@/storybook-docs/lib/test-viewport.js';
import Button from '../buttons/Button';
import Modal from '../containers/Modal';
import { PanelBody, PanelContainer, PanelHeader, PanelOverlay } from '../containers/Panel';
import Cascader from './Cascader';
import DatePicker from './DatePicker';
import TreeSelect from './TreeSelect';

/**
 * Reaching a menu-backed field without a mouse.
 *
 * WHY THIS FILE EXISTS (#323). Two components in this group opened a menu that
 * only a pointer could use.
 *
 * `TreeSelect` carried the right roles and none of
 * the behavior they promise. The trigger was a `combobox` with `aria-expanded`;
 * the panel was a `tree`; every node was a `treeitem` with `aria-selected` and
 * `aria-expanded`. Not one of them was a tab stop, and there was no key handler
 * anywhere in the file — so a screen-reader user was told there was a tree,
 * told which node was selected, and had no way to reach any of it. In `multiple`
 * mode the per-node checkboxes are real inputs, which made the component look
 * partly operable; in single mode there was no keyboard path to a selection at
 * all.
 *
 * A role that describes an interaction the component does not implement is
 * worse than no role: it is an announcement that turns out to be false. axe
 * cannot see that — it checks that roles are used legally, not that they are
 * honored — and the story suite clicked, so the whole keyboard half of this
 * component was unexercised.
 *
 * The assertions below are the contract, not the implementation: Down moves,
 * Right opens and steps in, Left closes and steps out, Enter chooses, Escape
 * closes and returns focus. How focus is held — a roving `tabIndex` here rather
 * than `aria-activedescendant` — is deliberately not asserted.
 */

const stack = { display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '420px' };

const SITES = [
    {
        label: 'Middle schools',
        value: 'middle-schools',
        children: [
            { label: 'Lincoln Middle', value: 'lincoln-middle' },
            { label: 'Roosevelt K-8', value: 'roosevelt-k8' },
        ],
    },
    {
        label: 'High schools',
        value: 'high-schools',
        children: [
            { label: 'North High', value: 'north-high' },
        ],
    },
];

export default {
    title: 'Components/Forms and inputs/Menu keyboard navigation',
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component:
                    'Interaction cover for #323: a component that announces a tree has to be '
                    + 'navigable as one.',
            },
        },
    },
};

/**
 * Open, walk, choose — the whole path, with no pointer at any step.
 *
 * The first assertion is the discriminator for the old state: focus inside the
 * tree. Before the fix nothing in the panel could hold it.
 */
export const OpensAndSelectsFromTheKeyboard = () => {
    const [subject, setSubject] = useState(undefined);
    return (
        <div style={stack}>
            <label htmlFor="mkn-single">Site</label>
            <TreeSelect id="mkn-single" options={SITES} value={subject} onValueChange={setSubject} />
            <p data-testid="mkn-single-value">{subject || 'none'}</p>
        </div>
    );
};

OpensAndSelectsFromTheKeyboard.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popup = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: 'Site' });
    const readout = () => canvas.getByTestId('mkn-single-value').textContent;

    // The label resolves to the input — `id` used to land on the wrapper.
    await expect(trigger.tagName).toBe('INPUT');

    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');

    const tree = await waitFor(() => popup.getByRole('tree'));
    await expect(trigger.getAttribute('aria-controls')).toBe(tree.getAttribute('id'));

    // Focus is IN the tree, on its first row.
    await waitFor(() => expect(tree.contains(document.activeElement)).toBe(true));
    await expect(document.activeElement.textContent).toContain('Middle schools');

    // Right opens the branch, Right again steps into it.
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard('{ArrowRight}');
    await expect(document.activeElement.textContent).toContain('Lincoln Middle');

    // Down within the branch, then choose.
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement.textContent).toContain('Roosevelt K-8');
    await userEvent.keyboard('{Enter}');

    await expect(readout()).toBe('roosevelt-k8');
    // Choosing closes the panel and hands focus back to the trigger.
    await waitFor(() => expect(popup.queryByRole('tree')).toBeNull());
    await expect(document.activeElement).toBe(trigger);
};

/**
 * Left is Right's inverse, and Escape is a way out.
 *
 * A panel that can be entered and not left is a keyboard trap, which is a worse
 * failure than the one this file exists for.
 */
export const CollapsesAndEscapes = () => {
    const [subject, setSubject] = useState('lincoln-middle');
    return (
        <div style={stack}>
            <label htmlFor="mkn-escape">Site</label>
            <TreeSelect id="mkn-escape" options={SITES} value={subject} onValueChange={setSubject} />
        </div>
    );
};

CollapsesAndEscapes.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popup = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: 'Site' });

    trigger.focus();
    await userEvent.keyboard('{Enter}');

    const tree = await waitFor(() => popup.getByRole('tree'));

    // Opening reveals the selection's branch and starts on the selected node.
    await waitFor(() => expect(tree.contains(document.activeElement)).toBe(true));
    await expect(document.activeElement.textContent).toContain('Lincoln Middle');

    // Left from a leaf steps out to its parent.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(document.activeElement.textContent).toContain('Middle schools');

    // Left again collapses the branch it is on.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(document.activeElement.getAttribute('aria-expanded')).toBe('false');

    // End reaches the last visible row — which is High schools, now that Middle schools
    // is shut. Movement follows what is on screen, not what is in the data.
    await userEvent.keyboard('{End}');
    await expect(document.activeElement.textContent).toContain('High schools');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup.queryByRole('tree')).toBeNull());
    await expect(document.activeElement).toBe(trigger);
};

/**
 * `multiple` toggles rather than choosing, and stays open while it does.
 */
export const MultipleTogglesWithoutClosing = () => {
    const [subjects, setSubjects] = useState([]);
    return (
        <div style={stack}>
            <label htmlFor="mkn-multi">Sites</label>
            <TreeSelect id="mkn-multi" multiple options={SITES} value={subjects} onValueChange={setSubjects} />
            <p data-testid="mkn-multi-value">{subjects.join(',') || 'none'}</p>
        </div>
    );
};

MultipleTogglesWithoutClosing.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popup = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: 'Sites' });
    const readout = () => canvas.getByTestId('mkn-multi-value').textContent;

    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    const tree = await waitFor(() => popup.getByRole('tree'));
    await expect(tree.getAttribute('aria-multiselectable')).toBe('true');

    await waitFor(() => expect(tree.contains(document.activeElement)).toBe(true));

    // Space on a parent takes its subtree with it, and leaves the panel open.
    await userEvent.keyboard(' ');
    await expect(readout()).toBe('middle-schools,lincoln-middle,roosevelt-k8');
    await expect(popup.getByRole('tree')).toBeTruthy();

    // And off again.
    await userEvent.keyboard(' ');
    await expect(readout()).toBe('none');
};

/* ---------------------------------------------------------------------------
 * `Cascader`, which was the worse of the two: it had neither the behavior nor
 * the roles. The trigger was a read-only text input with no `combobox` role and
 * no `aria-expanded`, so nothing said a menu existed, let alone that it had
 * opened; the options were `div`s with an `onClick`; the columns previewed on
 * hover, which is an affordance a keyboard does not have; and the only
 * dismissal was a `mousedown` outside the wrapper.
 * ------------------------------------------------------------------------- */

const REGIONS = [
    {
        label: 'Scotland',
        value: 'scotland',
        children: [
            { label: 'Edinburgh', value: 'edinburgh' },
            { label: 'Glasgow', value: 'glasgow' },
        ],
    },
    {
        label: 'Wales',
        value: 'wales',
        children: [
            { label: 'Cardiff', value: 'cardiff' },
            { label: 'Swansea', value: 'swansea', disabled: true },
        ],
    },
];

/**
 * Down the first column, right into the second, and commit — no pointer.
 */
export const CascaderWalksItsColumns = () => {
    const [path, setPath] = useState([]);
    return (
        <div style={stack}>
            <label htmlFor="mkn-cascader">Region</label>
            <Cascader id="mkn-cascader" options={REGIONS} value={path} onValueChange={setPath} />
            <p data-testid="mkn-cascader-value">{path.join(' / ') || 'none'}</p>
        </div>
    );
};

CascaderWalksItsColumns.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popup = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: 'Region' });
    const readout = () => canvas.getByTestId('mkn-cascader-value').textContent;

    // The label resolves to the input, and the input says what it opens.
    await expect(trigger.tagName).toBe('INPUT');
    await expect(trigger.getAttribute('aria-expanded')).toBe('false');

    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(trigger.getAttribute('aria-expanded')).toBe('true'));

    const firstColumn = await waitFor(() => popup.getByRole('listbox', { name: 'Options' }));
    await waitFor(() => expect(firstColumn.contains(document.activeElement)).toBe(true));
    await expect(document.activeElement.textContent).toContain('Scotland');

    // Down within the column.
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement.textContent).toContain('Wales');

    // Right opens the child column and steps into it.
    await userEvent.keyboard('{ArrowRight}');
    const second = await waitFor(() => popup.getByRole('listbox', { name: /Options under/ }));
    await waitFor(() => expect(second.contains(document.activeElement)).toBe(true));
    await expect(document.activeElement.textContent).toContain('Cardiff');

    // A disabled option is stepped over, not landed on and refused.
    await userEvent.keyboard('{ArrowDown}');
    await expect(document.activeElement.textContent).toContain('Cardiff');

    // Enter on a leaf commits the whole path and closes.
    await userEvent.keyboard('{Enter}');
    await expect(readout()).toBe('wales / cardiff');
    await waitFor(() => expect(popup.queryByRole('listbox')).toBeNull());
    await expect(document.activeElement).toBe(trigger);
};

/**
 * Left is the way back, and Escape is the way out.
 */
export const CascaderGoesBackAndCloses = () => {
    const [path, setPath] = useState([]);
    return (
        <div style={stack}>
            <label htmlFor="mkn-cascader-back">Region</label>
            <Cascader id="mkn-cascader-back" options={REGIONS} value={path} onValueChange={setPath} />
        </div>
    );
};

CascaderGoesBackAndCloses.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const popup = within(canvasElement.ownerDocument.body);
    const trigger = canvas.getByRole('combobox', { name: 'Region' });

    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => popup.getByRole('listbox', { name: 'Options' }));

    // Into the second column…
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement.textContent).toContain('Edinburgh'));

    // …and back out, landing on the parent that opened it.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(document.activeElement.textContent).toContain('Scotland');

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup.queryByRole('listbox')).toBeNull());
    await expect(document.activeElement).toBe(trigger);
};

/* ---------------------------------------------------------------------------
 * The focus every field popup shares (`AnchoredListboxSurface`). The popup is
 * drawn at the end of the page, so the page's own Tab order would skip it.
 * ------------------------------------------------------------------------- */

/** Tab goes from the field into its open popup, then on to whatever follows the field. */
export const TabGoesThroughThePopup = () => {
    const [site, setSite] = useState(undefined);
    const [region, setRegion] = useState([]);
    const [date, setDate] = useState('2026-10-14');
    return (
        <div style={stack}>
            <TreeSelect label="Site" options={SITES} value={site} onValueChange={setSite} />
            <Button>After site</Button>
            <Cascader label="Region" options={REGIONS} value={region} onValueChange={setRegion} />
            <Button>After region</Button>
            <DatePicker aria-label="Date" value={date} onValueChange={setDate} />
            <Button>After date</Button>
        </div>
    );
};

TabGoesThroughThePopup.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    const inPopup = () => Boolean(doc.activeElement.closest('.plus-listbox'));

    for (const [name, after] of [['Site', 'After site'], ['Region', 'After region'], ['Date', 'After date']]) {
        const field = canvas.getByRole('combobox', { name });
        field.focus();
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(doc.querySelector('.plus-listbox'), name).not.toBeNull());
        // A list takes focus as it opens; a calendar leaves it in the field. Tab goes in from either.
        await waitFor(() => expect(inPopup() || name === 'Date').toBe(true));
        field.focus();
        await userEvent.tab();
        await expect(inPopup(), `${name}: Tab enters the popup`).toBe(true);
        await expect(field).toHaveAttribute('aria-expanded', 'true');

        for (let presses = 0; inPopup() && presses < 8; presses += 1) await userEvent.tab();
        await expect(canvas.getByRole('button', { name: after })).toHaveFocus();
        await waitFor(() => expect(field).toHaveAttribute('aria-expanded', 'false'));
        await waitFor(() => expect(doc.querySelector('.plus-listbox')).toBeNull());
    }
};

const MANY = Array.from({ length: 40 }, (_, i) => ({ label: `School ${i + 1}`, value: `school-${i + 1}` }));

/** A long list opens on its chosen row, scrolled into view, and the page stays where it is. */
export const OpensAtTheChosenRow = () => (
    <div style={{ ...stack, paddingBlockEnd: '150vh' }}>
        <TreeSelect label="Site" options={MANY} value="school-35" onValueChange={() => {}} />
        <Cascader label="School" options={MANY} value={['school-35']} onValueChange={() => {}} />
    </div>
);

OpensAtTheChosenRow.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    for (const name of ['Site', 'School']) {
        const field = canvas.getByRole('combobox', { name });
        const top = field.getBoundingClientRect().top;
        await userEvent.click(field);
        await waitFor(() => expect(doc.activeElement.textContent).toBe('School 35'));
        const popup = doc.querySelector('.plus-listbox').getBoundingClientRect();
        const row = doc.activeElement.getBoundingClientRect();
        await expect(row.top, `${name}: the row is inside its popup`).toBeGreaterThanOrEqual(popup.top);
        await expect(row.bottom, `${name}: the row is inside its popup`).toBeLessThanOrEqual(popup.bottom);
        await expect(field.getBoundingClientRect().top, `${name}: the page did not scroll`).toBe(top);
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(field).toHaveFocus());
        await waitFor(() => expect(doc.querySelector('.plus-listbox')).toBeNull());
    }
};

const popupOf = (doc) => doc.querySelector('.plus-listbox');
const inPopupOf = (doc) => Boolean(doc.activeElement.closest('.plus-listbox'));
const PARAGRAPH = { display: 'flex', flexDirection: 'column', gap: '8px' };

/** Opens the field and puts focus inside its popup by Tab. */
const openAndEnter = async (doc, field) => {
    await userEvent.click(field);
    await waitFor(() => expect(popupOf(doc)).not.toBeNull());
    field.focus();
    await userEvent.tab();
    await expect(inPopupOf(doc)).toBe(true);
};

/** Dragging across the page's text selects it while a popup closes; a plain press gives focus back to the field. */
export const PageTextCanBeSelected = () => (
    <div style={stack}>
        <div style={PARAGRAPH}>
            <span id="mkn-drag-from">Sessions run every weekday</span>
            <span id="mkn-drag-to">and finish by six in the evening.</span>
        </div>
        <TreeSelect label="Site" options={SITES} onValueChange={() => {}} />
        <Cascader label="Region" options={REGIONS} onValueChange={() => {}} />
        <DatePicker aria-label="Date" />
    </div>
);

PageTextCanBeSelected.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    for (const name of ['Site', 'Region', 'Date']) {
        const field = canvas.getByRole('combobox', { name });
        await openAndEnter(doc, field);
        if (!(await dragAndDrop('#mkn-drag-from', '#mkn-drag-to'))) return;
        await waitFor(() => expect(popupOf(doc), name).toBeNull());
        await expect(doc.getSelection().toString().trim(), `${name}: the drag selects text`).not.toBe('');
        await expect(field, `${name}: focus does not jump back`).not.toHaveFocus();

        doc.getSelection().removeAllRanges();
        await openAndEnter(doc, field);
        await userEvent.click(canvas.getByText('Sessions run every weekday'));
        await waitFor(() => expect(field, `${name}: a plain press returns focus`).toHaveFocus());
        await waitFor(() => expect(popupOf(doc)).toBeNull());
    }
};

/** In a Modal whose last control is the field, Tab past the popup wraps to the Modal's first control. */
export const TabWrapsInAModal = () => {
    const [field, setField] = useState('Site');
    return (
        <>
            {['Site', 'Region', 'Date'].map((name) => (
                <Button key={name} onClick={() => setField(name)}>{`Show ${name}`}</Button>
            ))}
            <Modal key={field} open title={`Edit ${field}`} showBottomButtons={false} onOpenChange={(open) => !open && setField(null)}>
                {field === 'Site' && <TreeSelect label="Site" options={SITES} onValueChange={() => {}} />}
                {field === 'Region' && <Cascader label="Region" options={REGIONS} onValueChange={() => {}} />}
                {field === 'Date' && <DatePicker aria-label="Date" />}
            </Modal>
        </>
    );
};

TabWrapsInAModal.play = async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const page = within(doc.body);
    for (const name of ['Site', 'Region', 'Date']) {
        if (name !== 'Site') page.getByRole('button', { name: `Show ${name}`, hidden: true }).click();
        const dialog = await waitFor(() => page.getByRole('dialog', { name: `Edit ${name}` }));
        const field = await waitFor(() => page.getByRole('combobox', { name }));
        const first = within(dialog).getAllByRole('button')[0];
        await openAndEnter(doc, field);
        for (let presses = 0; inPopupOf(doc) && presses < 8; presses += 1) await userEvent.tab();
        await waitFor(() => expect(first, `${name}: Tab wraps`).toHaveFocus());
        await waitFor(() => expect(field).toHaveAttribute('aria-expanded', 'false'));
        await waitFor(() => expect(popupOf(doc)).toBeNull());
    }
};

/** A date typed while the calendar is open is finished by Tab: it goes to the next field, not into the calendar. */
export const TabAfterTypingADateMovesOn = () => {
    const [date, setDate] = useState('');
    return (
        <div style={stack}>
            <DatePicker aria-label="Date" value={date} onValueChange={setDate} />
            <Button>After date</Button>
            <p data-testid="mkn-typed-date">{date || 'none'}</p>
        </div>
    );
};

TabAfterTypingADateMovesOn.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const doc = canvasElement.ownerDocument;
    const field = canvas.getByRole('combobox', { name: 'Date' });
    await userEvent.click(field);
    await waitFor(() => expect(popupOf(doc)).not.toBeNull());
    await userEvent.type(field, '10/15/2026', { skipClick: true });
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'After date' })).toHaveFocus();
    await expect(canvas.getByTestId('mkn-typed-date').textContent).toBe('2026-10-15');
    await waitFor(() => expect(field).toHaveAttribute('aria-expanded', 'false'));
    await waitFor(() => expect(popupOf(doc)).toBeNull());

    // Opened again with nothing typed, Tab goes into the calendar.
    await openAndEnter(doc, field);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(field).toHaveFocus());
};

const PressTargets = ({ place }) => (
    <div style={PARAGRAPH}>
        <span id={`mkn-${place}-from`}>{`Sessions in the ${place}`}</span>
        <span id={`mkn-${place}-to`}>finish by six in the evening.</span>
        <TreeSelect label="Site" options={SITES} onValueChange={() => {}} />
        <Cascader label="Region" options={REGIONS} onValueChange={() => {}} />
        <DatePicker aria-label="Date" />
    </div>
);

/** A press on text inside a Modal or a Panel focuses its box, which is not a control: focus still goes back to the field. */
export const PressInAModalOrPanel = () => {
    const [place, setPlace] = useState('Modal');
    const [host, setHost] = useState(null);
    return (
        <>
            <Button onClick={() => setPlace('Panel')}>Show Panel</Button>
            <Modal open={place === 'Modal'} title="In a Modal" showBottomButtons={false} onOpenChange={() => {}}>
                <PressTargets place="Modal" />
            </Modal>
            <div ref={setHost} style={{ position: 'relative', blockSize: '480px' }}>
                <PanelOverlay open={place === 'Panel'} label="In a Panel" container={host} width="320px">
                    <PanelContainer>
                        <PanelHeader title="In a Panel" />
                        <PanelBody><PressTargets place="Panel" /></PanelBody>
                    </PanelContainer>
                </PanelOverlay>
            </div>
        </>
    );
};

PressInAModalOrPanel.play = async ({ canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const page = within(doc.body);
    for (const [place, role] of [['Modal', 'dialog'], ['Panel', 'complementary']]) {
        if (place === 'Panel') page.getByRole('button', { name: 'Show Panel', hidden: true }).click();
        const box = within(await waitFor(() => page.getByRole(role, { name: `In a ${place}` })));
        for (const name of ['Site', 'Region', 'Date']) {
            const field = box.getByRole('combobox', { name });
            await openAndEnter(doc, field);
            await userEvent.click(box.getByText(`Sessions in the ${place}`));
            await waitFor(() => expect(field, `${place}, ${name}: a plain press returns focus`).toHaveFocus());
            await waitFor(() => expect(popupOf(doc)).toBeNull());

            await openAndEnter(doc, field);
            if (!(await dragAndDrop(`#mkn-${place}-from`, `#mkn-${place}-to`))) return;
            await waitFor(() => expect(popupOf(doc)).toBeNull());
            await expect(doc.getSelection().toString().trim(), `${place}, ${name}: the drag selects text`).not.toBe('');
            await expect(field, `${place}, ${name}: focus does not jump back`).not.toHaveFocus();
            doc.getSelection().removeAllRanges();
        }
    }
};

const TYPED = {
    Day: { props: {}, text: '10/15/2026', value: '2026-10-15' },
    Range: { props: { range: true }, text: '10/12/2026 - 10/15/2026', value: ['2026-10-12', '2026-10-15'] },
    Presets: { props: { presets: true, maxDate: '2026-12-31' }, text: '10/12/2026 - 10/15/2026', value: ['2026-10-12', '2026-10-15'] },
};

/** One Tab after typing reports the date once, on the page and as the last field of a Modal. */
export const TypedDateIsReportedOnce = ({ onValueChange }) => {
    const [shown, setShown] = useState('Day page');
    const [kind, place] = shown.split(' ');
    const field = <DatePicker key={shown} aria-label={shown} {...TYPED[kind].props} onValueChange={onValueChange} />;
    return (
        <>
            {Object.keys(TYPED).flatMap((name) => [`${name} page`, `${name} Modal`]).map((name) => (
                <Button key={name} onClick={() => setShown(name)}>{`Show ${name}`}</Button>
            ))}
            {place === 'page' && field}
            <Button>After date</Button>
            {place === 'Modal' && <Modal key={shown} open title={shown} showBottomButtons={false} onOpenChange={() => {}}>{field}</Modal>}
        </>
    );
};
TypedDateIsReportedOnce.args = { onValueChange: fn() };

TypedDateIsReportedOnce.play = async ({ args, canvasElement }) => {
    const doc = canvasElement.ownerDocument;
    const page = within(doc.body);
    for (const place of ['page', 'Modal']) {
        for (const [kind, { text, value }] of Object.entries(TYPED)) {
            const name = `${kind} ${place}`;
            page.getByRole('button', { name: `Show ${name}`, hidden: true }).click();
            const field = await waitFor(() => page.getByRole('combobox', { name }));
            args.onValueChange.mockClear();
            await userEvent.click(field);
            await waitFor(() => expect(popupOf(doc)).not.toBeNull());
            await userEvent.type(field, text, { skipClick: true });
            await userEvent.tab();
            await waitFor(() => expect(popupOf(doc)).toBeNull());
            await expect(field, name).not.toHaveFocus();
            await expect(args.onValueChange.mock.calls, `${name}: one report per Tab`).toEqual([[value]]);
        }
    }
};
