import React from 'react';
import PropTypes from 'prop-types';

import { Button, FilterButton, PopupSelect, SearchField } from '@/components';

/**
 * Search, then the quick filters as labeled buttons side by side, then how many
 * rows match and Reset filters. Composed for a Section's `search` slot, which
 * would fold four or more filters into one button.
 */
const SessionsToolbar = ({ searchLabel, search, onSearch, filters, count, onReset }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', flexWrap: 'wrap', inlineSize: '100%' }}>
        <SearchField placeholder="Search" label={searchLabel} spacing="compact" value={search} onValueChange={onSearch} />
        {filters.map(({ key, label, value, options, isSelected, isSearchable = false, onChange }) => (
            <PopupSelect
                key={key}
                trigger={<FilterButton label={label} text={options.find((option) => option.value === value)?.label ?? ''} isSelected={isSelected} />}
                label={label}
                value={value}
                options={options}
                onValueChange={onChange}
                isSearchable={isSearchable}
            />
        ))}
        {count && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', marginInlineStart: 'auto' }}>
                <span className="body-sm" style={{ color: 'var(--ds-text-subtle)' }} role="status">{count}</span>
                {onReset && <Button text="Reset filters" appearance="subtle" onClick={onReset} />}
            </div>
        )}
    </div>
);

SessionsToolbar.propTypes = {
    searchLabel: PropTypes.string.isRequired,
    search: PropTypes.string.isRequired,
    onSearch: PropTypes.func.isRequired,
    /** One quick filter each. `isSelected` marks one that narrows the list. */
    filters: PropTypes.arrayOf(PropTypes.shape({
        key: PropTypes.string.isRequired,
        label: PropTypes.string.isRequired,
        value: PropTypes.string.isRequired,
        options: PropTypes.arrayOf(PropTypes.object).isRequired,
        isSelected: PropTypes.bool,
        isSearchable: PropTypes.bool,
        onChange: PropTypes.func.isRequired,
    })).isRequired,
    /** "3 of 12 sessions", once search or a filter is on. */
    count: PropTypes.string,
    /** Reset filters. Left out while the empty state below shows its own. */
    onReset: PropTypes.func,
};

export default SessionsToolbar;
