import React from 'react';
import PropTypes from 'prop-types';

import { SidebarAccount } from '@/components';

import { TUTOR } from './fixtures.js';

export const PART_PATTERNS = [];

/**
 * ProfileMenu: the account menu from the Sidebar footer: who is logged in, Profile and Log out.
 */
const ProfileMenu = ({
    account = TUTOR,
    onProfile,
    onLogOut,
    defaultOpen = false,
    className = '',
}) => {
    return (
        <SidebarAccount
            name={account.name}
            preferredName={account.preferredName}
            role={account.role}
            onProfile={onProfile}
            onSignOut={onLogOut}
            defaultMenuOpen={defaultOpen}
            className={className}
        />
    );
};

ProfileMenu.propTypes = {
    /** The logged-in account: name, preferredName, role. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        preferredName: PropTypes.string,
        role: PropTypes.string,
    }).isRequired,
    /** Callback when Profile item is clicked. */
    onProfile: PropTypes.func,
    /** Callback when Log out item is clicked. */
    onLogOut: PropTypes.func,
    /** Default open state when uncontrolled. */
    defaultOpen: PropTypes.bool,
    /** Extra class on the menu’s trigger. */
    className: PropTypes.string,
};

export default ProfileMenu;
