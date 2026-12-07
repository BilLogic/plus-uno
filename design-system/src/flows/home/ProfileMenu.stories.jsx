import React from 'react';
import { expect, fn } from 'storybook/test';

import PartPage from '@/storybook-docs/flow-parts/PartPage.jsx';
import ProfileMenu from './ProfileMenu.jsx';
import * as stories from './ProfileMenu.stories.jsx';
import {
    LEAD_ACCOUNT,
    SUPERVISOR_ACCOUNT,
    TUTOR,
} from './fixtures.js';

export const ANATOMY = [
    { label: 'Menu', selector: '.plus-dropdown-menu', component: 'DropdownMenu', description: 'Opens from the account row in the Sidebar inside a profile menu Popup', side: 'top', at: 'start', holds: true },
    { label: 'Header', selector: '.plus-profile-menu__header', component: 'Page-specific', description: 'Name and role in small subtle text', side: 'start', at: 'middle' },
    { label: 'Icon', selector: '.plus-dropdown-menu .plus-icon', component: 'Icon', description: 'Leads each item', side: 'start', at: 'middle' },
    { label: 'Profile', selector: '.plus-dropdown-menu button:has-text("Profile"), .plus-dropdown-menu [role="menuitem"]:first-of-type', component: 'DropdownMenu', description: 'Profile menu item in Popup that opens the profile', side: 'end', at: 'middle' },
    { label: 'Log out', selector: '.plus-dropdown-menu button:has-text("Log out"), .plus-dropdown-menu [role="menuitem"]:last-of-type', component: 'DropdownMenu', description: 'Profile menu item in Popup that ends the session', side: 'end', at: 'bottom' },
];

export const RULES = [
    'The header names the person and their role.',
    'The menu holds Profile and Log out for every role.',
];

const renderPage = () => (
    <PartPage
        part="ProfileMenu"
        flow="Home"
        component={ProfileMenu}
        stories={stories}
        defaultProps={{
            account: TUTOR,
            onProfile: fn(),
            onLogOut: fn(),
            defaultOpen: true,
        }}
        partWidth={240}
        anatomy={ANATOMY}
        anatomyWidth={260}
        rules={RULES}
    />
);

export default {
    title: 'Flows/Home/Parts/Profile menu',
    component: ProfileMenu,
    excludeStories: ['ANATOMY', 'RULES'],
    parameters: {
        layout: 'fullscreen',
        fullPage: true,
    },
    args: {
        account: TUTOR,
        onProfile: fn(),
        onLogOut: fn(),
        defaultOpen: true,
    },
};

export const ProfileMenuPart = {
    name: 'Part',
    render: renderPage,
};

export const LeadTutor = {
    name: 'Lead tutor',
    args: {
        account: LEAD_ACCOUNT,
        defaultOpen: true,
    },
};

export const Supervisor = {
    name: 'Supervisor',
    args: {
        account: SUPERVISOR_ACCOUNT,
        defaultOpen: true,
    },
};

export const Tutor = {
    name: 'Tutor',
    args: {
        account: TUTOR,
        defaultOpen: true,
    },
};
