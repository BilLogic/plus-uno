import React from 'react';
import PropTypes from 'prop-types';

import { FooterActions, Frame, FrameToggle, Page } from '@/components';

/** The footer's actions line up with the page above them, at reading width. They are 32 high, so the footer's own padding sets its height. */
const FOOTER_ACTIONS_STYLE = { inlineSize: '100%', maxInlineSize: 'var(--content-max-width-reading)', minBlockSize: 0, marginInline: 'auto' };

const FOCUS_RING_REACH = 'calc(var(--focus-ring-width) + var(--focus-ring-offset))';

/**
 * The inner body of the flow shell (the band, scrolling page and footer actions).
 */
export const FlowShellBody = ({
    context,
    trailing,
    header,
    actionsLabel,
    leadingAction,
    actions,
    children,
}) => {
    const hasBand = Boolean(context || trailing);
    const hasFooter = Boolean(actionsLabel || leadingAction || actions);
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                flex: '1 1 auto',
                minBlockSize: 0,
                marginInline: 'calc(-1 * var(--page-pad))',
                marginBlockStart: hasBand ? 'calc(-1 * var(--page-pad))' : 0,
                marginBlockEnd: hasFooter ? 'calc(-1 * var(--page-pad))' : 0,
            }}
        >
            {hasBand ? (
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
                    }}
                >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 }}>
                        <FrameToggle />
                        <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }}>{context}</span>
                    </span>
                    {trailing}
                </div>
            ) : null}
            <div
                style={{
                    flex: '1 1 auto',
                    minBlockSize: 0,
                    overflowY: 'auto',
                    paddingInline: 'var(--page-pad)',
                    // Without a band the title sits at this box's edge, so the box leaves room for the title's focus ring and takes it back.
                    paddingBlockStart: hasBand ? 'var(--page-pad)' : FOCUS_RING_REACH,
                    marginBlockStart: hasBand ? undefined : `calc(-1 * ${FOCUS_RING_REACH})`,
                    paddingBlockEnd: hasFooter ? 'var(--page-pad)' : 0,
                    borderBlockEnd: hasFooter ? 'var(--border-width-default) solid var(--ds-border)' : undefined,
                    boxSizing: 'border-box',
                }}
            >
                <div style={{ maxInlineSize: 'var(--content-max-width-reading)', marginInline: 'auto' }}>
                    <Page header={header}>{children}</Page>
                </div>
            </div>
            {hasFooter ? (
                <div
                    role="group"
                    aria-label={actionsLabel}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        flex: '0 0 auto',
                        // One row is the footer's height; stacked rows grow it with the same room around them.
                        minBlockSize: 'var(--frame-footer-height)',
                        paddingBlock: 'calc((var(--frame-footer-height) - var(--control-md)) / 2)',
                        paddingInline: 'var(--page-pad)',
                        boxSizing: 'border-box',
                    }}
                >
                    <FooterActions style={FOOTER_ACTIONS_STYLE} leadingAction={leadingAction}>
                        {actions}
                    </FooterActions>
                </div>
            ) : null}
        </div>
    );
};

FlowShellBody.propTypes = {
    context: PropTypes.node,
    trailing: PropTypes.node,
    header: PropTypes.node.isRequired,
    actionsLabel: PropTypes.string,
    leadingAction: PropTypes.node,
    actions: PropTypes.node,
    children: PropTypes.node,
};

/**
 * The page shell the form flows share (Toolkit flows and Training lessons):
 * the Frame with the flow's Sidebar, an optional band, the scrolling page and
 * the footer group. The band (when drawn) and the footer run to the Frame's
 * edges and stay put while the page scrolls between them.
 *
 * - When `context` or `trailing` is passed, the band holds `context` (where the
 *   tutor is, such as "Reflect · due …") under one hairline. Under 1024 the
 *   Sidebar's toggle leads it, on the line with the text; `trailing` sits at its
 *   far end (the step tracker).
 * - When neither is passed, no band is drawn; under 1024 the Sidebar's toggle
 *   is drawn by the Frame on its own row (`plus-frame__head`).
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
    hasOwnFrame = true,
    ...rest
}) => {
    const hasBand = Boolean(context || trailing);

    const body = (
        <FlowShellBody
            context={context}
            trailing={trailing}
            header={header}
            actionsLabel={actionsLabel}
            leadingAction={leadingAction}
            actions={actions}
        >
            {children}
        </FlowShellBody>
    );

    if (!hasOwnFrame) {
        return (
            <div ref={ref} {...rest} style={{ position: 'relative', blockSize: '100%', minBlockSize: 0, display: 'flex', flexDirection: 'column', flex: '1 1 auto' }}>
                <div style={{ blockSize: '100%', minBlockSize: 0, display: 'flex', flexDirection: 'column', flex: '1 1 auto' }}>
                    {body}
                </div>
                {overlay}
            </div>
        );
    }

    return (
        <div ref={ref} {...rest} style={{ position: 'relative', blockSize: '100%' }}>
            <div style={{ blockSize: '100%' }}>
                <Frame surfaceDirect toggleInPage={hasBand} sidebarDocked sidebar={sidebar}>
                    {body}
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
    /** Optional: the band's text: where the tutor is, such as "Reflect · due Fri, Nov 20". When neither context nor trailing is passed, no band is drawn. */
    context: PropTypes.node,
    /** Optional: what sits at the band's far end, such as the step tracker. */
    trailing: PropTypes.node,
    /** The page's header: its one h1. */
    header: PropTypes.node.isRequired,
    /** Optional: the footer group's accessible name, needed when a footer is drawn (such as "Reflection actions"). */
    actionsLabel: PropTypes.string,
    /** The footer's leading action, such as Save and exit. */
    leadingAction: PropTypes.node,
    /** The footer's trailing actions, such as Back and Next: one button, or an array of keyed buttons (FooterActions counts its children, so not a fragment). */
    actions: PropTypes.node,
    /** Optional: a confirmation drawn over the flow; while it shows, the rest is inert. */
    overlay: PropTypes.node,
    /** The page body, under the header. */
    children: PropTypes.node,
    /** Whether the shell renders its own Frame (default true). False renders the body alone for hosting inside an outer Frame. */
    hasOwnFrame: PropTypes.bool,
};

export default FlowShell;
