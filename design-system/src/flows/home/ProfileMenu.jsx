import React, { useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    ButtonItem,
    DropdownMenu,
    Icon,
    initialsOf,
} from '@/components';

import { TUTOR } from './fixtures.js';

export const PART_PATTERNS = [];

/**
 * ProfileMenu: the account menu from the Sidebar footer: who is logged in, Profile and Log out.
 */
const ProfileMenu = ({
    account = TUTOR,
    onProfile,
    onLogOut,
    isOpen: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    trigger,
    placement = 'top-start',
    className = '',
}) => {
    const [openState, setOpenState] = useState(defaultOpen);
    const isOpen = controlledOpen !== undefined ? controlledOpen : openState;

    const handleOpenChange = (nextOpen) => {
        if (controlledOpen === undefined) {
            setOpenState(nextOpen);
        }
        onOpenChange?.(nextOpen);
    };

    const roleText = account?.role === 'Lead' ? 'Lead tutor' : (account?.role ?? 'Tutor');
    const headerText = `${account?.name ?? ''} · ${roleText}`;

    const defaultTrigger = (
        <Button
            appearance="subtle"
            className="plus-sidebar-account__trigger"
            aria-label={`${account?.name ?? ''}, ${roleText}: account menu`}
        >
            <Avatar initials={initialsOf(account?.name ?? '')} size={24} />
            <span className="plus-sidebar-account__who">
                <span className="plus-sidebar-account__name">{account?.preferredName ?? account?.name}</span>
                <span className="plus-sidebar-account__role">· {account?.role}</span>
            </span>
        </Button>
    );

    return (
        <div className="plus-profile-menu-host">
            {/* Template: Popup (profile menu) */}
                        <DropdownMenu
                trigger={trigger ?? defaultTrigger}
                isOpen={isOpen}
                onOpenChange={handleOpenChange}
                placement={placement}
                spacing="compact"
                className={className}
            >
                <div
                    className="plus-profile-menu__header"
                    style={{
                        paddingInline: 'var(--pad-x-sm)',
                        paddingBlock: 'var(--stack-md)',
                        color: 'var(--ds-text-subtle)',
                        font: 'var(--body-sm)',
                        letterSpacing: 'var(--body-sm-tracking)',
                    }}
                >
                    {headerText}
                </div>
                <ButtonItem elemBefore={<Icon name="user" size={16} />} onClick={onProfile}>
                    Profile
                </ButtonItem>
                <ButtonItem elemBefore={<Icon name="arrow-right-from-bracket" size={16} />} onClick={onLogOut}>
                    Log out
                </ButtonItem>
            </DropdownMenu>
        </div>
    );
};

ProfileMenu.propTypes = {
    /** The logged-in account: name, preferredName, role. */
    account: PropTypes.shape({
        id: PropTypes.string,
        name: PropTypes.string,
        preferredName: PropTypes.string,
        role: PropTypes.string,
    }),
    /** Callback when Profile item is clicked. */
    onProfile: PropTypes.func,
    /** Callback when Log out item is clicked. */
    onLogOut: PropTypes.func,
    /** Controlled open state. */
    isOpen: PropTypes.bool,
    /** Default open state when uncontrolled. */
    defaultOpen: PropTypes.bool,
    /** Callback when open state changes. */
    onOpenChange: PropTypes.func,
    /** Custom trigger element. */
    trigger: PropTypes.element,
    /** Menu placement. */
    placement: PropTypes.string,
    className: PropTypes.string,
};

export default ProfileMenu;
