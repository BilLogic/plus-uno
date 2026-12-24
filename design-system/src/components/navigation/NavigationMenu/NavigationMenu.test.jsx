import React from 'react';
import {
    afterAll,
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/react/agent';
import { MotionPreferenceContext } from '@/lib/motionPreference';
import NavigationMenu from './NavigationMenu';

const makeItems = ({
    currentLink,
    disableTutors = false,
    onLinkClick,
} = {}) => [
    {
        value: 'schools',
        label: 'For schools',
        links: [
            {
                label: 'How PLUS works',
                description: 'Math tutoring in the school day',
                href: '/how',
                current: currentLink === '/how',
                onClick: onLinkClick,
            },
            {
                label: 'Results',
                description: 'What students gained last year',
                href: '/results',
                current: currentLink === '/results',
                onClick: onLinkClick,
            },
            {
                label: 'Start a partnership',
                description: 'Bring PLUS to your school',
                href: '/partner',
                current: currentLink === '/partner',
                onClick: onLinkClick,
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
                href: '/tutor',
                current: currentLink === '/tutor',
                onClick: onLinkClick,
            },
            {
                label: 'Training',
                href: '/training',
                current: currentLink === '/training',
                onClick: onLinkClick,
            },
        ],
    },
    {
        label: 'About',
        href: '/about',
        current: currentLink === '/about',
        onClick: onLinkClick,
    },
];

let originalCheckVisibility;

beforeAll(() => {
    originalCheckVisibility = Element.prototype.checkVisibility;
    Element.prototype.checkVisibility = () => true;
});

afterAll(() => {
    if (originalCheckVisibility) {
        Element.prototype.checkVisibility = originalCheckVisibility;
    } else {
        delete Element.prototype.checkVisibility;
    }
});

afterEach(() => {
    cleanup();
});

describe('NavigationMenu', () => {
    it('renders a navigation landmark with its label and no menu or menuitem roles', () => {
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const nav = screen.getByRole('navigation', { name: 'Main' });
        expect(nav).toBeInTheDocument();
        expect(within(nav).queryByRole('menu')).toBeNull();
        expect(within(nav).queryByRole('menuitem')).toBeNull();
    });

    it('renders closed groups with aria-expanded false and omits their links from the page', () => {
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const schools = screen.getByRole('button', { name: 'For schools' });
        const tutors = screen.getByRole('button', { name: 'For tutors' });

        expect(schools).toHaveAttribute('aria-expanded', 'false');
        expect(tutors).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
        expect(screen.queryByRole('link', { name: 'Become a tutor' })).toBeNull();
    });

    it('opens a panel inside the nav on click with real links and closes on a second click', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const nav = screen.getByRole('navigation', { name: 'Main' });
        const schools = screen.getByRole('button', { name: 'For schools' });

        await user.click(schools);
        await waitFor(() => {
            expect(schools).toHaveAttribute('aria-expanded', 'true');
        });

        // jsdom has no popover support, so ui-sdk puts the panel on the body; the Keyboard story checks it stays in the nav.
        const howLink = await screen.findByRole('link', { name: /How PLUS works/ });
        expect(howLink).toHaveAttribute('href', '/how');
        expect(screen.getByRole('link', { name: /Results/ })).toHaveAttribute('href', '/results');
        expect(nav).toBeInTheDocument();

        await user.click(schools);
        await waitFor(() => {
            expect(schools).toHaveAttribute('aria-expanded', 'false');
            expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
        });
    });

    it('closes the first group when opening another group', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const schools = screen.getByRole('button', { name: 'For schools' });
        const tutors = screen.getByRole('button', { name: 'For tutors' });

        await user.click(schools);
        await waitFor(() => {
            expect(screen.getByRole('link', { name: /How PLUS works/ })).toBeInTheDocument();
        });

        await user.click(tutors);
        await waitFor(() => {
            expect(schools).toHaveAttribute('aria-expanded', 'false');
            expect(tutors).toHaveAttribute('aria-expanded', 'true');
            expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
            expect(screen.getByRole('link', { name: 'Become a tutor' })).toBeInTheDocument();
        });
    });

    it('opens and focuses the first link on ArrowDown, and moves along the row on ArrowRight', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const schools = screen.getByRole('button', { name: 'For schools' });
        const tutors = screen.getByRole('button', { name: 'For tutors' });

        schools.focus();
        await user.keyboard('{ArrowRight}');
        expect(tutors).toHaveFocus();

        schools.focus();
        await user.keyboard('{ArrowDown}');
        await waitFor(() => {
            const firstLink = screen.getByRole('link', { name: /How PLUS works/ });
            expect(firstLink).toHaveFocus();
        });
    });

    it('walks through the open panel on Tab, then on to the next item', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const schools = screen.getByRole('button', { name: 'For schools' });
        await user.click(schools);
        await screen.findByRole('link', { name: /How PLUS works/ });

        for (const name of [/How PLUS works/, /Results/, /Start a partnership/]) {
            await user.tab();
            expect(screen.getByRole('link', { name })).toHaveFocus();
        }
        await user.tab();
        expect(screen.getByRole('button', { name: 'For tutors' })).toHaveFocus();
        await user.tab({ shift: true });
        expect(screen.getByRole('link', { name: /Start a partnership/ })).toHaveFocus();
    });

    it('marks the panel for reduced motion', () => {
        render(
            <MotionPreferenceContext.Provider value>
                <NavigationMenu label="Main" defaultValue="schools" items={makeItems()} />
            </MotionPreferenceContext.Provider>,
        );
        expect(document.querySelector('.plus-navigation-menu__panel')).toHaveAttribute('data-reduced', 'true');
    });

    it('closes the panel and returns focus to the group button on Escape', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const schools = screen.getByRole('button', { name: 'For schools' });
        await user.click(schools);

        const firstLink = await waitFor(() => screen.getByRole('link', { name: /How PLUS works/ }));
        firstLink.focus();

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
        });
        expect(schools).toHaveFocus();
    });

    it('marks the current link with aria-current="page" in the row and in a panel', () => {
        const { unmount } = render(
            <NavigationMenu label="Main" items={makeItems({ currentLink: '/about' })} />,
        );
        expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('aria-current', 'page');

        unmount();
        render(
            <NavigationMenu
                label="Main"
                defaultValue="schools"
                items={makeItems({ currentLink: '/results' })}
            />,
        );
        expect(screen.getByRole('link', { name: /Results/ })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('link', { name: 'About' })).not.toHaveAttribute('aria-current', 'page');
    });

    it('keeps a disabled group disabled and does not open it', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems({ disableTutors: true })} />);

        const tutors = screen.getByRole('button', { name: 'For tutors' });
        expect(tutors).toBeDisabled();

        await user.click(tutors);
        expect(tutors).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('link', { name: 'Become a tutor' })).toBeNull();
    });

    it('calls onValueChange with the value and trigger-press reason', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<NavigationMenu label="Main" items={makeItems()} onValueChange={onValueChange} />);

        await user.click(screen.getByRole('button', { name: 'For schools' }));
        expect(onValueChange).toHaveBeenCalledWith(
            'schools',
            expect.objectContaining({ reason: 'trigger-press' }),
        );
    });

    it('respects a controlled value when the parent does not change it', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(
            <NavigationMenu
                label="Main"
                value={null}
                items={makeItems()}
                onValueChange={onValueChange}
            />,
        );

        const schools = screen.getByRole('button', { name: 'For schools' });
        await user.click(schools);

        expect(onValueChange).toHaveBeenCalledWith('schools', expect.any(Object));
        expect(schools).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
    });

    it('keeps the panel closed when details.cancel() is called', async () => {
        const user = userEvent.setup();
        render(
            <NavigationMenu
                label="Main"
                items={makeItems()}
                onValueChange={(_next, details) => {
                    details.cancel();
                }}
            />,
        );

        const schools = screen.getByRole('button', { name: 'For schools' });
        await user.click(schools);

        expect(schools).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
    });

    it('opens the panel given by defaultValue on initial render', () => {
        render(<NavigationMenu label="Main" defaultValue="tutors" items={makeItems()} />);

        expect(screen.getByRole('button', { name: 'For tutors' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('link', { name: 'Become a tutor' })).toBeInTheDocument();
    });

    it('runs a link onClick handler and closes the panel', async () => {
        const user = userEvent.setup();
        const onLinkClick = vi.fn((event) => event.preventDefault());
        render(<NavigationMenu label="Main" items={makeItems({ onLinkClick })} />);

        await user.click(screen.getByRole('button', { name: 'For schools' }));
        const link = await waitFor(() => screen.getByRole('link', { name: /How PLUS works/ }));
        await user.click(link);

        expect(onLinkClick).toHaveBeenCalledTimes(1);
        await waitFor(() => {
            expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
        });
    });
});

describe('NavigationMenu collapsed', () => {
    let scrollWidthDesc;
    let clientWidthDesc;

    beforeEach(() => {
        scrollWidthDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
        clientWidthDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');

        Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
            configurable: true,
            get() {
                return this.classList?.contains('plus-navigation-menu__list') ? 900 : 0;
            },
        });
        Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
            configurable: true,
            get() {
                return 300;
            },
        });
    });

    afterEach(() => {
        if (scrollWidthDesc) {
            Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scrollWidthDesc);
        } else {
            delete HTMLElement.prototype.scrollWidth;
        }
        if (clientWidthDesc) {
            Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidthDesc);
        } else {
            delete HTMLElement.prototype.clientWidth;
        }
    });

    it('renders a Menu button with aria-expanded false and no links when collapsed', () => {
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const menuButton = screen.getByRole('button', { name: 'Menu' });
        expect(menuButton).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('link')).toBeNull();
    });

    it('lists groups as buttons and About as a link when Menu is pressed, allowing multiple groups open', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        await user.click(screen.getByRole('button', { name: 'Menu' }));

        const schools = screen.getByRole('button', { name: 'For schools' });
        const tutors = screen.getByRole('button', { name: 'For tutors' });
        const about = screen.getByRole('link', { name: 'About' });

        expect(about).toHaveAttribute('href', '/about');
        expect(screen.queryByRole('link', { name: 'How PLUS works' })).toBeNull();

        await user.click(schools);
        await user.click(tutors);

        expect(screen.getByRole('link', { name: 'How PLUS works' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Become a tutor' })).toBeInTheDocument();
    });

    it('starts the group containing the current page open', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems({ currentLink: '/results' })} />);

        await user.click(screen.getByRole('button', { name: 'Menu' }));

        expect(screen.getByRole('button', { name: 'For schools' })).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('link', { name: 'Results' })).toHaveAttribute('aria-current', 'page');
        expect(screen.getByRole('button', { name: 'For tutors' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('closes and focuses Menu on Escape', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems()} />);

        const menuButton = screen.getByRole('button', { name: 'Menu' });
        await user.click(menuButton);

        const about = screen.getByRole('link', { name: 'About' });
        about.focus();

        await user.keyboard('{Escape}');
        await waitFor(() => {
            expect(menuButton).toHaveAttribute('aria-expanded', 'false');
            expect(screen.queryByRole('link', { name: 'About' })).toBeNull();
        });
        expect(menuButton).toHaveFocus();
    });

    it('closes on plain link press and stays open when metaKey is held', async () => {
        const user = userEvent.setup();
        const onLinkClick = vi.fn((event) => event.preventDefault());
        render(<NavigationMenu label="Main" items={makeItems({ onLinkClick })} />);

        const menuButton = screen.getByRole('button', { name: 'Menu' });
        await user.click(menuButton);

        const about = screen.getByRole('link', { name: 'About' });
        await user.keyboard('{Meta>}');
        await user.click(about);
        await user.keyboard('{/Meta}');

        expect(onLinkClick).toHaveBeenCalledTimes(1);
        expect(menuButton).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByRole('link', { name: 'About' })).toBeInTheDocument();

        await user.click(about);
        await waitFor(() => {
            expect(menuButton).toHaveAttribute('aria-expanded', 'false');
        });
        expect(menuButton).toHaveFocus();
    });

    it('keeps a disabled group closed', async () => {
        const user = userEvent.setup();
        render(<NavigationMenu label="Main" items={makeItems({ disableTutors: true })} />);

        await user.click(screen.getByRole('button', { name: 'Menu' }));

        const tutors = screen.getByRole('button', { name: 'For tutors' });
        expect(tutors).toBeDisabled();

        await user.click(tutors);
        expect(tutors).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('link', { name: 'Become a tutor' })).toBeNull();
    });
});

describe('NavigationMenu agent integration', () => {
    it('exposes navigation-menu and link entries and lets an agent open a panel', async () => {
        const agent = createAgent();
        render(
            <NavigationMenu
                label="Main"
                items={makeItems({ currentLink: '/results' })}
            />,
        );

        const initial = agent.snapshot();
        expect(Array.isArray(initial)).toBe(true);

        const entry = initial.find((item) => item.component === 'navigation-menu');
        expect(entry).toBeDefined();
        expect(entry.label).toBe('Main');
        expect(entry.value).toBeNull();

        // Not inside React's `act`, which holds every render until it ends: ui-sdk would see the value
        // stay put while the agent waits on it, as no browser ever shows.
        await agent.act({
            steps: [{ ref: entry.ref, action: 'setValue', args: ['schools'] }],
        });

        await waitFor(() => {
            expect(screen.getByRole('link', { name: /Results/ })).toBeInTheDocument();
        });

        const after = agent.snapshot();
        const resultsEntry = after.find(
            (item) => item.component === 'link' && item.label?.startsWith('Results'),
        );
        expect(resultsEntry).toBeDefined();
        expect(resultsEntry.current).toBe(true);
    });
});

describe('NavigationMenu collapse and expand transitions', () => {
    let scrollWidthDesc;
    let clientWidthDesc;
    let containerWidth = 1000;
    const resizeCallbacks = new Set();
    const triggerResize = async () => {
        await act(async () => {
            for (const cb of resizeCallbacks) cb([]);
            await new Promise((resolve) => requestAnimationFrame(resolve));
        });
    };

    beforeEach(() => {
        containerWidth = 1000;
        resizeCallbacks.clear();
        scrollWidthDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth');
        clientWidthDesc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth');

        Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
            configurable: true,
            get() {
                return this.classList?.contains('plus-navigation-menu__list') ? 800 : 0;
            },
        });
        Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
            configurable: true,
            get() {
                return containerWidth;
            },
        });

        const origResizeObserver = globalThis.ResizeObserver;
        globalThis.ResizeObserver = class MockResizeObserver {
            constructor(callback) {
                this.callback = callback;
                resizeCallbacks.add(callback);
            }
            observe() {}
            unobserve() {}
            disconnect() {
                resizeCallbacks.delete(this.callback);
            }
        };
        return () => {
            if (scrollWidthDesc) {
                Object.defineProperty(HTMLElement.prototype, 'scrollWidth', scrollWidthDesc);
            } else {
                delete HTMLElement.prototype.scrollWidth;
            }
            if (clientWidthDesc) {
                Object.defineProperty(HTMLElement.prototype, 'clientWidth', clientWidthDesc);
            } else {
                delete HTMLElement.prototype.clientWidth;
            }
            globalThis.ResizeObserver = origResizeObserver;
        };
    });

    it('hands focus over to Menu button when collapsed, clears current group, and does not reopen panel when uncollapsed', async () => {
        const user = userEvent.setup();
        const onValueChange = vi.fn();
        render(<NavigationMenu label="Main" items={makeItems()} onValueChange={onValueChange} />);

        const schoolsButton = screen.getByRole('button', { name: 'For schools' });
        await user.click(schoolsButton);
        expect(screen.getByRole('link', { name: /How PLUS works/ })).toBeInTheDocument();
        expect(schoolsButton).toHaveFocus();

        // Shrink so menu collapses
        containerWidth = 300;
        await triggerResize();

        // Menu button took focus
        const menuButton = screen.getByRole('button', { name: 'Menu' });
        expect(menuButton).toHaveFocus();
        expect(onValueChange).toHaveBeenCalledWith(null, expect.anything());

        // Expand again
        containerWidth = 1000;
        await triggerResize();

        // Panel should NOT reopen by itself
        expect(screen.queryByRole('link', { name: /How PLUS works/ })).toBeNull();
        expect(screen.getByRole('button', { name: 'For schools' })).toHaveAttribute('aria-expanded', 'false');
    });

    it('hands focus over to the navigation menu when uncollapsing', async () => {
        containerWidth = 300;
        render(<NavigationMenu label="Main" items={makeItems()} />);
        const menuButton = screen.getByRole('button', { name: 'Menu' });
        menuButton.focus();
        expect(menuButton).toHaveFocus();

        // Expand
        containerWidth = 1000;
        await triggerResize();

        expect(screen.getByRole('button', { name: 'For schools' })).toHaveFocus();
    });

    it('keeps focus on a trailing button when collapsing', async () => {
        containerWidth = 1000;
        render(
            <NavigationMenu
                label="Main"
                items={makeItems()}
                elemAfter={<button type="button">Log in</button>}
            />,
        );
        const login = screen.getByRole('button', { name: 'Log in' });
        login.focus();
        expect(login).toHaveFocus();

        // Collapse
        containerWidth = 300;
        await triggerResize();

        expect(screen.getByRole('button', { name: 'Log in' })).toHaveFocus();
    });

    it('keeps focus on a trailing button when uncollapsing', async () => {
        containerWidth = 300;
        render(
            <NavigationMenu
                label="Main"
                items={makeItems()}
                elemAfter={<button type="button">Log in</button>}
            />,
        );
        const login = screen.getByRole('button', { name: 'Log in' });
        login.focus();
        expect(login).toHaveFocus();

        // Expand
        containerWidth = 1000;
        await triggerResize();

        expect(screen.getByRole('button', { name: 'Log in' })).toHaveFocus();
    });
});
