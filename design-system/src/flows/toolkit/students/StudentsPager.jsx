import React from 'react';
import PropTypes from 'prop-types';

import { Pagination } from '@/components';

import { STUDENTS_PAGE_SIZE } from './fixtures.js';

/** The patterns this part follows, declared for its Part page (`npm run generate:flow-parts`). */
export const PART_PATTERNS = ['Overflow'];

const bar = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 'var(--inline-md)',
    paddingBlockStart: 'var(--stack-sm)',
};

/**
 * The pager under the student rows once a list passes 50: the range it lists,
 * "1 to 50 of 189", then Previous, the page numbers and Next. A list of 50 or
 * fewer draws nothing.
 */
const StudentsPager = ({ total, page = 1, pageSize = STUDENTS_PAGE_SIZE, onPageChange }) => {
    if (total <= pageSize) return null;
    const pages = Math.ceil(total / pageSize);
    const current = Math.min(Math.max(page, 1), pages);
    const first = (current - 1) * pageSize + 1;
    const last = Math.min(current * pageSize, total);
    return (
        <div data-testid="students-pager" style={bar}>
            <span className="body-sm" style={{ color: 'var(--ds-text-subtle)', fontVariantNumeric: 'tabular-nums' }}>
                {`${first} to ${last} of ${total}`}
            </span>
            <Pagination currentPage={current} totalPages={pages} onPageChange={onPageChange} />
        </div>
    );
};

StudentsPager.propTypes = {
    /** How many students the list holds after its view and search. */
    total: PropTypes.number.isRequired,
    /** The page shown, from 1. */
    page: PropTypes.number,
    /** How many students a page lists. */
    pageSize: PropTypes.number,
    /** Called with the page Previous, Next or a page number asks for. */
    onPageChange: PropTypes.func,
};

export { StudentsPager };
export default StudentsPager;
