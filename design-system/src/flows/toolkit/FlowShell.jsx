import React from 'react';
import PropTypes from 'prop-types';

import { FooterActions } from '@/components';
import { Frame, FrameToggle, Page } from '@/templates';

/** The footer's actions line up with the page above them, at reading width. */
const FOOTER_ACTIONS_STYLE = { inlineSize: '100%', maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' };

/**
 * The page shell the Toolkit's form flows share (Reflection, Report what
 * happened and No-show): the Frame with the flow's Sidebar, then a band, the
 * scrolling page and the footer group. The band and the footer run to the
 * Frame's edges and stay put while the page scrolls between them.
 *
 * - The band holds `context` (where the tutor is, such as "Reflect · due …")
 *   under one hairline. Under 1024 the Sidebar's toggle leads it, on the line
 *   with the text; `trailing` sits at its far end (the step tracker).
 * - The page is capped at reading width and holds `header` over `children`.
 * - The footer group, named by `actionsLabel`, holds `leadingAction` and
 *   `actions` at the same width.
 * - `overlay` (a confirmation) draws over everything and makes the rest inert.
 *
 * Each flow keeps its own content, footer actions and confirmation; the shell
 * owns none of their state.
 */
const FlowShell = ({
    ref,
    sidebar,
    context,
    trailing,
    header,
    actionsLabel,
    leadingAction,
    actions,
    overlay,
    children,
    ...rest
}) => {
    const covered = Boolean(overlay);
    return (
        <div ref={ref} {...rest} style={{ position: 'relative', blockSize: '100%' }}>
            <div inert={covered ? true : undefined} aria-hidden={covered ? true : undefined} style={{ blockSize: '100%' }}>
                <Frame surfaceDirect toggleInPage sidebarDocked sidebar={sidebar}>
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: '1 1 auto',
                            minBlockSize: 0,
                            marginInline: 'calc(-1 * var(--page-pad))',
                            marginBlock: 'calc(-1 * var(--page-pad))',
                        }}
                    >
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 'var(--inline-lg)',
                                flex: '0 0 auto',
                                minInlineSize: 0,
                                minBlockSize: 'var(--frame-head-band)',
                                paddingInline: 'var(--page-pad)',
                                paddingBlock: 'var(--pad-y-md)',
                                borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                                boxSizing: 'border-box',
                                background: 'var(--ds-surface)',
                            }}
                        >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                                <FrameToggle />
                                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{context}</span>
                            </span>
                            {trailing}
                        </div>
                        <div
                            style={{
                                flex: '1 1 auto',
                                minBlockSize: 0,
                                overflowY: 'auto',
                                padding: 'var(--page-pad)',
                                borderBlockEnd: 'var(--border-width-default) solid var(--ds-border)',
                                boxSizing: 'border-box',
                            }}
                        >
                            <div style={{ maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}>
                                <Page header={header}>{children}</Page>
                            </div>
                        </div>
                        <div
                            role="group"
                            aria-label={actionsLabel}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                flex: '0 0 auto',
                                blockSize: 'var(--frame-footer-height)',
                                paddingInline: 'var(--page-pad)',
                                boxSizing: 'border-box',
                                background: 'var(--ds-surface)',
                            }}
                        >
                            <FooterActions style={FOOTER_ACTIONS_STYLE} leadingAction={leadingAction}>
                                {actions}
                            </FooterActions>
                        </div>
                    </div>
                </Frame>
            </div>
            {overlay}
        </div>
    );
};

FlowShell.propTypes = {
    /** The flow's root element, for focus moves and for steps that look for the flow around them. */
    ref: PropTypes.oneOfType([PropTypes.func, PropTypes.object]),
    /** The flow's Sidebar, in its inner mode. */
    sidebar: PropTypes.node.isRequired,
    /** The band's text: where the tutor is, such as "Reflect · due Fri, Nov 20". */
    context: PropTypes.node.isRequired,
    /** Optional: what sits at the band's far end, such as the step tracker. */
    trailing: PropTypes.node,
    /** The page's header: its one h1. */
    header: PropTypes.node.isRequired,
    /** The footer group's accessible name, such as "Reflection actions". */
    actionsLabel: PropTypes.string.isRequired,
    /** The footer's leading action, such as Save and exit. */
    leadingAction: PropTypes.node,
    /** The footer's trailing actions, such as Back and Next: one button, or an array of keyed buttons (FooterActions counts its children, so not a fragment). */
    actions: PropTypes.node,
    /** Optional: a confirmation drawn over the flow; while it shows, the rest is inert. */
    overlay: PropTypes.node,
    /** The page body, under the header. */
    children: PropTypes.node,
};

export default FlowShell;
