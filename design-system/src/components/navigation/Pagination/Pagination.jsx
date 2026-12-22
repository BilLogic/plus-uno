import React from 'react';
import PropTypes from 'prop-types';
import {
    Pagination as PaginationRoot,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationList,
    PaginationNext,
    PaginationPrevious,
} from '@ui-sdk/react/pagination';
import Icon from '../../images-and-icons/Icon';
import './Pagination.scss';

export const PAGINATION_SPACINGS = ['default', 'compact'];
export const PAGINATION_NAVIGATORS = ['icon', 'text'];

const cx = (...names) => names.filter(Boolean).join(' ');

/** Previous or Next: a caret named by `label`, or `label` as visible text. */
const Step = ({ part: Part, caret, navigator, label }) => (
    <PaginationItem className="plus-pagination__item">
        <Part
            className={cx('plus-pagination__navigator', navigator === 'icon' && 'plus-pagination__navigator--icon')}
            aria-label={navigator === 'icon' ? label : undefined}
        >
            {navigator === 'icon' ? <Icon name={caret} /> : label}
        </Part>
    </PaginationItem>
);

/** A numbered page row with Previous and Next. It shows the current page, one page either side and both ends, and keeps its length from the first page to the last. */
const Pagination = ({
    page,
    defaultPage,
    pageCount,
    onPageChange,
    navigator = 'icon',
    spacing = 'default',
    previousLabel = 'Previous',
    nextLabel = 'Next',
    label = 'Page navigation',
    id,
    className = ''
}) => (
    <PaginationRoot
        aria-label={label}
        id={id}
        page={page}
        defaultPage={defaultPage}
        pageCount={pageCount}
        onPageChange={onPageChange}
    >
        <PaginationList
            className={cx(
                'plus-pagination',
                spacing === 'compact' && 'plus-pagination--compact',
                className
            )}
            // Every number takes the widest one's width, so Next holds its place.
            style={{ '--_pagination-digits': String(pageCount).length }}
        >
            {({ items }) => (
                <>
                    <Step part={PaginationPrevious} caret="caret-left" navigator={navigator} label={previousLabel} />
                    {items.map((item) => (
                        <PaginationItem
                            key={item}
                            className="plus-pagination__item"
                            // A gap is not an entry: a screen reader's item count leaves it out.
                            aria-hidden={typeof item === 'number' ? undefined : true}
                        >
                            {typeof item === 'number' ? (
                                <PaginationLink page={item} className="plus-pagination__page" aria-label={`Page ${item}`} />
                            ) : (
                                <PaginationEllipsis className="plus-pagination__gap" />
                            )}
                        </PaginationItem>
                    ))}
                    <Step part={PaginationNext} caret="caret-right" navigator={navigator} label={nextLabel} />
                </>
            )}
        </PaginationList>
    </PaginationRoot>
);

Pagination.propTypes = {
    /** The current page, from 1. Pass it with `onPageChange` to hold the page yourself. */
    page: PropTypes.number,
    /** The page it starts on when `page` is not passed. */
    defaultPage: PropTypes.number,
    /** How many pages there are. */
    pageCount: PropTypes.number.isRequired,
    /** Called with the page to move to and ui-sdk's `details`; `details.cancel()` keeps the page. */
    onPageChange: PropTypes.func,
    /** Previous and Next as a caret (`icon`) or as their labels (`text`). */
    navigator: PropTypes.oneOf(PAGINATION_NAVIGATORS),
    /** `default` is a 32 row, `compact` a 24 row. */
    spacing: PropTypes.oneOf(PAGINATION_SPACINGS),
    /** Accessible name of the Previous control. */
    previousLabel: PropTypes.string,
    /** Accessible name of the Next control. */
    nextLabel: PropTypes.string,
    /** Accessible label of the navigation region. */
    label: PropTypes.string,
    /** Id set on the `<nav>` element. */
    id: PropTypes.string,
    /** Extra class on the page list, beside `plus-pagination`. */
    className: PropTypes.string
};

export default Pagination;
