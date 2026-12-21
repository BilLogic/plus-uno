import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import Heading, { HEADING_TAGS } from '@/components/text-and-data-display/Heading/Heading';
import './PageHeader.scss';

/**
 * PageHeader: the page header, a page's title row with the page's primary action
 * and other actions to its side, an optional breadcrumb trail above it, and a
 * bottom bar below. One per page layout.
 */
export const PageHeader = ({
    title,
    children,
    breadcrumbs,
    actions,
    bottomBar,
    titleAs,
    disableTitleStyles = false,
    className,
    ...props
}) => {
    const titleContent = title ?? children;

    return (
        <header className={clsx('plus-page-header', className)} {...props}>
            {breadcrumbs && <div className="plus-page-header-breadcrumbs">{breadcrumbs}</div>}
            <div className="plus-page-header-row">
                <div className="plus-page-header-title">
                    {disableTitleStyles ? titleContent : (
                        <Heading size="xxl" as={titleAs}>{titleContent}</Heading>
                    )}
                </div>
                {actions && <div className="plus-page-header-actions">{actions}</div>}
            </div>
            {bottomBar && <div className="plus-page-header-bottom-bar">{bottomBar}</div>}
        </header>
    );
};

PageHeader.propTypes = {
    /** The page title. Drawn as an `xxl` `Heading` (at the ambient heading level, `h1` by default) unless `disableTitleStyles` is set. `children` is used when it is omitted. */
    title: PropTypes.node,
    /** `children` is the title when `title` is not given. */
    children: PropTypes.node,
    /** A breadcrumb trail shown above the title row. Pass a `Breadcrumb`. */
    breadcrumbs: PropTypes.node,
    /** Controls shown at the end of the title row, such as a primary button or a menu. */
    actions: PropTypes.node,
    /** Content in a bar below the title row, such as tabs or filters. */
    bottomBar: PropTypes.node,
    /** Overrides the HTML element the title's `Heading` renders as, e.g. `"h2"` when placed below another page title. A `Modal` or dialog body resets the heading level to 1, so a `PageHeader` inside one passes `titleAs="h2"`. */
    titleAs: PropTypes.oneOf(HEADING_TAGS),
    /** Renders the title as a plain node instead of a `Heading`, for a caller that styles it itself. */
    disableTitleStyles: PropTypes.bool,
    /** Extra class names added to the header element beside the component's own. */
    className: PropTypes.string,
};

export default PageHeader;
