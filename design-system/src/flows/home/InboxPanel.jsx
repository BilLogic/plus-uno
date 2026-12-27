import React, { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

import {
    Avatar,
    Button,
    CountTag,
    EmptyState,
    Heading,
    HeadingContextProvider,
    IconButton,
    NotificationItem,
    Tabs,
    Tile,
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelHeader,
} from '@/components';

import { INBOX_ITEMS_TUTOR } from './fixtures.js';

export const PART_PATTERNS = ['Notifications'];

const DAY_ORDER = ['Today', 'Yesterday', 'Earlier this week'];

const groupByDay = (itemList) =>
    DAY_ORDER.map((day) => ({
        day,
        items: itemList.filter((item) => item.day === day),
    })).filter((group) => group.items.length > 0);

const actorFor = (item) => {
    if (item.kind === 'person') {
        return <Avatar initials={item.initials} name={item.name} size={32} />;
    }
    return <Tile icon={item.icon} size={32} color={item.color} />;
};

/**
 * Inbox panel: the Inbox Panel beside the Sidebar with updates grouped by day.
 */
const InboxPanel = ({
    items = INBOX_ITEMS_TUTOR,
    onMarkAllRead,
    onMarkRead,
    onClose,
    onSettings,
    onOpenItem,
    defaultTab = 'all',
    className = '',
    testId = 'home-inbox',
}) => {
    const [activeTab, setActiveTab] = useState(defaultTab);
    const panelRef = useRef(null);
    const focusTargetIdRef = useRef(null);

    const unreadItems = items.filter((item) => item.unread);
    const unreadCount = unreadItems.length;

    const handleMarkRead = (item) => {
        if (!onMarkRead) return;
        if (activeTab === 'unread') {
            const index = unreadItems.findIndex((it) => it.id === item.id);
            const remaining = unreadItems.filter((it) => it.id !== item.id);
            if (remaining.length === 0) {
                focusTargetIdRef.current = 'empty';
            } else if (index < remaining.length) {
                focusTargetIdRef.current = remaining[index].id;
            } else {
                focusTargetIdRef.current = remaining[remaining.length - 1].id;
            }
        } else {
            focusTargetIdRef.current = item.id;
        }
        onMarkRead(item.id);
    };

    useEffect(() => {
        if (!focusTargetIdRef.current) return;
        const targetId = focusTargetIdRef.current;
        focusTargetIdRef.current = null;
        if (targetId === 'empty') {
            const emptyEl = panelRef.current?.querySelector('.plus-empty-state');
            emptyEl?.focus();
        } else {
            const itemLink = panelRef.current?.querySelector(`[data-notification-id="${targetId}"] a`);
            itemLink?.focus();
        }
    });

    const actions = (
        <>
            <Button appearance="subtle" spacing="compact" onClick={onMarkAllRead}>
                Mark all as read
            </Button>
            <IconButton
                appearance="subtle"
                spacing="compact"
                icon="gear"
                label="Notification settings"
                tooltip="Notification settings"
                onClick={onSettings}
            />
            <PanelCloseAction onClick={onClose} />
        </>
    );

    const renderList = (itemList) => {
        const groups = groupByDay(itemList);
        if (groups.length === 0) {
            return (
                <EmptyState
                    tabIndex={-1}
                    spacing="compact"
                    header="You are all caught up."
                    description="Switch to All to see earlier updates."
                />
            );
        }

        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-lg)' }}>
                {groups.map((group) => (
                    <section key={group.day} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                        <div style={{ paddingInline: 'var(--pad-x-xs)' }}>
                            <Heading as="h3" size="xxs">{group.day}</Heading>
                        </div>
                        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                            {group.items.map((item) => (
                                <li key={item.id} data-notification-id={item.id}>
                                    <NotificationItem
                                        actor={actorFor(item)}
                                        title={item.title}
                                        meta={item.meta}
                                        unread={item.unread}
                                        href={`#${item.area}`}
                                        onMarkRead={onMarkRead ? () => handleMarkRead(item) : undefined}
                                        onClick={(event) => {
                                            event.preventDefault();
                                            onOpenItem?.(item);
                                        }}
                                    />
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        );
    };

    return (
        <div ref={panelRef} data-testid={testId} style={{ display: 'flex', height: '100%', width: '100%' }}>
            <PanelContainer width="var(--inbox-width)" className={className} style={{ height: '100%' }}>
                <HeadingContextProvider value={2}>
                    <PanelHeader title="Inbox" actions={actions} />
                </HeadingContextProvider>
                <div style={{ paddingInline: 'var(--pad-x-md)', paddingTop: 'var(--pad-y-sm)' }}>
                    <Tabs
                        appearance="pill"
                        aria-label="Inbox"
                        value={activeTab}
                        onValueChange={setActiveTab}
                        style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, width: '100%' }}
                    >
                        <Tabs.Tab value="unread">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                <span>Unread</span>
                                {unreadCount > 0 ? <CountTag value={unreadCount} /> : null}
                            </span>
                        </Tabs.Tab>
                        <Tabs.Tab value="all">All</Tabs.Tab>

                        <Tabs.Panel value="unread" style={{ flex: '1 1 auto', minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column' }}>
                            <PanelBody style={{ paddingInline: 'var(--pad-x-xs)', paddingBlock: 'var(--pad-y-md)' }}>
                                {renderList(unreadItems)}
                            </PanelBody>
                        </Tabs.Panel>

                        <Tabs.Panel value="all" style={{ flex: '1 1 auto', minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column' }}>
                            <PanelBody style={{ paddingInline: 'var(--pad-x-xs)', paddingBlock: 'var(--pad-y-md)' }}>
                                {renderList(items)}
                            </PanelBody>
                        </Tabs.Panel>
                    </Tabs>
                </div>
            </PanelContainer>
        </div>
    );
};

InboxPanel.propTypes = {
    /** The list of notification items to display. */
    items: PropTypes.arrayOf(
        PropTypes.shape({
            id: PropTypes.string.isRequired,
            day: PropTypes.oneOf(['Today', 'Yesterday', 'Earlier this week']).isRequired,
            kind: PropTypes.oneOf(['person', 'system']).isRequired,
            name: PropTypes.string,
            initials: PropTypes.string,
            icon: PropTypes.string,
            color: PropTypes.string,
            title: PropTypes.string.isRequired,
            meta: PropTypes.string.isRequired,
            unread: PropTypes.bool,
            area: PropTypes.string.isRequired,
        })
    ),
    /** Callback when Mark all as read is clicked. */
    onMarkAllRead: PropTypes.func,
    /** Callback when an item is marked read. */
    onMarkRead: PropTypes.func,
    /** Callback when close button is clicked. */
    onClose: PropTypes.func,
    /** Callback for notification settings. */
    onSettings: PropTypes.func,
    /** Called with the row's item when a row is pressed: the page goes to `item.area`. */
    onOpenItem: PropTypes.func,
    /** Default tab when uncontrolled. */
    defaultTab: PropTypes.oneOf(['unread', 'all']),
    /** Extra class on the panel. */
    className: PropTypes.string,
    /** The `data-testid` of the panel. */
    testId: PropTypes.string,
};

export default InboxPanel;
