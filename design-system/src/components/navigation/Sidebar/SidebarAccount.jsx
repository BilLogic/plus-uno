import React, { useState } from 'react';
import PropTypes from 'prop-types';
import Avatar, { initialsOf } from '../../images-and-icons/Avatar';
import DropdownMenu, { ButtonItem, LinkItem, Section } from '../../forms-and-inputs/DropdownMenu';
import Icon from '../../images-and-icons/Icon';
import IconButton from '../../forms-and-inputs/IconButton';
import CountTag from '../../labels/CountTag';
import { warnRenamed } from '@/lib/legacyProps';

/** The roles an account can hold. */
export const ACCOUNT_ROLES = ['Tutor', 'Lead', 'Admin'];

/** The role in full, for the accessible name and the menu header. */
const ROLE_IN_FULL = { Tutor: 'Tutor', Lead: 'Lead tutor', Admin: 'Supervisor' };

/**
 * The Sidebar's account row, at its foot under a divider: a 24 avatar with the
 * first and last initials and the person's name (14), then the Inbox bell on
 * the trailing column. The row shows no role.
 *
 * - The button hugs avatar and name, padded 4 left (plus the avatar slot's 4)
 *   and 8 right, so its hover fill ends 8 after the name. It has no tooltip.
 *   Its name starts with the initials and the name on the row, then the role
 *   and "account menu"; a preferred name keeps the full name between them.
 *   The menu header repeats the full name and the role.
 * - The name truncates with an ellipsis.
 * - The row opens a menu headed by the name and the role in full, in small
 *   subtle text in sentence case, then Profile, Help Center (a new tab) and
 *   Log out. States: rest, hover, focus, and menu open (the selected fill).
 * - The bell opens the Inbox beside the Sidebar. Its unread count rides its
 *   top right, beside the bell glyph and clear of it, on a solid ground. The
 *   bell takes the selected fill while the Inbox is open (`inboxOpen`).
 */
const SidebarAccount = ({
    name,
    preferredName,
    role,
    onProfile,
    onSignOut,
    helpHref,
    inboxCount = 0,
    inboxOpen: inboxOpenProp,
    isInboxOpen,
    onInbox,
    defaultMenuOpen = false,
    className = '',
}) => {
    if (isInboxOpen !== undefined) warnRenamed('Sidebar', 'isInboxOpen', 'inboxOpen');
    const inboxOpen = inboxOpenProp ?? isInboxOpen ?? false;
    const [open, setOpen] = useState(defaultMenuOpen);
    const shown = preferredName || name;
    const initials = initialsOf(name);
    const roleFull = ROLE_IN_FULL[role] ?? role;
    const full = `${name} · ${roleFull}`;
    // The initials are visible on the avatar. They lead the name, and a
    // zero-width space keeps them a separate word from the name beside them.
    const accountName = initials
        ? `${initials} ${shown}, ${shown !== name ? `${name}, ` : ''}${roleFull}: account menu`
        : `${shown}, ${roleFull}: account menu`;

    const trigger = (
        <button
            type="button"
            className="plus-sidebar-account__trigger"
            aria-label={accountName}
        >
            <Avatar initials={initials ? `${initials}\u200B` : initials} size={24} data-redline="sidebar.account-avatar" />
            <span className="plus-sidebar-account__name" data-redline="sidebar.account-name">{shown}</span>
        </button>
    );

    const unread = inboxCount > 0
        ? `${inboxCount} unread ${inboxCount === 1 ? 'notification' : 'notifications'}`
        : 'no unread notifications';
    const bell = (
        <span className="plus-sidebar-account__bell-glyphs" aria-hidden="true">
            <Icon name="bell" />
            {inboxCount > 0 ? <CountTag value={inboxCount} className="plus-sidebar-account__bell-count" /> : null}
        </span>
    );

    return (
        <div className={['plus-sidebar-account', className].filter(Boolean).join(' ')}>
            <span className="plus-sidebar-account__hit">
                <DropdownMenu
                    trigger={trigger}
                    open={open}
                    onOpenChange={setOpen}
                    placement="top-start"
                    spacing="compact"
                >
                    <Section title={full} className="plus-sidebar-account__menu">
                        <ButtonItem elemBefore={<Icon name="user" />} onClick={onProfile}>
                            Profile
                        </ButtonItem>
                        {helpHref ? (
                            <LinkItem
                                href={helpHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                elemBefore={<Icon name="circle-question" />}
                                elemAfter={<Icon name="arrow-up-right-from-square" />}
                            >
                                Help Center
                            </LinkItem>
                        ) : null}
                        <ButtonItem elemBefore={<Icon name="arrow-right-from-bracket" />} onClick={onSignOut}>
                            Log out
                        </ButtonItem>
                    </Section>
                </DropdownMenu>
            </span>
            {onInbox ? (
                <IconButton
                    className="plus-sidebar-account__bell"
                    appearance="subtle"
                    icon={bell}
                    label={`Inbox, ${unread}`}
                    tooltip="Inbox"
                    isSelected={inboxOpen}
                    data-redline="sidebar.bell"
                    onClick={onInbox}
                />
            ) : null}
        </div>
    );
};

SidebarAccount.propTypes = {
    /** Full name: the initials, the accessible name and the menu header */
    name: PropTypes.string.isRequired,
    /** The name the row shows; the full name when unset */
    preferredName: PropTypes.string,
    /** Tutor, Lead or Admin; the menu calls a Lead a Lead tutor and an Admin a Supervisor */
    role: PropTypes.oneOf(ACCOUNT_ROLES).isRequired,
    /** The menu's Profile */
    onProfile: PropTypes.func,
    /** The menu's Log out */
    onSignOut: PropTypes.func,
    /** Help Center's address: a row in the account menu, opened in a new tab */
    helpHref: PropTypes.string,
    /** Unread notifications, drawn on the bell; zero draws no count */
    inboxCount: PropTypes.number,
    /** The Inbox is open: the bell takes the selected fill */
    inboxOpen: PropTypes.bool,
    /** Deprecated alias for `inboxOpen`. */
    isInboxOpen: PropTypes.bool,
    /** The bell's press; the bell is drawn only when this is set */
    onInbox: PropTypes.func,
    /** Start with the menu open (stories) */
    defaultMenuOpen: PropTypes.bool,
    className: PropTypes.string,
};

export default SidebarAccount;
