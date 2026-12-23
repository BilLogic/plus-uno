import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createTooltipController } from '@ui-sdk/react/tooltip';
import Tooltip from '../messaging/Tooltip/Tooltip';

/** How long a pointer rests on the label before the tip opens: the Tooltip's own hover delay. */
const HOVER_DELAY_MS = 600;

/**
 * The tip of one checkbox or radio option. It belongs to the option's control,
 * so keyboard focus opens it and the control is described by it, and it opens
 * over the option's label, where people read the option. Hovering the label
 * with a mouse opens it too; a touch on the label only selects the option.
 *
 * Internal to Checkbox and Radio. Put `rowRef` on the element holding the
 * control and its label, and pass the control through `wrap`.
 *
 * @param {React.ReactNode} [tooltip]
 * @returns {{ rowRef: (node: HTMLElement | null) => void, wrap: (control: React.ReactElement) => React.ReactElement }}
 */
export const useOptionTooltip = (tooltip) => {
    const [controller] = useState(() => createTooltipController());
    const [label, setLabel] = useState(null);
    const timer = useRef(undefined);

    const rowRef = useCallback((node) => {
        setLabel(node?.querySelector('label') ?? null);
    }, []);

    useEffect(() => {
        if (!tooltip || !label) return undefined;
        const enter = (event) => {
            if (event.pointerType && event.pointerType !== 'mouse') return;
            clearTimeout(timer.current);
            timer.current = setTimeout(() => controller.open(), HOVER_DELAY_MS);
        };
        const leave = () => {
            clearTimeout(timer.current);
            controller.close();
        };
        label.addEventListener('pointerenter', enter);
        label.addEventListener('pointerleave', leave);
        return () => {
            clearTimeout(timer.current);
            label.removeEventListener('pointerenter', enter);
            label.removeEventListener('pointerleave', leave);
        };
    }, [tooltip, label, controller]);

    const wrap = (control) => (tooltip
        ? <Tooltip text={tooltip} anchor={label ?? undefined} controller={controller}>{control}</Tooltip>
        : control);

    return { rowRef, wrap };
};
