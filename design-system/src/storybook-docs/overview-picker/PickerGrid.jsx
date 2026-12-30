import React from 'react';
import PropTypes from 'prop-types';

import { Card, Link, Spinner, Tag } from '@/components';
import './picker.css';

/**
 * One tile: a picture and the page's name, the whole tile being the link. The
 * picture is out of the tab order and hidden from screen readers; the name is
 * what both read.
 */
export const PickerTile = ({ id, name, picture, note, tag }) => (
    <li className="plus-picker__item">
        <Card surface="default" className="plus-picker__tile">
            <div className="plus-picker__picture" aria-hidden="true" inert>{picture}</div>
            <div className="plus-picker__caption">
                <Link className="plus-picker__name" href={`?path=/docs/${id}`}>{name}</Link>
                {tag ? <Tag text={tag} color="blue" /> : null}
                {note ? <span className="plus-picker__note">{note}</span> : null}
            </div>
        </Card>
    </li>
);

PickerTile.propTypes = {
    /** The docs entry id the tile opens. */
    id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    picture: PropTypes.node,
    note: PropTypes.string,
    tag: PropTypes.string,
};

export const PickerGrid = ({ children }) => <ul className="plus-picker not-prose sb-unstyled">{children}</ul>;

PickerGrid.propTypes = { children: PropTypes.node };

/** What a picker shows before the index arrives, and if it never does. */
export const PickerStatus = ({ failed }) => (failed
    ? <p>The page list did not load. Use the sidebar.</p>
    : <Spinner label="Loading the pages" />);

PickerStatus.propTypes = { failed: PropTypes.bool };
