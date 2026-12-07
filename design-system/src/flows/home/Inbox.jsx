import React, { useState } from 'react';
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
} from '@/components';
import {
    PanelBody,
    PanelCloseAction,
    PanelContainer,
    PanelHeader,
} from '@/templates';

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
        return <Avatar initials={item.initials} name={item.name} color={item.color} size={32} />;
    }
    return <Tile icon={item.icon} size={32} color={item.color} />;
};

/**
 * Inbox: the Inbox Panel beside the Sidebar with updates grouped by day.
 */
const Inbox = ({
    items = INBOX_ITEMS_TUTOR,
    onMarkRead,
    onMarkAllRead,
    onClose,
    onSettings,
    tab: controlledTab,
    defaultTab = 'unread',
    onTabChange,
    title = 'Inbox',
    className = '',
    testId = 'home-inbox',
}) => {
    const [tabState, setTabState] = useState(defaultTab);
    const activeTab = controlledTab !== undefined ? controlledTab : tabState;

    const unreadItems = items.filter((item) => item.unread);
    const unreadCount = unreadItems.length;

    const handleTabSelect = (nextKey) => {
        if (controlledTab === undefined) {
            setTabState(nextKey);
        }
        onTabChange?.(nextKey);
    };

    const actions = (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--panel-inline-sm)' }}>
            {unreadCount > 0 ? (
                <Button appearance="subtle" spacing="compact" onClick={onMarkAllRead}>
                    Mark all as read
                </Button>
            ) : null}
            <IconButton
                appearance="subtle"
                spacing="compact"
                icon="gear"
                label="Notification settings"
                tooltip="Notification settings"
                onClick={onSettings}
            />
            <PanelCloseAction onClick={onClose} />
        </div>
    );

    const renderList = (itemList) => {
        const groups = groupByDay(itemList);
        if (groups.length === 0) {
            return (
                <EmptyState
                    spacing="compact"
                    icon="circle-check"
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
                                <li key={item.id}>
                                    <NotificationItem
                                        actor={actorFor(item)}
                                        title={item.title}
                                        meta={item.meta}
                                        unread={item.unread}
                                        href={item.href ?? null}
                                        onMarkRead={onMarkRead ? () => onMarkRead(item.id) : undefined}
                                        onClick={item.onClick}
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
        <div data-testid={testId} style={{ display: 'flex', height: '100%', width: '100%' }}>
            <PanelContainer className={className} style={{ width: 'var(--inbox-width)', height: '100%' }}>
                <HeadingContextProvider value={2}>
                    <PanelHeader title={title} actions={actions} />
                </HeadingContextProvider>
                <div style={{ paddingInline: 'var(--pad-x-md)', paddingTop: 'var(--pad-y-sm)' }}>
                    <Tabs
                        appearance="pill"
                        activeKey={activeTab}
                        onSelect={handleTabSelect}
                        style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, width: '100%' }}
                    >
                        <Tabs.Tab eventKey="unread">
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-sm)' }}>
                                <span>Unread</span>
                                {unreadCount > 0 ? <CountTag value={unreadCount} /> : null}
                            </span>
                        </Tabs.Tab>
                        <Tabs.Tab eventKey="all">All</Tabs.Tab>

                        <Tabs.Panel eventKey="unread" style={{ flex: '1 1 auto', minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column' }}>
                            <PanelBody style={{ paddingInline: 'var(--pad-x-xs)', paddingBlock: 'var(--pad-y-md)' }}>
                                {renderList(unreadItems)}
                            </PanelBody>
                        </Tabs.Panel>

                        <Tabs.Panel eventKey="all" style={{ flex: '1 1 auto', minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column' }}>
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

Inbox.propTypes = {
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
            href: PropTypes.string,
            onClick: PropTypes.func,
        })
    ),
    /** Callback when a single item is marked read. */
    onMarkRead: PropTypes.func,
    /** Callback when Mark all as read is clicked. */
    onMarkAllRead: PropTypes.func,
    /** Callback when close button is clicked. */
    onClose: PropTypes.func,
    /** Callback for notification settings. */
    onSettings: PropTypes.func,
    /** Controlled active tab ('unread' | 'all'). */
    tab: PropTypes.oneOf(['unread', 'all']),
    /** Default tab when uncontrolled. */
    defaultTab: PropTypes.oneOf(['unread', 'all']),
    /** Callback when active tab changes. */
    onTabChange: PropTypes.func,
    /** Panel title text. */
    title: PropTypes.string,
    className: PropTypes.string,
    testId: PropTypes.string,
};

export default Inbox;
