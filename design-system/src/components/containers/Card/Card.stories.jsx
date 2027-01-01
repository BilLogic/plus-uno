import React from 'react';
import { expect, within, waitFor, userEvent } from 'storybook/test';
import { withForcedPseudo } from '@/storybook-docs/lib/force-pseudo.js';
import { computedShadow, tokenColor } from '@/storybook-docs/lib/style-probes.js';
import { inEveryColorMode } from '@/storybook-docs/lib/color-modes.js';
import { Avatar, Button, ButtonItem, Calendar, Checkbox, DatePicker, DropdownMenu, IconButton, Image, LinkButton, Modal, Popup, Range, SearchField, Select, Skeleton, StatusTag, Switch, TagInput, TextField, Tile } from '@/components';
import { centerOf, dragTo, inTestRunner, pressAt, pressKey, tapAt, withTestViewport } from '@/storybook-docs/lib/test-viewport.js';
import { newPress } from '@/storybook-docs/lib/new-press.js';
import Card from './';
import { CardJobs } from './CardCases.jsx';
import { ScrollStage } from '@/storybook-docs/lib/fit-stage.jsx';
import { expectFullScale, expectNotInert } from '@/storybook-docs/lib/live-example-asserts.js';
import sessionSummaryLight from '@/assets/images/kit/session-summary-light.svg';
import sessionSummaryDark from '@/assets/images/kit/session-summary-dark.svg';
import { LONG_TUTOR, LONG_TOPIC, expectNoSilentClip, expectInsideWell } from '../../_internal/overflowPlays';
import { expectOnFirstLine, expectOnTextEdge } from '../../_internal/linePlays';
import { typeStyle } from '@/storybook-docs/lib/type-style.js';
import { groupArgTypes } from '@/lib/propGroups.js';

const bodyCopy = (
    <p className="body-lg" style={{ margin: 0 }}>
        Reviewed two-step equations with Ava T. and assigned practice set 4 for Thursday’s session.
    </p>
);

const DemoCaption = ({ children }) => (
    <span
        style={{
            display: 'block',
            marginBottom: 'var(--stack-md)',
            ...typeStyle('heading-xxs'),
            color: 'var(--ds-text-subtle)',
        }}
    >
        {children}
    </span>
);

const sessionBody = (
    <p style={{ margin: 0, ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>Last note: practice set 4 assigned</p>
);

/** One action that goes somewhere is a link, hugging the start of the footer. */
const viewSession = <LinkButton text="View session" href="#view-session" appearance="link" spacing="compact" onClick={(event) => event.preventDefault()} />;

const imagePlaceholder = (ratio) => (
    <Image
        src={sessionSummaryLight}
        alt={`Weekly tutoring session summary (${ratio})`}
    />
);

/** A row of cards at three content widths: the most that keeps each card at its minimum. */
function CardRowsDemo() {
    const people = [
        ['Ana Ruiz', 'Lincoln Middle · Thu 4:00 PM'],
        ['Marcus Lee', 'Roosevelt K-8 · Thu 5:00 PM'],
        ['Priya Shah', 'North High · Fri 3:30 PM'],
        ['Jordan Kim', 'South High · Fri 4:15 PM'],
        ['Ana Ruiz', 'Lincoln Middle · Thu 4:00 PM'],
        ['Marcus Lee', 'Roosevelt K-8 · Thu 5:00 PM'],
    ];
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' /* token gap: 48px */ }}>
            {[['Medium', 720], ['Large', 736], ['X-Large', 1152]].map(([mode, width]) => (
                <div key={mode}>
                    <DemoCaption>{`${mode} · content ${width}`}</DemoCaption>
                    {/* Each row renders at 1:1 scale inside a horizontally scrollable box when wider than the column. */}
                    <ScrollStage width={width}>
                        <div
                            data-row={mode}
                            style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(var(--card-min-width-md), 1fr))',
                                gap: 'var(--grid-gutter)',
                                width,
                            }}
                        >
                            {people.map(([name, detail], i) => (
                                <Card key={`${name}-${i}`} title={name} description={detail} footer={viewSession}>
                                    {sessionBody}
                                </Card>
                            ))}
                        </div>
                    </ScrollStage>
                </div>
            ))}
        </div>
    );
}

export default {
    title: 'Components/Containers/Card',
    component: Card,
    tags: ['!dev', '!autodocs'],
    argTypes: groupArgTypes(Card, {
        children: { table: { disable: true } },
        style: { table: { disable: true } },
        title: {
            control: 'text',
            table: { category: 'Content' },
        },
        description: {
            control: 'text',
            table: { category: 'Content' },
        },
        actions: {
            control: 'text',
            table: { category: 'Slots' },
        },
        header: {
            control: 'text',
            table: { category: 'Slots' },
        },
        image: {
            control: false,
            table: { category: 'Slots' },
        },
        footer: {
            control: 'text',
            table: { category: 'Slots' },
        },
        surface: {
            control: 'select',
            options: ['sunken', 'default', 'raised'],
            table: { category: 'Design' },
        },
        gap: {
            control: 'select',
            options: ['sm', 'md', 'lg'],
            table: { category: 'Design' },
        },
        imagePlacement: {
            control: 'select',
            options: ['top', 'start', 'end'],
            table: { category: 'Design' },
        },
        imageRatio: {
            control: 'select',
            options: ['16:9', '4:3', '1:1'],
            table: { category: 'Design' },
        },
        imageSplit: {
            control: 'select',
            options: ['1/3', '1/2'],
            table: { category: 'Design' },
        },
        minWidth: {
            control: 'text',
            table: { category: 'Design' },
        },
        id: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
        className: {
            control: false,
            table: { disable: true, category: 'Development' },
        },
    }),
};

export const Overview = () => (
    <div style={{ maxWidth: 'var(--card-min-width-lg)', width: '100%' }}>
        <Card title="Grade 7 math · Session 4" description="Lincoln Middle · Thu 4:00 PM">
            {bodyCopy}
        </Card>
    </div>
);
Overview.play = async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.plus-browser-frame'), 'a Card renders without browser chrome').toBeNull();
};

export const Interactive = {
    args: {
        title: 'Card title',
        description: 'A line that says what the card holds.',
        actions: '',
        header: '',
        footer: 'Footer slot',
        surface: 'sunken',
        gap: 'md',
        minWidth: '',
        imagePlacement: 'top',
        imageRatio: '16:9',
        imageSplit: '1/3',
    },
    render: (args) => (
        <Card
            title={args.title || undefined}
            description={args.description || undefined}
            actions={args.actions || undefined}
            header={args.header || undefined}
            footer={args.footer || undefined}
            surface={args.surface}
            image={imagePlaceholder('16:9')}
            imagePlacement={args.imagePlacement}
            imageRatio={args.imageRatio}
            imageSplit={args.imageSplit}
            gap={args.gap}
            minWidth={args.minWidth || undefined}
        >
            {bodyCopy}
        </Card>
    ),
};

/**
 * A PLUS card defaults to `sunken` (`--ds-surface-sunken`, flat). `default` uses
 * `--ds-surface` with a 1px `--ds-border`, flat. `raised` uses the raised
 * pair. A clickable sunken or default card lifts to Raised on hover in place
 * and settles to `--ds-surface-raised-pressed` with `--ds-shadow-raised`; a
 * clickable raised card lifts to hovered + overlay shadow and settles back
 * while pressed; a dragged card keeps the overlay pair. Held in all four
 * modes, with a 1px border width on every card and `--ds-utility-elevation-surface-current`
 * following the chosen surface.
 */
export const Elevation = {
    parameters: { docs: { disable: true }, redline: { gallery: true } },
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--inline-2xl)', flexWrap: 'wrap' }}>
            <Card title="Sunken" minWidth={200 /* token gap: 200px */}>
                <div data-surface-probe="sunken" style={{ background: 'var(--ds-utility-elevation-surface-current)' }}>
                    {bodyCopy}
                </div>
            </Card>
            <Card surface="default" title="Default" minWidth={200 /* token gap: 200px */}>
                <div data-surface-probe="default" style={{ background: 'var(--ds-utility-elevation-surface-current)' }}>
                    {bodyCopy}
                </div>
            </Card>
            <Card surface="raised" title="Raised" minWidth={200 /* token gap: 200px */}>
                <div data-surface-probe="raised" style={{ background: 'var(--ds-utility-elevation-surface-current)' }}>
                    {bodyCopy}
                </div>
            </Card>
            <Card title="Clickable sunken" minWidth={200 /* token gap: 200px */} style={{ width: 'auto' }} role="button" onClick={() => {}}>{bodyCopy}</Card>
            <Card surface="default" title="Clickable default" minWidth={200 /* token gap: 200px */} style={{ width: 'auto' }} role="button" onClick={() => {}}>{bodyCopy}</Card>
            <Card surface="raised" title="Clickable raised" minWidth={200 /* token gap: 200px */} style={{ width: 'auto' }} role="button" onClick={() => {}}>{bodyCopy}</Card>
            <Card title="Dragging" minWidth={200 /* token gap: 200px */} dragging>{bodyCopy}</Card>
        </div>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = (name) => {
            const el = canvas.getByText(name).closest('.plus-container-card');
            el.style.transition = 'none';
            return el;
        };
        const paint = (el) => {
            const style = getComputedStyle(el);
            return { shadow: style.boxShadow, fill: style.backgroundColor };
        };
        const pair = (surface, shadow) => ({
            shadow: shadow ? computedShadow(canvasElement, `var(${shadow})`) : 'none',
            fill: tokenColor(canvasElement, surface),
        });
        const lightRaised = tokenColor(canvasElement, '--ds-surface-raised');

        await inEveryColorMode(async (mode) => {
            const sunkenRest = pair('--ds-surface-sunken', null);
            const defaultRest = pair('--ds-surface', null);
            const raisedRest = pair('--ds-surface-raised', '--ds-shadow-raised');
            const sunkenStatic = card('Sunken');
            const defaultStatic = card('Default');
            const raisedStatic = card('Raised');
            const clickableSunken = card('Clickable sunken');
            const clickableDefault = card('Clickable default');
            const clickableRaised = card('Clickable raised');

            await expect(paint(sunkenStatic), `${mode}: default card rests on sunken, flat`).toEqual(sunkenRest);
            await expect(paint(defaultStatic), `${mode}: default surface rests on --ds-surface, flat`).toEqual(defaultRest);
            await expect(paint(raisedStatic), `${mode}: raised surface rests on the raised pair`).toEqual(raisedRest);

            await expect(getComputedStyle(canvasElement.querySelector('[data-surface-probe="sunken"]')).backgroundColor, `${mode}: surface-current follows sunken`).toBe(sunkenRest.fill);
            await expect(getComputedStyle(canvasElement.querySelector('[data-surface-probe="default"]')).backgroundColor, `${mode}: surface-current follows default`).toBe(defaultRest.fill);
            await expect(getComputedStyle(canvasElement.querySelector('[data-surface-probe="raised"]')).backgroundColor, `${mode}: surface-current follows raised`).toBe(raisedRest.fill);

            await expect(withForcedPseudo(sunkenStatic, ':hover', () => paint(sunkenStatic)), `${mode}: hovering a static sunken card`).toEqual(sunkenRest);
            await expect(withForcedPseudo(clickableSunken, ':hover', () => paint(clickableSunken)), `${mode}: hovering a clickable sunken card lifts to Raised`)
                .toEqual(raisedRest);
            await expect(withForcedPseudo(clickableSunken, ':active', () => paint(clickableSunken)), `${mode}: pressing a clickable sunken card settles to raised shadow`)
                .toEqual(pair('--ds-surface-raised-pressed', '--ds-shadow-raised'));

            await expect(withForcedPseudo(clickableDefault, ':hover', () => paint(clickableDefault)), `${mode}: hovering a clickable default card lifts to Raised`)
                .toEqual(raisedRest);
            await expect(withForcedPseudo(clickableDefault, ':active', () => paint(clickableDefault)), `${mode}: pressing a clickable default card settles to raised shadow`)
                .toEqual(pair('--ds-surface-raised-pressed', '--ds-shadow-raised'));

            await expect(withForcedPseudo(clickableRaised, ':hover', () => paint(clickableRaised)), `${mode}: hovering a clickable raised card`)
                .toEqual(pair('--ds-surface-raised-hovered', '--ds-shadow-overlay'));
            await expect(withForcedPseudo(clickableRaised, ':active', () => paint(clickableRaised)), `${mode}: pressing a clickable raised card`)
                .toEqual(pair('--ds-surface-raised-pressed', '--ds-shadow-raised'));

            await expect(paint(card('Dragging')), `${mode}: a dragged card`).toEqual(pair('--ds-surface-overlay', '--ds-shadow-overlay'));

            await expect(getComputedStyle(sunkenStatic).borderTopWidth, `${mode}: sunken keeps a 1px transparent border`).toBe('1px');
            await expect(getComputedStyle(defaultStatic).borderTopWidth, `${mode}: default keeps a 1px border`).toBe('1px');
            await expect(getComputedStyle(defaultStatic).borderTopColor, `${mode}: default border uses --ds-border`).toBe(tokenColor(canvasElement, '--ds-border'));
            await expect(getComputedStyle(raisedStatic).borderTopWidth, `${mode}: raised keeps a 1px transparent border`).toBe('1px');
            await expect(getComputedStyle(sunkenStatic).color, `${mode}: card text`).toBe(tokenColor(canvasElement, '--ds-text'));
            if (mode.startsWith('dark')) {
                await expect(raisedRest.fill, `${mode}: the raised surface moves with the mode`).not.toBe(lightRaised);
            }
        });
    },
};

/** Every part of a card: image, header with actions, body and footer. */
export const Anatomy = () => (
    <div style={{ maxWidth: 'var(--card-min-width-md)' }}>
        <Card
            image={imagePlaceholder('16:9')}
            title="Ana Ruiz"
            description="Lincoln Middle · Thu 4:00 PM"
            actions={<IconButton icon="ellipsis-vertical" appearance="default" spacing="compact" label="More actions" onClick={() => {}} />}
            footer={viewSession}
        >
            {sessionBody}
        </Card>
    </div>
);

export const Jobs = () => <CardJobs />;

/** One minimum width per story; every width uses the same pad (16) and radius (16). */
const sizedCard = (width) => (
    <div style={{ display: 'flex', alignItems: 'flex-start' }}>
    <Card
        minWidth={`var(--card-min-width-${width})`}
        title="Ana Ruiz"
        description="Lincoln Middle · Thu 4:00 PM"
        footer={viewSession}
    >
        {sessionBody}
    </Card>
    </div>
);

const assertCardPadAndRadius = async ({ canvasElement }) => {
    const card = canvasElement.querySelector('.plus-container-card');
    const inner = canvasElement.querySelector('.plus-container-card-inner');
    const cardStyle = getComputedStyle(card);
    const innerStyle = getComputedStyle(inner);
    for (const corner of ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft']) {
        await expect(cardStyle[`border${corner}Radius`], `card ${corner} radius is 16px`).toBe('16px');
    }
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) {
        await expect(innerStyle[`padding${side}`], `card ${side} padding is 16px`).toBe('16px');
    }
};

export const MinWidth224 = { name: 'Minimum width 224', render: () => sizedCard('sm'), play: assertCardPadAndRadius };
export const MinWidth304 = { name: 'Minimum width 304', render: () => sizedCard('md'), play: assertCardPadAndRadius };
export const MinWidth480 = { name: 'Minimum width 480', render: () => sizedCard('lg'), play: assertCardPadAndRadius };

/** One image ratio per story, edge to edge above the padded content. */
const imageCard = (ratio) => (
    <Card image={imagePlaceholder(ratio)} imageRatio={ratio} title="Ana Ruiz" description="Lincoln Middle · Thu 4:00 PM" style={{ width: 'var(--card-min-width-md)' }}>
        {sessionBody}
    </Card>
);

export const ImageWide = { name: 'Image 16:9', render: () => imageCard('16:9') };
export const ImageStandard = { name: 'Image 4:3', render: () => imageCard('4:3') };
export const ImageSquare = { name: 'Image 1:1', render: () => imageCard('1:1') };

/** An image with a dark variant shows exactly one picture in each color mode. */
export const ImageDarkVariant = {
    name: 'Image with a dark variant',
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--inline-lg)' }}>
            {['light', 'dark'].map((mode) => (
                <div key={mode} data-color-mode={mode} data-testid={`card-${mode}`}>
                    <Card
                        image={<Image src={sessionSummaryLight} srcDark={sessionSummaryDark} alt="Session summary" />}
                        imageRatio="16:9"
                        title="Session summary"
                        style={{ width: 'var(--card-min-width-md)' }}
                    />
                </div>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        const shown = (mode) => [...canvasElement.querySelectorAll(`[data-testid="card-${mode}"] img`)]
            .filter((img) => getComputedStyle(img).display !== 'none');
        await waitFor(() => expect(shown('light')).toHaveLength(1));
        expect(shown('light')[0]).toHaveClass('plus-image--light');
        expect(shown('dark')).toHaveLength(1);
        expect(shown('dark')[0]).toHaveClass('plus-image--dark');
    },
};

/** The image height follows the card width for each ratio, rounded to a multiple of 4. The three widths are test geometry, not recommended sizes. */
export const ImageRatioGrid = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            {/* test geometry: three arbitrary widths, none on the grid */}
            {['16:9', '4:3', '1:1'].flatMap((ratio) => [240, 333, 477].map((width) => (
                <Card key={`${ratio}-${width}`} role="article" aria-label={`${ratio} at ${width}`}
                    image={imagePlaceholder(ratio)} imageRatio={ratio} title="Ana Ruiz"
                    style={{ width }}>
                    {sessionBody}
                </Card>
            )))}
        </div>
    ),
    play: async ({ canvas }) => {
        for (const ratio of ['16:9', '4:3', '1:1']) {
            const [w, h] = ratio.split(':').map(Number);
            for (const width of [240, 333, 477]) {
                const card = canvas.getByRole('article', { name: `${ratio} at ${width}` });
                const media = card.firstElementChild.getBoundingClientRect();
                await expect(media.height % 4, `${ratio} at ${width} is a multiple of 4`).toBe(0);
                await expect(Math.abs(media.height - (card.clientWidth * h) / w), `${ratio} at ${width} follows the width`).toBeLessThanOrEqual(2);
                await expect(getComputedStyle(card.firstElementChild.firstElementChild).objectFit).toBe('cover');
            }
        }
    },
};

/** Without `imageRatio` the image is 16:9. */
export const ImageRatioDefault = {
    render: () => (
        <Card role="article" aria-label="Default ratio" image={imagePlaceholder('16:9')} title="Ana Ruiz" style={{ width: 320 }}>
            {sessionBody}
        </Card>
    ),
    play: async ({ canvas }) => {
        const card = canvas.getByRole('article', { name: 'Default ratio' });
        const media = card.firstElementChild.getBoundingClientRect();
        await expect(media.height % 4).toBe(0);
        await expect(Math.abs(media.height - (card.clientWidth * 9) / 16)).toBeLessThanOrEqual(2);
    },
};

/** Each image placement retains the card's elevation states. */
const placementStory = (imagePlacement, state = 'rest', imageSplit = '1/3') => ({
    render: () => (
        <Card surface="raised" imagePlacement={imagePlacement} imageSplit={imageSplit}
            image={<Image alt="Session illustration" src={sessionSummaryLight}
                />}
            title="Ana Ruiz" description="Lincoln Middle · Thu 4:00 PM" footer={viewSession}
            role="article" aria-label="Session summary" dragging={state === 'dragging'}
            onClick={state === 'hovered' || state === 'pressed' ? () => {} : undefined}
            data-hovered={state === 'hovered' || undefined} data-pressed={state === 'pressed' || undefined}
            style={{ width: 'var(--card-min-width-lg)', maxWidth: '100%' }}>
            {sessionBody}
        </Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByRole('article', { name: 'Session summary' });
        const image = within(card).getByRole('img', { name: 'Session illustration' });
        const heading = within(card).getByRole('heading', { name: 'Ana Ruiz' });
        const root = card.getBoundingClientRect();
        const inner = { width: card.clientWidth, height: card.clientHeight };
        const borderX = parseFloat(getComputedStyle(card).borderLeftWidth);
        const borderY = parseFloat(getComputedStyle(card).borderTopWidth);
        const media = image.getBoundingClientRect();
        const title = heading.getBoundingClientRect();
        if (imagePlacement === 'top') {
            await expect(media.width).toBeCloseTo(inner.width, 0);
            await expect(title.top).toBeGreaterThanOrEqual(media.bottom);
            await expect(media.height % 4).toBe(0);
            await expect(Math.abs(media.height - (media.width * 9) / 16)).toBeLessThanOrEqual(2);
        } else {
            await expect(media.width).toBeCloseTo(inner.width / (imageSplit === '1/2' ? 2 : 3), 0);
            await expect(media.height).toBeCloseTo(inner.height, 0);
            await expect(media.top).toBeCloseTo(root.top + borderY, 0);
            await expect(getComputedStyle(image).objectFit).toBe('cover');
            if (imagePlacement === 'start') {
                await expect(media.left).toBeCloseTo(root.left + borderX, 0);
                await expect(title.left).toBeGreaterThanOrEqual(media.right);
            } else {
                await expect(media.right).toBeCloseTo(root.right - borderX, 0);
                await expect(title.right).toBeLessThanOrEqual(media.left);
            }
        }
        const typeProbe = document.createElement('span');
        typeProbe.style.font = `var(${imagePlacement !== 'top' && imageSplit === '1/2' ? '--heading-md' : '--heading-xs'})`;
        card.appendChild(typeProbe);
        await expect(getComputedStyle(heading).fontSize).toBe(getComputedStyle(typeProbe).fontSize);
        typeProbe.remove();
        const surface = state === 'dragging' ? '--ds-surface-overlay' : state === 'hovered' ? '--ds-surface-raised-hovered' : state === 'pressed' ? '--ds-surface-raised-pressed' : '--ds-surface-raised';
        const shadow = state === 'dragging' || state === 'hovered' ? '--ds-shadow-overlay' : '--ds-shadow-raised';
        card.style.transition = 'none';
        await expect(getComputedStyle(card).backgroundColor).toBe(tokenColor(canvasElement, surface));
        await expect(getComputedStyle(card).boxShadow).toBe(computedShadow(canvasElement, `var(${shadow})`));
        await expect(getComputedStyle(card).overflow).toBe('hidden');
    },
});

export const ImageTop = placementStory('top', 'rest');
export const ImageTopHovered = placementStory('top', 'hovered');
export const ImageTopPressed = placementStory('top', 'pressed');
export const ImageTopDragging = placementStory('top', 'dragging');
export const ImageStart = placementStory('start', 'rest');
export const ImageStartHovered = placementStory('start', 'hovered');
export const ImageStartPressed = placementStory('start', 'pressed');
export const ImageStartDragging = placementStory('start', 'dragging');
export const ImageEnd = placementStory('end', 'rest');
export const ImageEndHovered = placementStory('end', 'hovered');
export const ImageEndPressed = placementStory('end', 'pressed');
export const ImageEndDragging = placementStory('end', 'dragging');
export const ImageStartHalf = placementStory('start', 'rest', '1/2');
export const ImageEndHalf = placementStory('end', 'rest', '1/2');
export const ImageTopIgnoresSplit = placementStory('top', 'rest', '1/2');

const slotNote = (text) => <span style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>{text}</span>;

/** No header: the body carries its own title, as a metric tile does. */
export const BodyOnly = () => (
    <Card style={{ maxWidth: 'var(--card-min-width-lg)' }}>{bodyCopy}</Card>
);

/** A header with actions over the body, and a footer: a link for one action that goes somewhere, or a compact pair with no Primary. */
export const WithFooter = () => (
    <Card
        title="Grade 7 math · Session 4"
        actions={<IconButton appearance="default" spacing="compact" icon="ellipsis" label="More actions" />}
        footer={viewSession}
        style={{ maxWidth: 'var(--card-min-width-lg)' }}
    >
        {bodyCopy}
    </Card>
);

/** `header` replaces the title, description and actions. */
export const CustomHeader = () => (
    <Card header={slotNote('Session notes · Oct 24')} style={{ maxWidth: 'var(--card-min-width-lg)' }}>
        {bodyCopy}
    </Card>
);

/** Sunken surface (default): `--ds-surface-sunken`, flat. */
export const SurfaceSunken = {
    render: () => (
        <Card title="Sunken" description="Default flat surface for grouping static content." minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }}>
            {bodyCopy}
        </Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByText('Sunken').closest('.plus-container-card');
        card.style.transition = 'none';
        await expect(getComputedStyle(card).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-sunken'));
        await expect(getComputedStyle(card).boxShadow).toBe('none');
    },
};

/** Default surface: `--ds-surface` with a 1px `--ds-border`, flat. */
export const SurfaceDefault = {
    render: () => (
        <Card surface="default" title="Default" description="Page fill with a 1px border, flat." minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }}>
            {bodyCopy}
        </Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByText('Default').closest('.plus-container-card');
        card.style.transition = 'none';
        await expect(getComputedStyle(card).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface'));
        await expect(getComputedStyle(card).borderTopWidth).toBe('1px');
        await expect(getComputedStyle(card).borderTopColor).toBe(tokenColor(canvasElement, '--ds-border'));
        await expect(getComputedStyle(card).boxShadow).toBe('none');
    },
};

/** Raised surface: `--ds-surface-raised` with `--ds-shadow-raised`. */
export const SurfaceRaised = {
    render: () => (
        <Card surface="raised" title="Raised" description="Primary card per view, first in reading order." minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }}>
            {bodyCopy}
        </Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByText('Raised').closest('.plus-container-card');
        card.style.transition = 'none';
        await expect(getComputedStyle(card).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-raised'));
        await expect(getComputedStyle(card).boxShadow).toBe(computedShadow(canvasElement, 'var(--ds-shadow-raised)'));
    },
};

/** A card at rest on the default sunken surface. */
export const Static = () => (
    <Card title="Static" minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }}>{bodyCopy}</Card>
);

/** A clickable sunken card lifts to Raised on hover and settles to the raised shadow while pressed. */
export const Clickable = {
    render: () => (
        <Card title="Clickable" minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }} role="button" onClick={() => {}}>{bodyCopy}</Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByText('Clickable').closest('.plus-container-card');
        card.style.transition = 'none';
        await expect(getComputedStyle(card).boxShadow).toBe('none');
        const hoveredShadow = withForcedPseudo(card, ':hover', () => getComputedStyle(card).boxShadow);
        await expect(hoveredShadow).toBe(computedShadow(canvasElement, 'var(--ds-shadow-raised)'));
        await expect(hoveredShadow).not.toBe('none');
    },
};

/** Keyboard focus on a clickable card draws the focus ring; a static card never takes focus. */
export const ClickableFocus = {
    render: () => (
        <Card title="Focusable" minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }} role="button" onClick={() => {}}>{bodyCopy}</Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByText('Focusable').closest('.plus-container-card');
        card.style.transition = 'none';
        await expect(getComputedStyle(card).outlineStyle).toBe('none');
        await expect(card.tagName).toBe('BUTTON');
        await userEvent.tab();
        await expect(card).toHaveFocus();
        const ring = getComputedStyle(card);
        await expect(ring.outlineStyle).toBe('solid');
        await expect(parseFloat(ring.outlineWidth)).toBeGreaterThan(0);
        await expect(ring.outlineColor).toBe(tokenColor(canvasElement, '--ds-border-focused'));
    },
};

/** Plain text in a clickable card is set as in a static one, alone or inside a component with its own type. */
export const ClickableText = {
    render: () => (
        <>
            {['', 'plus-text-host'].map((host) => (
                <div key={host} className={host || undefined} style={{ display: 'grid', gap: 'var(--stack-lg)', ...(host && typeStyle('heading-xxs')) }}>
                    <Card>Reviewed two-step equations with Ava T.</Card>
                    <Card role="button" onClick={() => {}}>Reviewed two-step equations with Ava T.</Card>
                </div>
            ))}
        </>
    ),
    play: async ({ canvasElement }) => {
        const cards = [...canvasElement.querySelectorAll('.plus-container-card')];
        const type = (card) => {
            const { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing } = getComputedStyle(card);
            return { fontFamily, fontSize, fontWeight, lineHeight, letterSpacing };
        };
        await expect(cards.map((card) => card.tagName)).toEqual(['DIV', 'BUTTON', 'DIV', 'BUTTON']);
        await expect(type(cards[1])).toEqual(type(cards[0]));
        await expect(type(cards[3])).toEqual(type(cards[2]));
        await expect(type(cards[3])).not.toEqual(type(cards[1]));
    },
};

/** A dragged card keeps the overlay pair. */
export const Dragging = {
    render: () => (
        <Card title="Dragging" minWidth="var(--card-min-width-sm)" style={{ maxWidth: 'var(--card-min-width-md)' }} dragging>{bodyCopy}</Card>
    ),
    play: async ({ canvas, canvasElement }) => {
        const card = canvas.getByText('Dragging').closest('.plus-container-card');
        card.style.transition = 'none';
        await expect(getComputedStyle(card).backgroundColor).toBe(tokenColor(canvasElement, '--ds-surface-overlay'));
        await expect(getComputedStyle(card).boxShadow).toBe(computedShadow(canvasElement, 'var(--ds-shadow-overlay)'));
    },
};

/** Every surface keeps a 1px border width so forced colors draw its edge. */
export const ForcedColors = {
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--inline-2xl)', flexWrap: 'wrap' }}>
            <Card surface="sunken" title="Sunken" minWidth="var(--card-min-width-sm)">{bodyCopy}</Card>
            <Card surface="default" title="Default" minWidth="var(--card-min-width-sm)">{bodyCopy}</Card>
            <Card surface="raised" title="Raised" minWidth="var(--card-min-width-sm)">{bodyCopy}</Card>
        </div>
    ),
    play: async ({ canvas }) => {
        for (const label of ['Sunken', 'Default', 'Raised']) {
            const card = canvas.getByText(label).closest('.plus-container-card');
            await expect(getComputedStyle(card).borderTopWidth, `${label} keeps a 1px border width`).toBe('1px');
            await expect(getComputedStyle(card).borderTopStyle, `${label} border is solid`).toBe('solid');
        }
    },
};

/** Skeleton bars at the text line heights, in a card kept at its final size. */
export const LoadingCard = {
    name: 'Loading',
    render: () => (
        <Card aria-busy="true" style={{ width: 'var(--card-min-width-md)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--card-stack-md)' }}>
                <Skeleton shape="text" width="50%" />
                <Skeleton shape="text" width="75%" />
                <Skeleton shape="text" width="100%" />
                <Skeleton shape="text" width="40%" />
            </div>
        </Card>
    ),
};

/** At the content widths of the three modes, a md card row holds 2, 2 and 3 cards. */
export const Rows = {
    render: () => <CardRowsDemo />,
    play: async ({ canvas, canvasElement }) => {
        await expectNotInert(canvasElement);
        await expectFullScale(canvasElement);
        const count = (mode) => {
            const cards = Array.from(canvasElement.querySelector(`[data-row="${mode}"]`).children);
            const top = Math.min(...cards.map((card) => Math.round(card.getBoundingClientRect().top)));
            return cards.filter((card) => Math.round(card.getBoundingClientRect().top) === top).length;
        };
        await expect(count('Medium'), 'Medium holds 2 md cards').toBe(2);
        await expect(count('Large'), 'Large holds 2 md cards').toBe(2);
        await expect(count('X-Large'), 'X-Large holds 3 md cards').toBe(3);
        const firstAction = canvas.getAllByRole('link', { name: 'View session' })[0];
        firstAction.focus();
        await expect(firstAction).toHaveFocus();
    },
};

/** Cards reflow at the 480 minimum width independently of the page width. */
export const PlacementBoundary = {
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
            {['start', 'end'].flatMap((placement) => ['1/3', '1/2'].map((split) => (
                <Card key={`${placement}-${split}`} imagePlacement={placement} imageSplit={split}
                    image={imagePlaceholder('1:1')} imageRatio="1:1" title="Ana Ruiz" role="article"
                    aria-label={`${placement} ${split}`} style={{ width: 479 /* token gap: 479px */ }}>
                    {sessionBody}
                </Card>
            )))}
        </div>
    ),
    play: async ({ canvas }) => {
        for (const placement of ['start', 'end']) {
            for (const split of ['1/3', '1/2']) {
                const card = canvas.getByRole('article', { name: `${placement} ${split}` });
                const image = card.firstElementChild;
                const heading = within(card).getByRole('heading', { name: 'Ana Ruiz' });
                for (const width of [479, 480, 600, 479]) {
                    card.style.width = `${width}px`;
                    await waitFor(() => {
                        const innerWidth = card.clientWidth;
                        const media = image.getBoundingClientRect();
                        expect(media.width).toBeCloseTo(width < 480 ? innerWidth : innerWidth / (split === '1/2' ? 2 : 3), 0);
                        if (width < 480) {
                            expect(heading.getBoundingClientRect().top).toBeGreaterThanOrEqual(media.bottom);
                            expect(Math.abs(media.height - innerWidth)).toBeLessThanOrEqual(2);
                        }
                    });
                }
            }
        }
    },
};

/** Wrap: a Card title longer than the Card takes more lines and never ends in an ellipsis; the actions keep their place at the end of the row. */
export const Overflow = {
    render: () => (
        <div style={{ width: 'var(--card-min-width-sm)' }}>
            <Card
                title={`${LONG_TUTOR}: ${LONG_TOPIC}`}
                description="Lincoln Middle · Thu 4:00 PM"
                actions={<IconButton appearance="default" spacing="compact" icon="ellipsis" label="More actions" />}
            >
                {bodyCopy}
            </Card>
        </div>
    ),
    play: async ({ canvasElement }) => {
        const card = canvasElement.querySelector('.plus-container-card');
        const heading = within(card).getByRole('heading');
        const one = parseFloat(getComputedStyle(heading).lineHeight);
        await expect(getComputedStyle(heading).textOverflow, 'a title never ends in an ellipsis').not.toBe('ellipsis');
        await expect(heading.scrollWidth, 'the whole title is shown').toBeLessThanOrEqual(heading.clientWidth + 1);
        await expect(heading.getBoundingClientRect().height, 'it took more than one line').toBeGreaterThan(one * 1.5);
        await expectInsideWell(heading, card);
        await expectInsideWell(within(card).getByRole('button', { name: 'More actions' }), card);
        await expectInsideWell(card, canvasElement.firstElementChild);
        await expectNoSilentClip(card);
    },
};

/** On a phone, an action that leaves the title less than its room drops under it, still at the end; from 768 up it stays beside it. */
export const TestActionsDropOnAPhone = {
    tags: ['!dev', '!autodocs'],
    render: () => (
        <div style={{ maxWidth: 'var(--card-min-width-md)' }}>
            <Card title="Lead Tutor Onboarding" actions={<Button text="Pick your first session" />}>{bodyCopy}</Card>
        </div>
    ),
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const card = canvasElement.querySelector('.plus-container-card');
        const box = (role) => within(card).getByRole(role).getBoundingClientRect();
        await withTestViewport(320, 640, async () => {
            await waitFor(() => expect(box('button').top, 'the action sits under the title').toBeGreaterThanOrEqual(box('heading').bottom));
            await expectInsideWell(within(card).getByRole('button'), card);
        });
        await withTestViewport(768, 640, async () => {
            await waitFor(() => expect(box('button').top, 'the action sits beside the title').toBeLessThan(box('heading').bottom));
        });
    },
};

/** A card with a larger press area, holding one of everything that takes a press of its own. */
const CardWithControls = () => {
    const [log, setLog] = React.useState([]);
    const [asking, setAsking] = React.useState(false);
    const [done, setDone] = React.useState(false);
    const did = (what) => () => setLog((all) => [...all, what]);
    return (
        <>
            <Card
                title="Session with Ana"
                description="Lincoln Middle · Thu 4:00 PM"
                minWidth="var(--card-min-width-sm)"
                onClick={did('card')}
                actions={(
                    <DropdownMenu trigger={<IconButton icon="ellipsis-vertical" appearance="default" spacing="compact" label="More actions" />}>
                        <ButtonItem onClick={did('row')}>Remove</ButtonItem>
                    </DropdownMenu>
                )}
                footer={(
                    <>
                        <LinkButton text="View session" href="#view-session" appearance="link" spacing="compact" onClick={(event) => { event.preventDefault(); did('link')(); }} />
                        <Popup trigger={<Button text="Details" spacing="compact" />} title="Session 12"><Button text="Copy" onClick={did('in the popup')} /></Popup>
                        <Button text="Reschedule" spacing="compact" onClick={() => setAsking(true)} />
                    </>
                )}
            >
                <Checkbox label="Prepared" checked={done} onCheckedChange={(next) => { setDone(next); did('checkbox')(); }} />
                <Modal open={asking} onOpenChange={setAsking} width="4-col" title="Reschedule?" primaryButton={{ text: 'Move', onClick: () => { did('in the Modal')(); setAsking(false); } }}>Ana will be told.</Modal>
            </Card>
            <output>{log.join(', ')}</output>
        </>
    );
};

const pressesInside = (press) => ({
    render: () => <CardWithControls />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const doc = canvasElement.ownerDocument;
        const page = within(doc.body);
        const log = canvasElement.querySelector('output');
        let expected = [];
        /** Presses the control once it has stopped moving, then reads what ran since the last one. */
        const run = async (role, name, ...ran) => {
            const control = await page.findByRole(role, { name });
            await waitFor(() => expect(doc.getAnimations().filter((a) => a.effect.target?.contains(control))).toHaveLength(0));
            await press(control);
            expected = [...expected, ...ran];
            await waitFor(() => expect(log.textContent, `after ${name}`).toBe(expected.join(', ')));
        };
        await run('button', 'More actions');
        await run('menuitem', 'Remove', 'row');
        await run('link', 'View session', 'link');
        await run('checkbox', 'Prepared', 'checkbox');
        await run('button', 'Details');
        await run('button', 'Copy', 'in the popup');
        await pressKey('Escape');
        await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
        await run('button', 'Reschedule');
        await run('button', 'Move', 'in the Modal');
        await waitFor(() => expect(page.queryByRole('dialog')).toBeNull());
        await expect(log.textContent, 'the card never ran').not.toContain('card');
        if (press === byKey) return;
        await press(page.getByText('Lincoln Middle · Thu 4:00 PM'));
        await waitFor(() => expect(log.textContent, 'a press on the card itself still runs it').toBe([...expected, 'card'].join(', ')));
    },
});
const byMouse = (el) => pressAt(...centerOf(el));
const byTouch = (el) => tapAt(...centerOf(el));
const byKey = async (el) => {
    // Two keys this close are one double press, which does nothing on another control.
    await newPress();
    el.focus();
    await pressKey(el.getAttribute('role') === 'checkbox' || el.type === 'checkbox' ? 'Space' : 'Enter');
};

/** A press on a control in the card, or in a menu, Popup or Modal opened from it, runs that control alone. */
export const PressInsideByMouse = pressesInside(byMouse);
export const PressInsideByTouch = pressesInside(byTouch);
export const PressInsideByKeyboard = pressesInside(byKey);

const SITES = [{ value: 'south', label: 'South High' }, { value: 'north', label: 'North High' }];
/** The parts of a control that are not the control's own element, and a control that is off. */
const CardWithParts = () => {
    const [log, setLog] = React.useState([]);
    const [asking, setAsking] = React.useState(false);
    const did = (what) => () => setLog((all) => [...all, what]);
    return (
        <>
            <div style={{ position: 'relative' }}>
                <Card title="Session with Ana" description="Lincoln Middle · Thu 4:00 PM" onClick={did('card')}>
                    <div style={{ display: 'grid', gap: 'var(--stack-md)' }}>
                        <Avatar name="Ana Ruiz" size={32} />
                        <Range label="Confidence" defaultValue={20} />
                        <Switch label="Prepared" />
                        <TextField label="Topic" />
                        <SearchField label="Student" />
                        <Select label="Site" options={SITES} />
                        <TagInput label="Skills" options={SITES} />
                        <DatePicker aria-label="Session date" placeholder="MM/DD/YYYY" />
                        <Calendar />
                        <Button text="Join" disabled />
                        <Button text="Reschedule" onClick={() => setAsking(true)} />
                    </div>
                    <Modal inline open={asking} onOpenChange={setAsking} width="4-col" title="Reschedule?">Ana will be told.</Modal>
                </Card>
            </div>
            <output>{log.join(', ')}</output>
        </>
    );
};

/** A point near the end edge of an element: a field's padding, past its text. */
const endOf = (el) => {
    const { right, top, height } = el.getBoundingClientRect();
    return [right - 3, top + height / 2];
};

const pressesOnParts = (pressPoint) => ({
    render: () => <CardWithParts />,
    play: async ({ canvasElement }) => {
        if (!inTestRunner()) return;
        const canvas = within(canvasElement);
        const log = canvasElement.querySelector('output');
        const part = (selector, at = 0) => canvasElement.querySelectorAll(selector)[at];
        const boxes = [...canvasElement.querySelectorAll('.plus-field')];
        const quiet = async (name, point) => {
            await pressPoint(...point);
            // Whatever it opened goes before the next press.
            await pressKey('Escape');
            await new Promise((resolve) => { setTimeout(resolve, 50); });
            await expect(log.textContent, name).toBe('');
        };
        await quiet('the track of a Range', endOf(part('.plus-form-range-control')));
        await quiet('beside a Switch and its label', endOf(part('.plus-switch-wrapper')));
        await expect(boxes.length, 'a text, search, select, tag and date field').toBe(5);
        for (const box of boxes) await quiet(`the box of ${box.querySelector('input').getAttribute('aria-label') ?? box.closest('[data-slot="field"]')?.textContent}`, endOf(box));
        await quiet('a day in a Calendar', centerOf(canvas.getAllByRole('gridcell').find((cell) => cell.textContent.trim() === '15')));
        await quiet('a disabled Button', centerOf(canvas.getByRole('button', { name: 'Join' })));

        if (pressPoint === pressAt) {
            await dragTo(...centerOf(boxes[0]), ...centerOf(canvas.getByText('Lincoln Middle · Thu 4:00 PM')));
            await expect(log.textContent, 'a selection dragged out of a field').toBe('');
        }

        canvas.getByRole('button', { name: 'Reschedule' }).focus();
        await pressKey('Enter');
        const words = await canvas.findByText('Ana will be told.');
        await waitFor(() => expect(words).toBeVisible());
        await pressPoint(...centerOf(words));
        await expect(log.textContent, 'the words of a Modal in place').toBe('');
        // Beside the dialog, where the Blanket shows.
        const { left } = words.closest('[role="dialog"]').getBoundingClientRect();
        await pressPoint((words.closest('.plus-modal-blanket').getBoundingClientRect().left + left) / 2, centerOf(words)[1]);
        await waitFor(() => expect(canvas.queryByText('Ana will be told.'), 'a press on its Blanket closes it').toBeNull());
        await expect(log.textContent, 'the Blanket of a Modal in place').toBe('');

        await pressPoint(...centerOf(part('.plus-avatar')));
        await waitFor(() => expect(log.textContent, 'an Avatar only displays, so the card runs').toBe('card'));
    },
});

/** A press on any part of a component that holds a control, or on a control that is off, never runs the card. One on something that only displays does. */
export const PressOnPartsByMouse = pressesOnParts(pressAt);
export const PressOnPartsByTouch = pressesOnParts(tapAt);
const headerActionKinds = {
    tag: [<StatusTag key="tag">Done</StatusTag>, 20],
    compact: [<IconButton key="compact" appearance="default" spacing="compact" icon="ellipsis" label="More actions" />, 24],
    default: [<Button key="default" text="Open" />, 32],
};

/** Pictures and marks that can lead a title, as an element beside the words. */
const titleLeads = {
    tile: <Tile size={48} icon="book" label="Lesson" />,
    photo: <Avatar src={sessionSummaryLight} name="Ana Ruiz" size={40} />,
    image: <img src={sessionSummaryLight} alt="" style={{ width: 'var(--image-lg)', height: 'var(--image-lg)' }} />,
    // A checkbox takes the first line of the words beside it, where the other leads take their middle.
    checkbox: <span style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', blockSize: '1lh' }}><input type="checkbox" aria-label="Pick" style={{ margin: 0 }} /></span>,
    skeleton: <Skeleton shape="rect" width={24} height={24} />,
    tag: <StatusTag>New</StatusTag>,
};
const ledTitle = (lead) => (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)' }}>{lead}<span>Start next<br />Reacting to Errors</span></span>
);

/** Actions of any height sit on the first line of a title that wraps. With a description, or an element in the title, they center on the whole heading, which keeps its height. */
export const TestActionsOnFirstLine = {
    name: 'Test: actions sit on the title\'s first line',
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', width: 'var(--card-min-width-md)' }}>
            {Object.entries(headerActionKinds).map(([kind, [actions]]) => (
                <React.Fragment key={kind}>
                    <Card data-kind={kind} data-lines="one" title="Ana Ruiz" actions={actions} />
                    <Card data-kind={kind} data-lines="one" description="Thu 4:00 PM" actions={actions} />
                    <Card data-kind={kind} data-lines="centered" title="Ana Ruiz" description="Thu 4:00 PM" actions={actions} />
                    <Card data-kind={kind} data-lines="centered" title={`${LONG_TUTOR}: ${LONG_TOPIC}`} description="Thu 4:00 PM" actions={actions} />
                    <Card data-kind={kind} data-lines="long" title={`${LONG_TUTOR}: ${LONG_TOPIC}`} actions={actions} />
                </React.Fragment>
            ))}
            {Object.entries(titleLeads).map(([kind, lead]) => (
                <Card key={kind} data-kind={kind} data-lines="centered" title={ledTitle(lead)} actions={headerActionKinds.default[0]} />
            ))}
            <div style={{ width: 'var(--card-min-width-lg)' }}>
                <Card data-kind="compact" data-lines="half" title={`${LONG_TUTOR}: ${LONG_TOPIC}`} image={imagePlaceholder('16:9')} imagePlacement="start" imageSplit="1/2" actions={headerActionKinds.compact[0]} />
                <Card data-kind="half, tile" data-lines="centered" title={ledTitle(titleLeads.tile)} image={imagePlaceholder('16:9')} imagePlacement="start" imageSplit="1/2" actions={headerActionKinds.default[0]} />
                <Card data-kind="half, tag" data-lines="centered" description="Thu 4:00 PM" image={imagePlaceholder('16:9')} imagePlacement="start" imageSplit="1/2" actions={headerActionKinds.tag[0]} />
            </div>
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const card of canvasElement.querySelectorAll('.plus-container-card')) {
            const { kind, lines } = card.dataset;
            const header = card.querySelector('.plus-container-card-header').getBoundingClientRect();
            const heading = card.querySelector('.plus-container-card-heading');
            const control = card.querySelector('.plus-container-card-actions').firstElementChild;
            if (lines === 'centered') {
                const [text, button] = [heading, control].map((el) => el.getBoundingClientRect());
                await expect(Math.abs(text.top + text.height / 2 - button.top - button.height / 2), `${kind}: the actions center on the heading`).toBeLessThanOrEqual(0.5);
                await expect(header.height, `${kind}: the header adds no height`).toBe(Math.max(text.height, button.height));
                continue;
            }
            await expectOnFirstLine(control, heading, `${kind}, ${lines}`);
            if (lines !== 'one') continue;
            const height = headerActionKinds[kind][1];
            await expect(header.height, `${kind}: the header is as tall as its actions`).toBe(height);
            const line = heading.firstElementChild.getBoundingClientRect();
            await expect(line.top - header.top, `${kind}: the text is centered in it`).toBe((height - 20) / 2);
        }
    },
};

/** A link that starts the footer starts on the text's edge, at both spacings and right to left. A pair of Buttons keeps its place. */
export const TestFooterLinkEdge = {
    name: 'Test: a footer link starts on the text\'s edge',
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', width: 'var(--card-min-width-md)' }}>
            {['ltr', 'rtl'].map((dir) => (
                <div key={dir} dir={dir} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
                    {['compact', 'default'].map((spacing) => (
                        <Card key={spacing} title="Ana Ruiz" footer={<LinkButton text="View session" href="#view-session" appearance="link" spacing={spacing} />}>{sessionBody}</Card>
                    ))}
                    <Card title="Ana Ruiz" footer={<><LinkButton text="View session" href="#view-session" appearance="link" spacing="compact" /><Button text="Reschedule" spacing="compact" /></>}>{sessionBody}</Card>
                    <Card data-pair="" title="Ana Ruiz" footer={<><Button text="Reschedule" spacing="compact" /><Button text="Add notes" spacing="compact" /></>}>{sessionBody}</Card>
                </div>
            ))}
        </div>
    ),
    play: async ({ canvasElement }) => {
        for (const card of canvasElement.querySelectorAll('.plus-container-card')) {
            const dir = getComputedStyle(card).direction;
            const text = card.querySelector('.plus-container-card-body p');
            const first = card.querySelector('.plus-container-card-footer').firstElementChild;
            if (card.dataset.pair !== undefined) {
                const side = dir === 'rtl' ? 'right' : 'left';
                await expect(first.getBoundingClientRect()[side], `${dir}: a Button's box is on the edge`).toBe(card.querySelector('.plus-container-card-body').getBoundingClientRect()[side]);
                continue;
            }
            await expectOnTextEdge(first, text, `${dir}, ${first.offsetHeight}`);
        }
    },
};
