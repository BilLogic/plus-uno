import React from 'react';
import PropTypes from 'prop-types';

import { SectionMessage } from '@/components';
import { HOME_NOTICES } from './fixtures.js';

export const PART_PATTERNS = ['Notifications'];

/**
 * Notice message: the SectionMessage under the greeting, one at a time.
 */
const NoticeMessage = ({
    notice = HOME_NOTICES.fillin,
    onDismiss,
    onAction,
}) => {
    if (!notice) return null;

    const resolved = typeof notice === 'string' ? HOME_NOTICES[notice] : notice;
    if (!resolved) return null;

    const actions = resolved.actionText
        ? [
            {
                text: resolved.actionText,
                href: resolved.actionHref || '#take-fillin',
                onClick: (e) => {
                    e?.preventDefault?.();
                    return onAction?.(resolved);
                },
                'data-agent-confirm': resolved.actionConfirm,
            },
        ]
        : undefined;

    return (
        <div data-testid="home-notice" style={{ inlineSize: '100%' }}>
            {/* One per notice, so an action still sending on the last one never holds this one's. */}
            <SectionMessage
                key={resolved.id}
                appearance={resolved.appearance}
                title={resolved.title}
                icon={resolved.icon}
                actions={actions}
                dismissible={resolved.dismissible !== false}
                onDismiss={() => onDismiss?.(resolved)}
            >
                {resolved.description}
            </SectionMessage>
        </div>
    );
};

NoticeMessage.propTypes = {
    /** Notice data object or key in HOME_NOTICES. */
    notice: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.shape({
            id: PropTypes.string,
            appearance: PropTypes.string,
            icon: PropTypes.oneOfType([PropTypes.string, PropTypes.bool]),
            title: PropTypes.string,
            description: PropTypes.node,
            actionText: PropTypes.string,
            actionHref: PropTypes.string,
            /** What the action does, when only a person may run it. */
            actionConfirm: PropTypes.string,
            dismissible: PropTypes.bool,
        }),
    ]),
    /** Called when the notice is dismissed. */
    onDismiss: PropTypes.func,
    /** Called with the notice when its action is pressed. Return a promise and the action takes no other press until it settles. */
    onAction: PropTypes.func,
};

export default NoticeMessage;
