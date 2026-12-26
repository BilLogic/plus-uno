import React, { useId, useState } from 'react';
import PropTypes from 'prop-types';

import { Avatar, Button, PanelActionGroup, PanelDownAction, PanelUpAction } from '@/components';

/** The pieces the Sessions tabs' Panels and tables share. */

/** Clear of the open Panel at the same end, as far as the page has room: the whole Flag stays on it. */
export const BESIDE_PANEL = 'min(var(--panel-width-default), calc(100% - var(--flag-width) - 2 * var(--popup-gap-screen)))';

export const subtle = { color: 'var(--ds-text-subtle)' };
export const column = (gap = 'var(--stack-sm)') => ({ display: 'flex', flexDirection: 'column', gap, minInlineSize: 0 });
export const row = { display: 'flex', alignItems: 'center', gap: 'var(--inline-md)', minInlineSize: 0 };

const initialsOf = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2);

/** An avatar, then the name. */
export const Person = ({ name, suffix = '' }) => (
    <span style={row}>
        <Avatar size={24} initials={initialsOf(name)} />
        <span>{`${name}${suffix}`}</span>
    </span>
);

Person.propTypes = {
    name: PropTypes.string.isRequired,
    /** Text after the name, such as " (you)". */
    suffix: PropTypes.string,
};

export const PersonAvatar = ({ name }) => <Avatar size={24} initials={initialsOf(name)} />;

PersonAvatar.propTypes = { name: PropTypes.string.isRequired };

/** What a Panel keeps closed until asked for, its chevron on the Panel's one left edge. */
export const Disclosure = ({ label, name, children }) => {
    const [open, setOpen] = useState(false);
    const id = useId();
    return (
        <div style={{ ...column(), alignItems: 'flex-start' }}>
            <Button
                appearance="subtle"
                spacing="compact"
                iconBefore={open ? 'chevron-down' : 'chevron-right'}
                text={label}
                aria-label={name}
                aria-expanded={open}
                aria-controls={open ? id : undefined}
                onClick={() => setOpen((was) => !was)}
                style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}
            />
            {open && <div id={id} style={{ inlineSize: '100%' }}>{children}</div>}
        </div>
    );
};

Disclosure.propTypes = {
    label: PropTypes.node.isRequired,
    /** The button's accessible name where `label` is more than words. */
    name: PropTypes.string,
    children: PropTypes.node,
};

/** Previous and Next at the start of a Panel's footer, their icons on the Panel's one left edge. */
export const PanelSteps = ({ noun, onPrevious, onNext }) => (
    <div style={{ marginInlineStart: 'calc(-1 * var(--inline-md))' }}>
        <PanelActionGroup>
            <PanelUpAction label={`Previous ${noun}`} data-panel-step="previous" onClick={onPrevious} disabled={!onPrevious} />
            <PanelDownAction label={`Next ${noun}`} data-panel-step="next" onClick={onNext} disabled={!onNext} />
        </PanelActionGroup>
    </div>
);

PanelSteps.propTypes = {
    /** What a step moves to: "session". */
    noun: PropTypes.string.isRequired,
    onPrevious: PropTypes.func,
    onNext: PropTypes.func,
};

/** A Section's title, given focus when nothing on the page can take it back. */
export const titleIn = (host) => {
    const title = host?.querySelector('.plus-container-section-title') ?? null;
    if (title && !title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
    return title;
};
