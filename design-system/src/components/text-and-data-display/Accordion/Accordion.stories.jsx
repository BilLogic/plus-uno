import { withReducedMotion } from '@/storybook-docs/lib/reduced-motion.js';
import React from 'react';
import { Avatar, Button, Icon, TextField } from '@/components';
import { webAppSourceSnippets } from '@/storybook-docs/web-app-source-snippets.js';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import Accordion from './Accordion';
import { expectHovered, expectPressed, expectFocusRing } from '@/storybook-docs/lib/button-states.js';
import { expectKeepsTypedWords } from '../../_internal/keepsTypedWords.play';
import { probe, px, tokenColor, tokenLength } from '@/storybook-docs/lib/style-probes.js';
import { inEveryColorModeOf } from '@/storybook-docs/lib/color-modes.js';
import { DemoLabel } from '@/storybook-docs/lib/docs-demo-parts';
import { groupArgTypes } from '@/lib/propGroups.js';

export default {
    title: 'Components/Text and data display/Accordion',
    component: Accordion,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: 'A stack of headings that open to show what is under them.'
            }
        }
    },
    argTypes: groupArgTypes(Accordion, {
        children: { table: { disable: true } },
        onClick: {
            storyOnly: true,
            table: { disable: true },
        },
        style: {
            storyOnly: true,
            table: { disable: true },
        },
        // DESIGN
        appearance: {
            control: 'inline-radio',
            options: ['separated', 'grouped'],
            description: 'Separated gives each item its own container; grouped is one bordered box with dividers',
            table: { category: 'Design' }
        },
        flush: {
            control: 'boolean',
            description: 'Grouped look without the outer border, for an accordion inside a card or panel',
            table: { category: 'Design' }
        },

        // CONTENT
        itemCount: {
            control: { type: 'range', min: 1, max: 6, step: 1 },
            description: 'Number of accordion items',
            table: { category: 'Content' }
        },

        // BEHAVIOR
        multiple: {
            control: 'boolean',
            description: 'Allow multiple items to be open simultaneously',
            table: { category: 'Behavior' }
        },

        // DEVELOPMENT
        defaultValue: {
            table: { disable: true, category: 'Development' }
        },
        value: {
            table: { disable: true, category: 'Development' }
        },
        onValueChange: {
            table: { disable: true, category: 'Development' }
        },
        id: {
            control: false,
            table: { disable: true, category: 'Development' }
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' }
        },
        items: {
            table: { disable: true, category: 'Development' }
        },})
};

// Sample accordion content
const sampleItems = [
    {
        value: '0',
        header: 'Session notes',
        body: 'Worked through two-step equations. Maya explained each step back before moving on.'
    },
    {
        value: '1',
        header: 'Goals',
        body: 'Solve multi-step equations without a worked example by the end of the month.'
    },
    {
        value: '2',
        header: 'Progress',
        body: 'Three of four practice sets finished, up from one last week.'
    }
];

// A second header set for any demo that sits open on the same page as
// another open accordion — a panel's accessible name is its own header, so
// two open panels both titled "Session notes" collide under the
// a11y "landmark-unique" rule even though they belong to different accordions.
const groupedSampleItems = sampleItems.map((item) => ({ ...item, header: `${item.header} (grouped)` }));
const flushSampleItems = sampleItems.map((item) => ({ ...item, header: `${item.header} (flush)` }));

const accordionPage = {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--stack-3xl)',
    maxWidth: '800px' /* token gap: 800px */,
};

function AccordionVariantsDemos() {
    return (
        <>
            <section>
                <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                    Separated accordion: each item is its own container, with one open at a time.
                </p>
                <Accordion label="Separated accordion" items={sampleItems} defaultValue="0" />
            </section>
            <section>
                <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                    Grouped accordion: one bordered box with dividers between items.
                </p>
                <Accordion label="Grouped accordion" items={groupedSampleItems} defaultValue="0" appearance="grouped" />
            </section>
            <section>
                <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                    Borderless accordion for seamless integration with surrounding content.
                </p>
                <div style={{ border: 'var(--border-width-default) dashed var(--ds-border)', padding: 0 }}>
                    <Accordion label="Borderless accordion" items={flushSampleItems} defaultValue="0" flush />
                </div>
            </section>
        </>
    );
}

function AccordionBehaviorDemos() {
    return (
        <>
            <section>
                <DemoLabel>ALWAYS OPEN (MULTIPLE EXPANDED)</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                    Multiple accordion items can be open simultaneously.
                </p>
                <Accordion label="Always open" items={sampleItems} defaultValue={['0', '1']} multiple />
            </section>
            <section>
                <DemoLabel>ALL COLLAPSED</DemoLabel>
                <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                    Accordion with no default expanded item.
                </p>
                <Accordion label="All collapsed" items={sampleItems} />
            </section>
        </>
    );
}

function AccordionInteractionDemos() {
    return (
        <section>
            <DemoLabel>WITH DISABLED ITEM</DemoLabel>
            <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                Individual items can be disabled to prevent interaction.
            </p>
            <Accordion
                label="With disabled item"
                items={[
                    { value: '0', header: 'Session notes', body: 'Worked through two-step equations with Maya K. at Lincoln Middle.' },
                    { value: '1', header: 'Parent summary', body: 'Available once your session reflection is submitted.', disabled: true },
                    { value: '2', header: 'Next steps', body: 'Assign two practice sets on solving equations before Thursday.' }
                ]}
                defaultValue="0"
            />
        </section>
    );
}

function AccordionContentDemos() {
    return (
        <section>
            <DemoLabel>USING CHILDREN (ALTERNATIVE PATTERN)</DemoLabel>
            <p className="body-default" style={{ marginBottom: 'var(--stack-xl)' }}>
                Accordion supports both the <code>items</code> array prop and direct child components.
            </p>
            <Accordion label="Using children" defaultValue="custom-1">
                <Accordion.Item value="custom-1" header="Session plan">
                    <p>Review the warm-up problems and target goal before starting the call.</p>
                    <Button appearance="primary" spacing="compact">
                        Open lesson plan
                    </Button>
                </Accordion.Item>
                <Accordion.Item value="custom-2" header="Warm-up check">
                    <p>Three quick problems on two-step equations to check recall from Tuesday.</p>
                </Accordion.Item>
            </Accordion>
        </section>
    );
}

export const Styles = () => (
    <div style={accordionPage}>
        <AccordionVariantsDemos />
    </div>
);
Styles.play = async ({ canvasElement }) => {
    const trigger = canvasElement.querySelector('.plus-accordion-trigger');
    await expect(px(getComputedStyle(trigger.querySelector('.plus-accordion-chevron')).fontSize)).toBe(tokenLength(canvasElement, '--icon-sm'));
};

export const Behavior = () => (
    <div style={accordionPage}>
        <AccordionBehaviorDemos />
    </div>
);

export const InteractionStates = () => (
    <div style={accordionPage}>
        <AccordionInteractionDemos />
    </div>
);

export const Content = () => (
    <div style={accordionPage}>
        <AccordionContentDemos />
    </div>
);

export const Overview = () => (
    <div style={{ width: '100%' }}>
        <Accordion label="Session details" items={sampleItems} defaultValue="0" />
    </div>
);
Overview.parameters = {
    docs: {
        source: { language: 'jsx', code: webAppSourceSnippets.accordion }
    }
};

/**
 * Interactive Playground
 * Customize the accordion attributes in real-time.
 */
const interactiveItems = [
    {
        value: '0',
        header: 'Session notes',
        body: 'Worked through two-step equations with Maya K. and checked three practice problems.'
    },
    {
        value: '1',
        header: 'Goals',
        body: 'Solve equations with variables on both sides without a worked example by Nov 24.'
    },
    {
        value: '2',
        header: 'Materials',
        body: 'Linear equations slide deck and Lincoln Middle Grade 7 practice worksheet.'
    },
    {
        value: '3',
        header: 'Practice sets',
        body: 'Two independent sets assigned for Thursday before the next check-in.'
    },
    {
        value: '4',
        header: 'Attendance',
        body: 'Maya K. joined on time at 3:30 PM ET for the full 45-minute math session.'
    },
    {
        value: '5',
        header: 'Lead tutor note',
        body: 'Good pacing during the warm-up; leave five minutes for the exit ticket.'
    }
];

export const Interactive = (args) => {
    const items = interactiveItems.slice(0, args.itemCount || 3);

    return (
        <div style={{ maxWidth: '800px' /* token gap: 800px */ }}>
            <Accordion
                label="Session details"
                appearance={args.appearance}
                flush={args.flush}
                multiple={args.multiple}
                items={items}
                defaultValue={args.multiple ? ['0'] : '0'}
            />
        </div>
    );
};

Interactive.args = {
    appearance: 'separated',
    flush: false,
    multiple: false,
    itemCount: 3
};

/* ------------------------------------------------------------------- states */

const Sections = ({ defaultValue, disabled = false, appearance }) => (
    <div style={{ maxWidth: '520px' }}>
        <Accordion label="Session details" defaultValue={defaultValue} appearance={appearance}>
            <Accordion.Item value="0" header="Session notes" disabled={disabled}>
                <p>Notes from the last session.</p>
            </Accordion.Item>
            <Accordion.Item value="1" header="Goals">
                <p>Goals for the next session.</p>
            </Accordion.Item>
        </Accordion>
    </div>
);
const trigger = (canvasElement, name = 'Session notes') => within(canvasElement).getByRole('button', { name });

// An open item's body is square-cornered by default and paints over the
// item's rounded bottom border; its bottom corners must follow the border's
// inner curve so the side borders run unbroken into the bottom line.
const expectBodyClosesBorder = async (el) => {
    const item = el.closest('.plus-accordion-item');
    const body = await waitFor(() => {
        const found = item.querySelector('.plus-accordion-body');
        if (!found) throw new Error('the open item has no body');
        return found;
    });
    const itemStyle = getComputedStyle(item);
    const inner = Math.max(0, px(itemStyle.borderBottomLeftRadius) - px(itemStyle.borderBottomWidth));
    await expect(inner).toBeGreaterThan(0);
    const bodyStyle = getComputedStyle(body);
    await expect(px(bodyStyle.borderBottomLeftRadius)).toBe(inner);
    await expect(px(bodyStyle.borderBottomRightRadius)).toBe(inner);
};

/** Rest: a closed trigger sits on the surface. */
export const Rest = {
    render: () => <Sections />,
    play: async ({ canvasElement }) => {
        const el = trigger(canvasElement);
        await expect(el).toHaveAttribute('aria-expanded', 'false');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface'));
    },
};

/** Hovered: the neutral subtle hovered ground. */
export const Hovered = {
    render: () => <Sections />,
    play: async ({ canvasElement }) => {
        await expectHovered(canvasElement, trigger(canvasElement), 'subtle', 'accordion trigger');
    },
};

/** Pressed: the neutral subtle pressed ground. */
export const Pressed = {
    render: () => <Sections />,
    play: async ({ canvasElement }) => {
        await expectPressed(canvasElement, trigger(canvasElement), 'subtle', 'accordion trigger');
    },
};

/** Focused: the 2px ring, 2px off the edge; the ground stays put. */
export const Focused = {
    render: () => <Sections />,
    play: async ({ canvasElement }) => {
        await expectFocusRing(canvasElement, trigger(canvasElement), 'accordion trigger');
    },
};

/** Expanded: the header stays plain on the surface, the border closes around the open body, and a press closes it again. */
export const Expanded = {
    render: () => <Sections defaultValue="0" />,
    play: async ({ canvasElement }) => {
        const el = trigger(canvasElement);
        await expect(el).toHaveAttribute('aria-expanded', 'true');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface'));
        await expectBodyClosesBorder(el);
        await userEvent.click(el);
        await expect(el).toHaveAttribute('aria-expanded', 'false');
    },
};

/** Expanded, grouped: the selected ground, a press closes it again, and the last item open closes the box's border. */
export const ExpandedGrouped = {
    render: () => <Sections defaultValue="0" appearance="grouped" />,
    play: async ({ canvasElement }) => {
        const el = trigger(canvasElement);
        await expect(el).toHaveAttribute('aria-expanded', 'true');
        await expect(getComputedStyle(el).backgroundColor).toBe(tokenColor(canvasElement, '--ds-background-selected'));
        await userEvent.click(el);
        await expect(el).toHaveAttribute('aria-expanded', 'false');
        const last = trigger(canvasElement, 'Goals');
        await userEvent.click(last);
        await expect(last).toHaveAttribute('aria-expanded', 'true');
        await expectBodyClosesBorder(last);
    },
};

/** Disabled: the header takes the disabled colors, is marked aria-disabled and never opens. */
export const Disabled = {
    render: () => <Sections disabled />,
    play: async ({ canvasElement }) => {
        const el = trigger(canvasElement);
        await expect(el).toHaveAttribute('aria-disabled', 'true');
        const item = el.closest('.plus-accordion-item');
        await expect(getComputedStyle(item).opacity, 'a change of color, not a fade').toBe('1');
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            await expect(getComputedStyle(el.querySelector('.plus-accordion-title')).color, `${mode}: title`).toBe(token('--ds-text-disabled'));
            await expect(getComputedStyle(el.querySelector('.plus-accordion-chevron')).color, `${mode}: chevron`).toBe(token('--ds-icon-disabled'));
        });
        await userEvent.click(el, { pointerEventsCheck: 0 });
        await expect(el).toHaveAttribute('aria-expanded', 'false');
    },
};

/** Disabled while open: the header steps down, and the body stays readable, because it is content and not a control. */
export const DisabledOpen = {
    render: () => (
        <div style={{ maxWidth: '520px' /* demo frame */ }}>
            {[['separated', 'Session notes'], ['grouped', 'Parent summary']].map(([appearance, header]) => (
                <Accordion key={appearance} label={header} appearance={appearance} defaultValue="0" style={{ marginBottom: 'var(--stack-lg)' }}>
                    <Accordion.Item value="0" header={header} summary="Submitted" elemBefore={<Icon name="lock" size={16} />} disabled>
                        <p>Notes from the last session.</p>
                    </Accordion.Item>
                    <Accordion.Item value="1" header="Goals">
                        <p>Goals for the next session.</p>
                    </Accordion.Item>
                </Accordion>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const items = canvasElement.querySelectorAll('.plus-accordion-item--disabled');
        await expect(items).toHaveLength(2);
        await inEveryColorModeOf(canvasElement, async (mode, token) => {
            for (const item of items) {
                const color = (selector) => getComputedStyle(item.querySelector(selector)).color;
                await expect(getComputedStyle(item).opacity, `${mode}: no fade`).toBe('1');
                await expect(color('.plus-accordion-title'), `${mode}: title`).toBe(token('--ds-text-disabled'));
                await expect(color('.plus-accordion-summary'), `${mode}: summary`).toBe(token('--ds-text-disabled'));
                await expect(color('.plus-accordion-elem i'), `${mode}: leading icon`).toBe(token('--ds-icon-disabled'));
                await expect(color('.plus-accordion-chevron'), `${mode}: chevron`).toBe(token('--ds-icon-disabled'));
                await expect(color('.plus-accordion-body'), `${mode}: the body stays readable`).toBe(token('--ds-text-subtle'));
            }
            await expect(getComputedStyle(items[1].querySelector('.plus-accordion-trigger')).backgroundColor, `${mode}: the grouped header's fill`).toBe(token('--ds-background-disabled'));
        });
    },
};

const expansionPlay = async ({ canvasElement }, reduced = false) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Session notes' });
    await userEvent.click(trigger);
    const detail = await canvas.findByText('Notes from the session');
    const panel = detail.closest('.plus-accordion-panel');
    await expect(panel).not.toBeNull();
    await waitFor(() => expect(panel.getBoundingClientRect().height).toBeGreaterThan(0));
    if (reduced) await expect(panel.style.height).toBe('auto');
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await waitFor(() => expect(panel, 'closed, it takes no room').not.toBeVisible());
    await expect(detail.isConnected, 'and its contents stay').toBe(true);
};
export const MotionOpenClose = {
    render: () => <Accordion items={[{ value: 'notes', header: 'Session notes', body: 'Notes from the session' }]} />,
    play: expansionPlay,
};
export const MotionReduced = {
    ...MotionOpenClose,
    decorators: [withReducedMotion],
    play: (context) => expansionPlay(context, true),
};

/** Closing a section keeps what was typed in it, by mouse, keyboard and touch. */
export const KeepsTypedWords = {
    render: () => <Accordion items={[{ value: 'notes', header: 'Session notes', body: <TextField label="Anything else?" labelMarker="optional" /> }]} />,
    play: ({ canvasElement }) => expectKeepsTypedWords(canvasElement, { trigger: 'Session notes', field: /Anything else\?/ }),
};

/* --------------------------------------------------- separated + summary */

const reflectionStudents = [
    { value: 'maya', name: 'Maya K.', summary: 'Engaged · 2 tags · note added', body: 'Explained each step back before moving on. Two tags: persistence, checking work.' },
    { value: 'jon', name: 'Jon P.', summary: 'Quiet · 1 tag', body: 'Needed a prompt to start the second set; finished it without help.' },
    { value: 'ana', name: 'Ana R.', summary: 'Distracted · no tags yet', body: 'Joined late and left early. Nothing to tag yet.' },
];

const reflectionItems = reflectionStudents.map(({ name, ...item }) => ({
    ...item,
    header: name,
    elemBefore: <Avatar name={name} size={32} />,
}));

/** A reflection student list: an avatar, the name, and one summary line under it. */
export const WithSummary = {
    render: () => (
        <div style={{ maxWidth: '520px' }}>
            <Accordion label="Students" items={reflectionItems} defaultValue="maya" />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const maya = canvas.getByRole('button', { name: /Maya K\./ });
        await expect(maya).toHaveAttribute('aria-expanded', 'true');
        await expect(within(maya).getByText('Engaged · 2 tags · note added')).toBeVisible();
        const items = canvasElement.querySelectorAll('.plus-accordion-item');
        await expect(items).toHaveLength(3);
        // Each item is its own container with the card radius, and a gap between.
        await expect(getComputedStyle(items[0]).borderTopLeftRadius).toBe(tokenLength(canvasElement, '--card-radius') + 'px');
        const gap = items[1].getBoundingClientRect().top - items[0].getBoundingClientRect().bottom;
        await expect(gap).toBe(tokenLength(canvasElement, '--stack-sm'));
        // A 32px avatar fits inside the slot column.
        const avatar = maya.querySelector('.plus-accordion-elem > *');
        await expect(avatar.getBoundingClientRect().width).toBeLessThanOrEqual(maya.querySelector('.plus-accordion-elem').getBoundingClientRect().width);
        // The open body starts where the title starts.
        const title = maya.querySelector('.plus-accordion-title');
        const body = canvasElement.querySelector('.plus-accordion-body');
        await expect(Math.round(body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft))).toBe(Math.round(title.getBoundingClientRect().left));
    },
};

/** Open and close by click and by keyboard; each header is one button inside a heading. */
export const OpenCloseByClickAndKeyboard = {
    render: () => (
        <div style={{ maxWidth: '520px' }}>
            <Accordion label="Students" items={reflectionItems} />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const jon = canvas.getByRole('button', { name: /Jon P\./ });
        await expect(jon.closest('h2, h3, h4, h5, h6')).not.toBeNull();
        await userEvent.click(jon);
        await expect(jon).toHaveAttribute('aria-expanded', 'true');
        await userEvent.click(jon);
        await expect(jon).toHaveAttribute('aria-expanded', 'false');
        jon.focus();
        await userEvent.keyboard('{Enter}');
        await expect(jon).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard(' ');
        await expect(jon).toHaveAttribute('aria-expanded', 'false');
        await userEvent.keyboard('{Tab}');
        await expect(canvas.getByRole('button', { name: /Ana R\./ })).toHaveFocus();
        // ui-sdk's accordion has no arrow-key navigation; Tab and Shift+Tab move between headers.
        await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
        await expect(jon).toHaveFocus();
    },
};

/** A long title wraps; a long summary stays on one line and is cut with an ellipsis. */
export const Overflow = {
    render: () => (
        <div style={{ maxWidth: '360px' }}>
            <Accordion
                items={[{
                    value: 'long',
                    header: 'Alexandria Montgomery-Featherstonehaugh, Lincoln Middle School Grade 7 math',
                    summary: 'Engaged throughout the warm-up and the first practice set · 4 tags · note added after the session',
                    elemBefore: <Avatar name="Alexandria Montgomery" size={32} />,
                    body: 'Notes from the session.',
                }]}
            />
        </div>
    ),
    play: async ({ canvasElement }) => {
        const summary = canvasElement.querySelector('.plus-accordion-summary');
        await expect(getComputedStyle(summary).textOverflow).toBe('ellipsis');
        await expect(summary.scrollWidth).toBeGreaterThan(summary.clientWidth);
        const item = canvasElement.querySelector('.plus-accordion-item');
        await expect(canvasElement.querySelector('.plus-accordion-trigger').scrollWidth).toBeLessThanOrEqual(item.clientWidth);
    },
};

const LONG_BODY = Array.from({ length: 12 }, (_, line) => <p key={line} className="body-default">Question {line + 1}</p>);

export const HeaderStaysWhenOneAboveFolds = {
    name: 'The pressed header stays put (test)',
    tags: ['!dev', '!autodocs'],
    render: () => (
        <div data-testid="scroller" style={{ blockSize: '400px', overflowY: 'auto' /* a window shorter than a section */ }}>
            {/* Room above, so there is somewhere to scroll once Iris's section folds. */}
            {LONG_BODY}
            <Accordion defaultValue="iris" label="Students">
                <Accordion.Item value="iris" header="Iris">{LONG_BODY}</Accordion.Item>
                <Accordion.Item value="mateo" header="Mateo">{LONG_BODY}</Accordion.Item>
            </Accordion>
            {LONG_BODY}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const scroller = canvas.getByTestId('scroller');
        const mateo = canvas.getByRole('button', { name: 'Mateo' });
        const offset = () => Math.round(mateo.getBoundingClientRect().top - scroller.getBoundingClientRect().top);
        mateo.scrollIntoView({ block: 'center' });
        const before = offset();
        await userEvent.click(mateo);
        await expect(mateo).toHaveAttribute('aria-expanded', 'true');
        await new Promise((resolve) => setTimeout(resolve, 900));
        await expect(Math.abs(offset() - before), 'the header did not move').toBeLessThanOrEqual(2);
    }
};
