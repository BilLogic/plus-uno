import React, { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Button, LinkButton, Logo } from '@/components';
import NavigationMenu from './NavigationMenu';
import { groupArgTypes } from '@/lib/propGroups.js';

const LOGO = (
    <a
        href="#home"
        aria-label="PLUS home"
        style={{ display: 'inline-flex', inlineSize: 'var(--control-md)' }}
        onClick={(event) => event.preventDefault()}
    >
        <Logo />
    </a>
);

const LOG_IN = (
    <LinkButton
        href="#log-in"
        appearance="primary"
        onClick={(event) => event.preventDefault()}
    >
        Log in
    </LinkButton>
);

const prevent = (event) => event.preventDefault();

const makeItems = ({ currentLink, disableTutors = false } = {}) => [
    {
        value: 'schools',
        label: 'For schools',
        links: [
            {
                label: 'How PLUS works',
                description: 'Math tutoring in the school day',
                href: '#how',
                current: currentLink === '#how',
                onClick: prevent,
            },
            {
                label: 'Results',
                description: 'What students gained last year',
                href: '#results',
                current: currentLink === '#results',
                onClick: prevent,
            },
            {
                label: 'Start a partnership',
                description: 'Bring PLUS to your school',
                href: '#partner',
                current: currentLink === '#partner',
                onClick: prevent,
            },
        ],
    },
    {
        value: 'tutors',
        label: 'For tutors',
        disabled: disableTutors,
        links: [
            {
                label: 'Become a tutor',
                href: '#tutor',
                current: currentLink === '#tutor',
                onClick: prevent,
            },
            {
                label: 'Training',
                href: '#training',
                current: currentLink === '#training',
                onClick: prevent,
            },
        ],
    },
    {
        label: 'About',
        href: '#about',
        current: currentLink === '#about',
        onClick: prevent,
    },
];

const longNameItems = [
    {
        value: 'district',
        label: 'Information for schools and district partners',
        links: [
            {
                label: 'Curriculum alignment guide for district instructional leaders and school math coordinators',
                description: 'See how daily tutoring sessions align with grade-level standards across the semester.',
                href: '#alignment',
                onClick: prevent,
            },
            {
                label: 'Implementation checklist',
                href: '#checklist',
                onClick: prevent,
            },
        ],
    },
    {
        label: 'About',
        href: '#about',
        onClick: prevent,
    },
];

const manyLinkItems = [
    {
        value: 'resources',
        label: 'Resources',
        links: Array.from({ length: 40 }, (_, index) => ({
            label: `Resource ${index + 1}`,
            href: `#resource-${index + 1}`,
            onClick: prevent,
        })),
    },
    {
        label: 'About',
        href: '#about',
        onClick: prevent,
    },
];

const Frame = ({ open = false, width, children }) => (
    <div
        style={{
            border: 'var(--border-width-default) solid var(--ds-border)',
            minHeight: open ? '340px' /* demo frame: room for a panel */ : undefined,
            boxSizing: 'border-box',
            width,
            maxWidth: '100%',
        }}
    >
        {children}
    </div>
);

const tabTo = async (target) => {
    for (let step = 0; step < 5 && document.activeElement !== target; step += 1) {
        await userEvent.tab();
    }
    await expect(target).toHaveFocus();
};

export default {
    title: 'Components/Navigation/Navigation menu',
    component: NavigationMenu,
    tags: ['!dev', '!autodocs'],
    parameters: {
        docs: {
            description: {
                component: "A website's main links, with groups that open as panels.",
            },
        },
    },
    argTypes: groupArgTypes(NavigationMenu, {
        label: { control: 'text' },
        items: { control: 'object' },
        value: { control: 'text' },
        defaultValue: { control: 'text' },
        onValueChange: { action: 'onValueChange' },
        elemBefore: { control: false },
        elemAfter: { control: false },
    }),
};

export const InUse = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                defaultValue="schools"
                items={makeItems()}
            />
        </Frame>
    ),
};

export const Rest = {
    render: () => (
        <Frame>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems()}
            />
        </Frame>
    ),
};

export const Open = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                defaultValue="tutors"
                items={makeItems()}
            />
        </Frame>
    ),
};

export const CurrentPage = {
    render: () => (
        <Frame>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems({ currentLink: '#about' })}
            />
        </Frame>
    ),
};

export const CurrentInPanel = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                defaultValue="schools"
                items={makeItems({ currentLink: '#results' })}
            />
        </Frame>
    ),
};

export const Disabled = {
    render: () => (
        <Frame>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems({ disableTutors: true })}
            />
        </Frame>
    ),
};

export const Focused = {
    render: () => (
        <Frame>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems()}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const firstGroup = canvas.getByRole('button', { name: 'For schools' });
        await tabTo(firstGroup);
        await waitFor(() => {
            const styles = getComputedStyle(firstGroup);
            expect(styles.outlineStyle).toBe('solid');
            expect(styles.outlineWidth).not.toBe('0px');
        });
    },
};

export const Keyboard = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems()}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const schools = canvas.getByRole('button', { name: 'For schools' });
        await tabTo(schools);
        await userEvent.keyboard('{ArrowDown}');

        const howLink = await waitFor(() => canvas.getByRole('link', { name: /^How PLUS works/ }));
        await waitFor(() => {
            expect(howLink).toHaveFocus();
        });
        // The panel is drawn inside the nav, so its links belong to the landmark.
        await expect(canvas.getByRole('navigation', { name: 'Main' })).toContainElement(howLink);

        await userEvent.keyboard('{ArrowDown}');
        const resultsLink = canvas.getByRole('link', { name: /^Results/ });
        await waitFor(() => {
            expect(resultsLink).toHaveFocus();
        });

        await userEvent.keyboard('{Escape}');
        await waitFor(() => {
            expect(canvas.queryByRole('link', { name: /^How PLUS works/ })).toBeNull();
        });
        await waitFor(() => {
            expect(schools).toHaveFocus();
        });
    },
};

export const Hover = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems()}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const schools = canvas.getByRole('button', { name: 'For schools' });
        const tutors = canvas.getByRole('button', { name: 'For tutors' });

        await userEvent.hover(schools);
        await waitFor(() => {
            expect(canvas.getByRole('link', { name: /^How PLUS works/ })).toBeVisible();
        });

        await userEvent.hover(tutors);
        await waitFor(() => {
            expect(canvas.getByRole('link', { name: 'Become a tutor' })).toBeVisible();
        });

        await userEvent.unhover(tutors);
        await waitFor(() => {
            expect(canvas.queryByRole('link', { name: 'Become a tutor' })).toBeNull();
        });
    },
};

export const LongNames = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                defaultValue="district"
                items={longNameItems}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const longLink = canvas.getByRole('link', { name: /^Curriculum alignment guide/ });
        const panel = canvasElement.querySelector('.plus-navigation-menu__panel');

        await waitFor(() => {
            const panelRect = panel.getBoundingClientRect();
            expect(panelRect.width).toBeGreaterThan(0);
            expect(panelRect.width).toBeLessThanOrEqual(320);
            expect(longLink.getBoundingClientRect().width).toBeLessThanOrEqual(panelRect.width + 1);
        });
    },
};

export const ManyLinks = {
    render: () => (
        <Frame open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                defaultValue="resources"
                items={manyLinkItems}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await waitFor(() => {
            expect(canvas.getByRole('link', { name: 'Resource 1' })).toBeVisible();
        });

        const content = canvasElement.querySelector('.plus-navigation-menu__content:not([hidden])');
        await waitFor(() => {
            expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
            expect(content.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
        });
    },
};

export const SmallScreen = {
    render: () => (
        <Frame width="320px" open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                items={makeItems()}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const frame = canvasElement.firstElementChild;
        const menuButton = await waitFor(() => canvas.getByRole('button', { name: 'Menu' }));

        await userEvent.click(menuButton);
        const schools = await waitFor(() => canvas.getByRole('button', { name: 'For schools' }));
        await userEvent.click(schools);

        await waitFor(() => {
            expect(canvas.getByRole('link', { name: 'How PLUS works' })).toBeVisible();
        });

        const frameRect = frame.getBoundingClientRect();
        for (const el of frame.querySelectorAll('a, button')) {
            expect(el.getBoundingClientRect().right).toBeLessThanOrEqual(frameRect.right + 1);
        }
        expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth + 1);
    },
};

export const SmallScreenClosed = {
    render: () => (
        <Frame width="320px">
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={makeItems()}
            />
        </Frame>
    ),
};

export const SmallScreenLongNames = {
    render: () => (
        <Frame width="320px" open>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                elemAfter={LOG_IN}
                items={longNameItems}
            />
        </Frame>
    ),
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const menuButton = await waitFor(() => canvas.getByRole('button', { name: 'Menu' }));
        await userEvent.click(menuButton);
        const groupButton = await waitFor(() => canvas.getByRole('button', {
            name: 'Information for schools and district partners',
        }));
        await userEvent.click(groupButton);
        await waitFor(() => {
            expect(canvas.getByRole('link', { name: /^Curriculum alignment guide/ })).toBeVisible();
        });
    },
};

export const Interactive = {
    args: {
        label: 'Main',
        items: makeItems(),
        onValueChange: fn(),
    },
    render: (args) => (
        <Frame open>
            <NavigationMenu {...args} elemBefore={LOGO} elemAfter={LOG_IN} />
        </Frame>
    ),
};

const CollapseFocusDemo = () => {
    const [width, setWidth] = useState('1000px');
    return (
        <div style={{ width }}>
            <Button
                data-testid="toggle-width"
                onClick={() => setWidth((prev) => (prev === '1000px' ? '300px' : '1000px'))}
            >
                Toggle width
            </Button>
            <NavigationMenu
                label="Main"
                elemBefore={LOGO}
                items={makeItems()}
            />
        </div>
    );
};

export const CollapseFocusHandover = {
    render: () => <CollapseFocusDemo />,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const schools = await waitFor(() => canvas.getByRole('button', { name: 'For schools' }));
        await userEvent.click(schools);
        await waitFor(() => {
            expect(schools).toHaveAttribute('aria-expanded', 'true');
        });
        const toggle = canvas.getByTestId('toggle-width');
        toggle.click();
        const menuButton = await waitFor(() => canvas.getByRole('button', { name: 'Menu' }));
        await expect(menuButton).toHaveFocus();
        toggle.click();
        const schoolsAgain = await waitFor(() => canvas.getByRole('button', { name: 'For schools' }));
        await waitFor(() => {
            expect(schoolsAgain).toHaveAttribute('aria-expanded', 'false');
        });
    },
};
