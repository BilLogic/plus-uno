import React from 'react';
import PropTypes from 'prop-types';
import { clsx } from 'clsx';
import { Menubar as SdkMenubar } from '@ui-sdk/react/menubar';
import './Menubar.scss';

/**
 * Menubar: a row of DropdownMenus with one tab stop. Left and Right move
 * between the triggers, and Right or Left while a menu is open opens the
 * next one. Each DropdownMenu inside joins it by itself.
 */
const Menubar = ({ label, className, testId, children }) => (
    <SdkMenubar aria-label={label} data-testid={testId} className={clsx('plus-menubar', className)}>
        {children}
    </SdkMenubar>
);

Menubar.propTypes = {
    /** Names the bar for assistive tech, such as "Session menus". */
    label: PropTypes.string.isRequired,
    className: PropTypes.string,
    testId: PropTypes.string,
    /** The DropdownMenus in the bar. */
    children: PropTypes.node,
};

export default Menubar;
