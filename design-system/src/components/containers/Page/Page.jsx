import React, { useRef } from 'react';
import PropTypes from 'prop-types';
import { useMotionReduced } from '@/lib/motionPreference';
import { findScrollContainer, scrollToSpot } from '@/lib/navigationMotion';
import { usePlaceHandover } from '@/lib/usePlaceHandover';
import './Page.scss';

/**
 * Page container for PLUS design system.
 * The Page surface: paints `--ds-surface` edge to edge with `--page-pad` (24)
 * on every side and no radius, border, or shadow; children fill the content
 * slot. Inside a Frame the Frame owns the pad and the Page adds none.
 *
 * When the control that holds focus goes away with its press (Try again, Reset
 * filters, Save), the Page hands focus to what took its place.
 *
 * A Page can carry its `title`: the page's one h1, at Heading/xxlarge 32,
 * above the content. Sections inside it open at h2.
 */
const Page = ({
    id,
    as: Component = 'div',
    title,
    header,
    banner,
    className = '',
    style,
    onClick,
    children,
    ...props
}) => {
    const pageRef = useRef(null);
    const reduced = useMotionReduced();
    const hasSlots = Boolean(header || banner);
    usePlaceHandover(pageRef);

    const classes = [
        'plus-container-page',
        className,
    ].filter(Boolean).join(' ');

    const handleClick = (event) => {
        onClick?.(event);
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
        if (!link) return;
        const raw = link.getAttribute('href').slice(1);
        if (!raw) return;
        const targetId = decodeURIComponent(raw);
        const root = pageRef.current;
        const target = root && targetId ? root.querySelector(`#${CSS.escape(targetId)}`) : null;
        if (!target) return;
        event.preventDefault();
        scrollToSpot(findScrollContainer(root), target, { reduced });
    };

    return (
        <Component ref={pageRef} id={id} className={classes} style={style} onClick={handleClick} {...props}>
            {header ? <div className="plus-container-page-header">{header}</div> : title && <h1 className="plus-container-page-title">{title}</h1>}
            {banner && <div className="plus-container-page-banner">{banner}</div>}
            {hasSlots && children != null && children !== false ? <div className="plus-container-page-content">{children}</div> : children}
        </Component>
    );
};

Page.propTypes = {
    /** Id set on the page element. */
    id: PropTypes.string,
    /** Render element / component */
    as: PropTypes.elementType,
    /** The page's title: its one h1, at Heading/xxlarge 32. Leave it unset on a Page that is not a whole page.
     * @ds-context Used in: Page.title (ds guide page)
     */
    title: PropTypes.node,
    /** One PageHeader with the page's h1, actions and tabs. Replaces title.
     * @ds-context Used in: Page.header (ds guide page)
     * @ds-context Governed by: Common actions (ds guide common-actions); Forms (ds guide forms)
     */
    header: PropTypes.node,
    /** One page Banner below the header. Governed by Notifications (ds guide notifications).
     * @ds-context Used in: Page.banner (ds guide page)
     */
    banner: PropTypes.node,
    /** Extra class names added to the page element beside the component's own. */
    className: PropTypes.string,
    /** Inline styles on the page element. */
    style: PropTypes.object,
    /** Content slot
     * @ds-context Used in: Page.children (ds guide page)
     */
    children: PropTypes.node,
};

export default Page;
