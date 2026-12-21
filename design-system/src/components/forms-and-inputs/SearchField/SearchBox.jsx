import React from 'react';
import PropTypes from 'prop-types';
import { IconButton } from '../../buttons/IconButton/IconButton';
import Spinner from '../../progress-and-loading/Spinner/Spinner';
import { FieldBox, FieldFrame, FieldLabel } from '@/lib/field';
import { iconClass } from '../../../lib/icon';
import './SearchField.scss';

/** The box SearchField and CommandMenu both draw: a search icon or spinner, the input, and a clear button. */
const SearchBox = ({
    fieldId,
    label,
    spacing = 'default',
    disabled = false,
    loading = false,
    loadingLabel = 'Searching',
    hasText = false,
    clearLabel = 'Clear search',
    onClear,
    children,
}) => (
    <FieldFrame disabled={disabled} className="plus-text-field plus-search-field__field">
        <FieldLabel htmlFor={fieldId} hidden>
            {label}
        </FieldLabel>
        <FieldBox
            spacing={spacing}
            disabled={disabled}
            elemBefore={loading
                ? <Spinner size={16} label={loadingLabel} className="plus-search-field__spinner" />
                : <i className={iconClass('magnifying-glass')} aria-hidden="true" />}
            elemAfter={hasText && !disabled ? (
                <IconButton
                    icon="xmark"
                    label={clearLabel}
                    appearance="subtle"
                    spacing={spacing}
                    className="plus-search-field__clear"
                    onClick={onClear}
                />
            ) : null}
        >
            {children}
        </FieldBox>
    </FieldFrame>
);

SearchBox.propTypes = {
    fieldId: PropTypes.string.isRequired,
    label: PropTypes.node.isRequired,
    spacing: PropTypes.oneOf(['default', 'compact']),
    disabled: PropTypes.bool,
    loading: PropTypes.bool,
    /** Read by assistive tech; empty when the list says it. */
    loadingLabel: PropTypes.string,
    hasText: PropTypes.bool,
    clearLabel: PropTypes.string,
    onClear: PropTypes.func,
    children: PropTypes.node.isRequired,
};

export default SearchBox;
