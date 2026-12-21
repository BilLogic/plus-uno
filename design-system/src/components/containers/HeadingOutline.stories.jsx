import React from 'react';
import { expect, within } from 'storybook/test';

import DropdownMenu, { ButtonItem, DropdownMenuSection as MenuSection } from '../buttons/DropdownMenu';
import Popup from '../overlays-and-layering/Popup';
import StaticTable from '../text-and-data-display/StaticTable';
import Flag from '../messaging/Flag';
import Button from '../buttons/Button';
import Modal from './Modal';
import Card from './Card';
import Section from './Section';
import Page from './Page';

/**
 * Headings step down one size per nesting level, and their tags follow the
 * nesting: the page's one h1 is --heading-xxl 32, a section's h2 is
 * --heading-md 20, a subsection's h3 is --heading-sm 16.
 *
 * Container titles are fixed whatever level they sit at, and each is
 * documented on its own template: a modal's is 20 (the dialog's own h1, which
 * names it), and a card's, a popup's and a flag's are 14. A card's title sits
 * over a 14 description, and its tag is one level below its section.
 *
 * Group labels are Label/eyebrow (12 medium, uppercase) and are not headings: a menu's label names a
 * group, and a table's labels are column headers.
 */
export default {
    title: 'Components/Containers/Heading outline',
    tags: ['!dev', '!autodocs'],
};

/** The text style an element draws: size, line height and weight, in px. */
const expectStyle = async (element, name, [size, lineHeight, weight]) => {
    const style = getComputedStyle(element);
    await expect(style.fontSize, `${name} font size`).toBe(`${size}px`);
    await expect(style.lineHeight, `${name} line height`).toBe(`${lineHeight}px`);
    await expect(style.fontWeight, `${name} font weight`).toBe(String(weight));
};

const HEADING_XXL = [32, 36, 400];
const HEADING_MD = [20, 24, 400];
const HEADING_SM = [16, 20, 400];
const HEADING_XS = [14, 20, 500];
const HEADING_XXS = [12, 16, 500];
const LABEL_EYEBROW = [12, 16, 500];
const BODY_DEFAULT = [14, 20, 400];

const headingNamed = (canvas, level, name) => canvas.getByRole('heading', { level, name });

/** A page, a section in it, and a subsection in that, each one size smaller. */
export const PageSectionSubsection = () => (
    <Page title="Sessions">
        <Section title="This week" description="Every session you tutor from Monday to Sunday.">
            <Section title="Monday">
                <p>Two sessions.</p>
            </Section>
        </Section>
    </Page>
);

PageSectionSubsection.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    await expectStyle(headingNamed(canvas, 1, 'Sessions'), 'page', HEADING_XXL);
    await expectStyle(headingNamed(canvas, 2, 'This week'), 'section', HEADING_MD);
    await expectStyle(headingNamed(canvas, 3, 'Monday'), 'subsection', HEADING_SM);
    await expectStyle(canvas.getByText('Every session you tutor from Monday to Sunday.'), 'section description', BODY_DEFAULT);
};

/**
 * A card's title is 14 at every level; its tag is one below its section.
 */
export const CardTitles = () => (
    <Page title="Sessions">
        <Section title="This week">
            <Card title="Lincoln Middle" description="Two students" />
            <Section title="Monday">
                <Card title="South High" description="Three students" />
            </Section>
        </Section>
    </Page>
);

CardTitles.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectStyle(headingNamed(canvas, 3, 'Lincoln Middle'), 'card in a section', HEADING_XS);
    await expectStyle(headingNamed(canvas, 4, 'South High'), 'template card in a subsection', HEADING_XS);
    await expectStyle(canvas.getByText('Three students'), 'template card description', BODY_DEFAULT);
    await expectStyle(canvas.getByText('Two students'), 'card description', BODY_DEFAULT);
};

/** A modal's title is the dialog's h1 at 20, and names the dialog. */
export const ModalTitle = () => (
    <Modal
        open
        inline
        title="Edit session"
        description="Changes apply to every session in the series."
        onClose={() => {}}
        primaryButton={{ text: 'Save' }}
        secondaryButton={{ text: 'Cancel' }}
    >
        <Section title="When">
            <p>Thursdays at 4:00 PM.</p>
        </Section>
    </Modal>
);

ModalTitle.play = async ({ canvasElement }) => {
    // Inline: the modal sits in the canvas, not over the docs page (and is no dialog there).
    const dialog = canvasElement.querySelector('.plus-modal');
    await expect(dialog, 'the modal renders inside the canvas').not.toBeNull();
    const inside = within(dialog);
    await expectStyle(inside.getByRole('heading', { level: 1, name: 'Edit session' }), 'modal title', HEADING_MD);
    await expectStyle(inside.getByText('Changes apply to every session in the series.'), 'modal description', BODY_DEFAULT);
    await expectStyle(inside.getByRole('heading', { level: 2, name: 'When' }), 'section in a modal', HEADING_SM);
    await expectStyle(inside.getByText('Thursdays at 4:00 PM.'), 'section body in a modal', BODY_DEFAULT);
};

/** A popup's title is 14. */
export const PopupTitle = () => (
    <Popup
        title="Session notes"
        triggerType="manual"
        open
        placement="right"
        trigger={<Button>Notes</Button>}
    >
        Shared with the student.
    </Popup>
);

PopupTitle.play = async ({ canvasElement }) => {
    const body = within(document.body);
    await expectStyle(await body.findByText('Session notes'), 'popup title', HEADING_XS);
};

/** A flag's title is 14. */
export const FlagTitle = () => (
    <Flag title="Session moved" show onDismiss={() => {}}>Now Thursday at 4:00 PM.</Flag>
);

FlagTitle.play = async ({ canvasElement }) => {
    await expectStyle(within(canvasElement).getByText('Session moved'), 'flag title', HEADING_XS);
};

/** A menu group's label is Label/eyebrow; a table's column headers are Heading/xxsmall. */
export const GroupLabels = () => (
    <div style={{ display: 'flex', gap: 'var(--inline-2xl)', alignItems: 'flex-start' }}>
        <DropdownMenu open trigger={<Button>Sort</Button>}>
            <MenuSection title="Order">
                <ButtonItem onClick={() => {}}>Newest</ButtonItem>
                <ButtonItem onClick={() => {}}>Oldest</ButtonItem>
            </MenuSection>
        </DropdownMenu>
        <StaticTable headers={['Student', 'Grade']} rows={[['Ana', '7'], ['Ben', '8']]} />
    </div>
);

GroupLabels.play = async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await expect(canvas.queryAllByRole('heading')).toHaveLength(0);
    const group = await body.findByRole('group', { name: 'Order' });
    await expectStyle(body.getByText('Order'), 'menu group label', LABEL_EYEBROW);
    await expect(getComputedStyle(body.getByText('Order')).textTransform, 'menu group label case').toBe('uppercase');
    await expect(within(group).getAllByRole('menuitem').map((b) => b.textContent)).toEqual(['Newest', 'Oldest']);
    for (const header of canvas.getAllByRole('columnheader')) {
        await expectStyle(header, `column header ${header.textContent}`, HEADING_XXS);
    }
};
