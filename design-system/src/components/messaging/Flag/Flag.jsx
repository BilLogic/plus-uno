import { useMotionReduced } from '@/lib/motionPreference';
import { useAgentLayer } from '@/lib/agentLayer';
import { reportFailure } from '@/lib/reportFailure';
import { FlagStackContext, useFlagGroupCoordinator, useFlagQueue, useFlagStack } from '@/lib/flagStackMotion';
import React, { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import PropTypes from 'prop-types';
import { LayoutGroup, animate, motion } from 'motion/react';
import { createToaster, toastRegion } from '@ui-sdk/core/toast';
import { toastProgress } from '@ui-sdk/core/renderer';
import { mergeProps, usePart, usePrimitive } from '@ui-sdk/react/primitive';
import { SPRINGS } from '@/tokens/ladder/springs.generated.js';
import CloseButton from '@/components/buttons/CloseButton';
import ProgressBar from '@/components/progress-and-loading/ProgressBar';
import Button from '@/components/buttons/Button';
import IconButton from '@/components/buttons/IconButton/IconButton';
import { MESSAGE_APPEARANCE_ICONS, MESSAGE_ICON_STYLE } from '../messageAppearance';
import Icon from '../../images-and-icons/Icon';
import { modeFor } from '@/sound';
import { playMoment } from '@/sound/moments';
import './Flag.scss';

/**
 * How long a normal, information or success flag stays before it closes itself. Warning and
 * error flags stay until they are dismissed: they ask for something to be done.
 */
export const FLAG_AUTO_CLOSE_MS = 8000;


export { useFlagQueue };

/** Where the flags that stay go when one leaves: `spatial.default`, read from the generated springs. */
const CLOSE_UP = SPRINGS['spatial.default'].productive;
/** Under reduced motion they fade into their new places on `appearance.fast` instead. */
const CLOSE_UP_FADE = SPRINGS['appearance.fast'].productive;

/** The five appearances, as the Figma Flag set names them. */
export const FLAG_APPEARANCES = ['normal', 'information', 'warning', 'error', 'success'];


/**
 * Flag's enter, from its motion registry row: it lands on `spatial.default` and
 * its sound plays as it lands, so the sound starts at that spring's 90% time
 * minus its pickup. Under reduced motion the flag fades in on the reduced spring
 * and the sound still plays, on that landing.
 */
function playOnLand(appearance, token, reduced) {
    const options = { token, mode: modeFor(reduced) };
    if (appearance === 'error') playMoment('Flag', 'failed', options);
    else playMoment('Flag', 'enter', options);
}

/** Warning and error are urgent: they interrupt a screen reader and stay until dismissed. */
const URGENT_APPEARANCES = ['warning', 'error'];

/** ui-sdk's names for the two appearances it calls something else. */
const TOAST_TYPES = { normal: 'default', information: 'info' };

/** The ui-sdk toast region a Flag belongs to: `{ region, toaster }`. */
const FlagRegionContext = createContext(null);
/** The toast id of the Flag a part sits in. */
const FlagIdContext = createContext(null);

/**
 * ui-sdk's toast region around the Flags inside it: one countdown pause, one announcer, F6, Escape
 * and swipe for all of them. The caller draws the Flags and holds which are open, so each Flag
 * draws its own toast in place and the region never leaves one out.
 */
const FlagRegion = ({ position = 'top-end', label = 'Notifications', role, overPage = false, finalFocus, children, ...props }) => {
    const [toaster] = useState(() => createToaster());
    const [side, align] = position.split('-');
    const region = usePrimitive(toastRegion, {
        toaster,
        side: side === 'bottom' ? 'bottom' : 'top',
        align: align ?? 'end',
        maxVisible: Infinity,
        expanded: true,
        placed: true,
        label,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handle changes with every option, its instance never does
    const context = useMemo(() => ({ region, toaster }), [region.instance, toaster]);
    // ui-sdk lifts its region into the browser's top layer, above every Modal. A Flag on its own and a group
    // held to a parent stay in the page. Stopping the popover from opening is not enough: the browser hides a closed one.
    const regionRef = useRef(null);
    useLayoutEffect(() => { if (!overPage) regionRef.current?.removeAttribute('popover'); }, [overPage]);
    // Leaving with focus inside: ui-sdk still knows the way back, and once its region is off the page it doesn't take it.
    const { instance } = region;
    const finalFocusRef = useRef(finalFocus);
    useLayoutEffect(() => { finalFocusRef.current = finalFocus; });
    const left = useRef(null);
    useLayoutEffect(() => {
        // StrictMode only pretended to take it away.
        left.current?.focus({ preventScroll: true });
        left.current = null;
        const node = regionRef.current;
        return () => {
            const page = node?.ownerDocument;
            const inside = page?.activeElement;
            if (!inside || !node.contains(inside)) return;
            instance.api.focus();
            left.current = inside;
            const back = page.activeElement;
            const holder = node.parentElement;
            // After the commit, when everything else on the page is in place.
            queueMicrotask(() => {
                left.current = null;
                const now = page.activeElement;
                // On nothing, the old place could not take focus, or has gone since.
                const isLost = !now || now === page.body;
                // With what holds the group gone too, the whole page has left, and the next one has its own focus.
                if (node.isConnected || !holder?.isConnected || (!isLost && now !== back)) return;
                finalFocusRef.current?.(isLost ? null : now)?.focus({ preventScroll: true });
            });
        };
    }, [instance]);
    const list = usePart(region, 'list', {}, { className: 'plus-flag-list', children }, 'ol');
    const element = usePart(region, 'region', {}, {
        ...mergeProps({ ref: regionRef }, props),
        children: list,
        render: role && ((part) => <section {...part} role={role} />),
    }, 'section');
    return <FlagRegionContext.Provider value={context}>{element}</FlagRegionContext.Provider>;
};

/** One of the toast's two texts. ui-sdk names the flag by them and reads them out. */
const FlagText = ({ part, tag, ...props }) => {
    const { region } = useContext(FlagRegionContext);
    return usePart(region, part, { id: useContext(FlagIdContext) }, props, tag);
};

/** The shared CloseButton as the toast's own close button, so ui-sdk knows why the flag closed. */
const FlagClose = () => {
    const { region } = useContext(FlagRegionContext);
    const toast = useContext(FlagIdContext);
    return usePart(region, 'close', { id: useId(), toast }, { render: <CloseButton label="Dismiss flag" spacing="compact" /> });
};

/** The flag's own element: ui-sdk's toast attributes arrive as props, and the agent layer goes around them. */
const FlagItem = ({ agent, surface, ref, ...props }) => {
    // motion reads a ref only as the element mounts, and ui-sdk's comes one render later.
    useLayoutEffect(() => {
        ref?.(surface.current);
        return () => ref?.(null);
    }, [ref, surface]);
    return useAgentLayer(agent, <motion.li {...props} ref={surface} />);
};

/**
 * The top cap, decorative: ui-sdk's toast progress, so it counts with the flag's own wait, holds with
 * it, and starts over when the wait does. A timer flag that stays shows it full.
 */
const FlagCountdown = ({ counts }) => {
    const { region } = useContext(FlagRegionContext);
    region.instance.use(toastProgress);
    const bar = <ProgressBar value={100} ariaLabel="Time left" />;
    const counting = usePart(region, 'progress', { id: useContext(FlagIdContext) }, {
        className: 'plus-flag-timer',
        'data-counting': 'true',
        children: bar,
    }, 'div');
    return counts ? counting : <div className="plus-flag-timer" aria-hidden="true">{bar}</div>;
};

/**
 * A flag's action, as ui-sdk's toast action: while its handler's promise runs, the flag's wait holds
 * and another press does nothing. It leaves closing to the caller, since on a timed action closing
 * commits the change the action undoes. A link on a default flag, a compact Button on a bold one.
 */
const FlagAction = ({ action, bold }) => {
    const { region } = useContext(FlagRegionContext);
    const toast = useContext(FlagIdContext);
    const Tag = action.href ? 'a' : 'button';
    return usePart(region, 'action', { id: useId(), toast, onAction: reportFailure(action.onClick), dismiss: false }, {
        className: 'plus-flag-action',
        href: action.href,
        target: action.target,
        'data-agent-confirm': action['data-agent-confirm'],
        ...(bold
            ? { render: (part, { pending }) => <Button {...part} appearance="subtle" spacing="compact" text={action.text} isLoading={pending} /> }
            : { type: action.href ? undefined : 'button', children: action.text }),
    }, Tag);
};

/**
 * The Popup family's Flag (Figma Pattern/Flag). One surface, 400 wide,
 * padded 16: a 16 icon on the title's first line, the title and its optional
 * description, actions, and the controls. `appearance` alone decides the kind:
 * `normal` is the default flag (overlay surface, a status icon or an avatar,
 * always the dismiss ×, actions as links); every other appearance is bold
 * (its bold fill, no ×, collapsed to its title behind a chevron, actions as
 * buttons).
 */
export const Flag = ({ open: openProp = true, onExited, ...props }) => {
    const open = Boolean(openProp ?? true);
    const inRegion = useContext(FlagRegionContext);
    // A flag on its own brings its own region, on the page only while the flag is.
    const [present, setPresent] = useState(open);
    if (open && !present) setPresent(true);
    if (inRegion) return <FlagSurface {...props} open={open} onExited={onExited} />;
    if (!present) return null;
    return (
        <FlagRegion className="plus-flag-lone" role="group" label={typeof props.title === 'string' ? props.title : undefined}>
            <FlagSurface {...props} open={open} onExited={() => { setPresent(false); onExited?.(); }} />
        </FlagRegion>
    );
};

const FlagSurface = ({
    id,
    appearance = 'normal', // 'normal' (default), 'information', 'warning', 'error', 'success'
    title,
    children, // Description
    actions,
    icon,
    defaultExpanded = false,
    open,
    onOpenChange,
    delay = FLAG_AUTO_CLOSE_MS,
    autohide,
    timer = false,
    className = '',
    headerClass = '',
    bodyClass = '',
    timestamp, // '11 mins ago' etc
    sound,
    reducedMotion,
    staggerDelayMs,
    onExited,
    style,
    ...props
}) => {
    // An appearance outside the list falls back to the default, normal.
    const flagAppearance = FLAG_APPEARANCES.includes(appearance) ? appearance : 'normal';
    const bold = flagAppearance !== 'normal';
    const glyph = MESSAGE_APPEARANCE_ICONS[flagAppearance];
    const hasDetails = Boolean(children) || (actions?.length > 0);
    const isUrgent = URGENT_APPEARANCES.includes(flagAppearance);

    /*
     * Normal, information and success close themselves after 8 seconds;
     * warning and error never close themselves, whatever `autohide` says: they
     * ask for something to be done. A caller's `delay` sets the wait.
     */
    const closesItself = !isUrgent && (autohide ?? true);

    // A bold flag collapses to its title and expands to the description and actions.
    const [expanded, setExpanded] = useState(defaultExpanded);
    const showDetails = !bold || (hasDetails && expanded);

    const { region, toaster } = useContext(FlagRegionContext);
    const toastId = useId();
    const { instance } = region;
    const state = useSyncExternalStore(instance.subscribe, instance.get, instance.get);
    const item = state.items.find(({ toast }) => toast.id === toastId);
    const counts = timer && closesItself && delay > 0;
    const duration = closesItself && delay > 0 ? delay : Infinity;
    const paused = open && Boolean(item) && state.paused && Number.isFinite(duration);

    // How the flag is leaving: 'timeout' flies out the way it came, 'hand' fades in place.
    const exitKind = useRef('timeout');
    const asked = useRef(false);
    const timedOut = useRef(false);

    /*
     * The caller holds whether the flag is open, so ui-sdk's close asks it. A caller that keeps the
     * flag open keeps it, and hears once that its time ran out, not again every `delay`.
     */
    const closing = useRef(null);
    closing.current = (details) => {
        const byAgent = asked.current;
        asked.current = false;
        if (details.reason === 'imperative' && !byAgent) return;
        const ranOut = details.reason === 'timeout';
        if (!(ranOut && timedOut.current)) {
            timedOut.current = ranOut;
            exitKind.current = ranOut ? 'timeout' : 'hand';
            flushSync(() => onOpenChange?.(false, details));
        }
        if (toaster.toasts().some((toast) => toast.id === toastId)) details.cancel();
    };

    // An update reads the flag out again and starts its time over, so only its own words and kind make one.
    const spokenTitle = typeof title === 'string' ? title : undefined;
    const spokenDescription = typeof children === 'string' ? children : undefined;
    // After the commit, not in it: the region binds to its toaster as the commit ends, after this Flag's
    // layout effects, and a toast added before it reads to ui-sdk as one nothing on the page shows.
    useEffect(() => {
        if (!open) return;
        timedOut.current = false;
        toaster({
            id: toastId,
            title: spokenTitle,
            description: spokenDescription,
            type: TOAST_TYPES[flagAppearance] ?? flagAppearance,
            priority: isUrgent ? 'assertive' : 'polite',
            duration,
            dismissible: !bold,
            onDismiss: (details) => closing.current(details),
        });
    }, [open, toaster, toastId, spokenTitle, spokenDescription, flagAppearance, isUrgent, duration, bold]);

    /*
     * Leaving. ui-sdk keeps the flag until its exit animation ends. Timed out, it flies toward the
     * top-right on `spatial.exit`; closed by hand, it fades in place on `appearance.fast`.
     *
     * The stack closes up. A leaving flag drops out of the flow at once, held where it stood,
     * so the gap closes as it goes. The flags that stay glide to their new places on
     * `spatial.default` (a layout animation); under reduced motion they stay put in time and
     * fade into the new place on `appearance.fast`, never a cut.
     */
    const stack = useFlagStack();
    const osReduced = useMotionReduced();
    const reduced = reducedMotion ?? stack?.reducedMotion ?? osReduced;
    const surface = useRef(null);
    const present = Boolean(item);
    const wasPresentRef = useRef(present);
    const lastTop = useRef(null);
    const [arrivalSlot, setArrivalSlot] = useState({ delayMs: 0, playSound: true });

    useEffect(() => {
        if (wasPresentRef.current && !present) {
            onExited?.();
        }
        wasPresentRef.current = present;
    }, [present, onExited]);

    useLayoutEffect(() => {
        const el = surface.current;
        if (!el) return;
        if (!open) {
            if (el.style.position !== 'absolute') {
                Object.assign(el.style, {
                    position: 'absolute',
                    top: `${el.offsetTop}px`,
                    left: `${el.offsetLeft}px`,
                    width: `${el.offsetWidth}px`,
                    margin: '0',
                });
            }
            lastTop.current = null;
            return;
        }
        Object.assign(el.style, { position: '', top: '', left: '', width: '', margin: '' });
        if (reduced && lastTop.current !== null && lastTop.current !== el.offsetTop) {
            animate(el, { opacity: [0, 1] }, CLOSE_UP_FADE);
        }
        lastTop.current = el.offsetTop;
    });

    // Closing: ui-sdk starts the exit as the toast goes, so the flag says first which exit it takes.
    useLayoutEffect(() => {
        if (open) {
            exitKind.current = 'timeout';
            return undefined;
        }
        surface.current?.setAttribute('data-leaving', exitKind.current);
        toaster.dismiss(toastId);
        return undefined;
    }, [open, toaster, toastId]);
    useLayoutEffect(() => () => toaster.dismiss(toastId), [toaster, toastId]);

    /*
     * Its sound plays once as the flag lands, when it is shown, through the one
     * sound setting (off plays nothing): Error for an error appearance, Notify
     * for the rest, or the token the app passes. Flags that arrive together play
     * once (coalesced through FlagGroup's coordinator).
     */
    const landing = useRef({});
    landing.current = { sound, appearance: flagAppearance, reduced, stack, staggerDelayMs };
    useEffect(() => {
        const {
            sound: token,
            appearance: currentAppearance,
            reduced: isReduced,
            stack: groupStack,
            staggerDelayMs: explicitDelay,
        } = landing.current;
        if (!open) return;
        const slot = groupStack ? groupStack.claimArrivalSlot() : { delayMs: 0, playSound: true };
        const resolvedDelay = explicitDelay ?? slot.delayMs;
        if (resolvedDelay > 0) {
            setArrivalSlot({ delayMs: resolvedDelay, playSound: slot.playSound });
        }
        if (token !== false && token !== '' && slot.playSound) {
            playOnLand(currentAppearance, token, isReduced);
        }
    }, [open]);

    const effectiveDelay = open && !reduced ? (staggerDelayMs ?? arrivalSlot.delayMs) : 0;
    const mergedStyle = effectiveDelay > 0
        ? { animationDelay: `${effectiveDelay}ms`, ...style }
        : style;

    const agent = {
        name: 'flag',
        state: { appearance: flagAppearance, expanded: showDetails && hasDetails, paused, dismissible: !bold },
        actions: {
            // A bold flag has no × for a person either: its own action ends it.
            dismiss: () => {
                if (bold) return;
                asked.current = true;
                toaster.dismiss(toastId);
                asked.current = false;
            },
            expand: () => { if (bold && hasDetails) setExpanded(true); },
            collapse: () => { if (bold) setExpanded(false); },
        },
    };
    const flag = (
        <FlagItem
            agent={agent}
            {...props}
            surface={surface}
            layout={open && !reduced ? 'position' : false}
            transition={CLOSE_UP}
            id={id}
            data-reduced={reduced ? 'true' : 'false'}
            data-leaving={!open ? exitKind.current : undefined}
            className={`plus-flag plus-flag--${flagAppearance}${bold ? ' plus-flag--bold' : ''}${timer ? ' plus-flag--timer' : ''} ${className}`}
            style={mergedStyle}
        >
            {timer && <FlagCountdown counts={counts} />}
            {/*
              * The icon sits on the title's first line: a box one title line
              * tall, so a wrapping title keeps it on line 1.
              */}
            <div className="plus-flag-icon">
                {/*
                  * #325. Decorative, and marked so — every other icon in
                  * these components is `aria-hidden`. The title beside it
                  * carries the meaning.
                  */}
                {bold || !icon
                    ? <Icon name={glyph} iconStyle={MESSAGE_ICON_STYLE} />
                    : (typeof icon === 'string' ? <Icon name={icon} /> : icon)}
            </div>
            <div className="plus-flag-content">
                <div className={`plus-flag-header ${headerClass}`}>
                    <FlagText part="title" tag="strong" className="plus-flag-title">{title}</FlagText>
                    {timestamp && <small className="plus-flag-timestamp">{timestamp}</small>}
                </div>
                {showDetails && children && (
                    <FlagText part="description" tag="div" className={`plus-flag-body ${bodyClass}`}>
                        {children}
                    </FlagText>
                )}
                {showDetails && actions && actions.length > 0 && (
                    <div className="plus-flag-actions">
                        {actions.map((action) => <FlagAction key={action.text} action={action} bold={bold} />)}
                    </div>
                )}
            </div>
            {/*
              * The controls share one row, centered on the title's first line,
              * compact (24) as a flag's controls are. On a bold fill both take
              * the inverse tone, so the chevron reads on the fill as the × does.
              */}
            {(bold ? hasDetails : true) && (
                <div className="plus-flag-controls">
                    {bold && (
                        <IconButton
                            icon={<Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={12} />}
                            label={expanded ? 'Collapse' : 'Expand'}
                            appearance="subtle"
                            spacing="compact"
                            className="plus-flag-expand"
                            aria-expanded={expanded}
                            onClick={() => setExpanded((open) => !open)}
                        />
                    )}
                    {/* The shared CloseButton, default tone on the flag's surface, or
                        inverse on a bold one. A message is dismissed, not closed. */}
                    {!bold && <FlagClose />}
                </div>
            )}
        </FlagItem>
    );
    const toast = usePart(region, 'root', { id: toastId }, { render: flag }, 'li');
    // ui-sdk draws the toast once it is registered, after the first render. The flag is on the page
    // from the first one, so a caller can move focus into it as it opens.
    return (
        <FlagIdContext.Provider value={toastId}>
            {toast ?? (open ? flag : null)}
        </FlagIdContext.Provider>
    );
};

Flag.propTypes = {
    /** Id set on the flag surface. */
    id: PropTypes.string,
    /** `normal` (default), `information`, `warning`, `error` or `success`. */
    appearance: PropTypes.oneOf(FLAG_APPEARANCES),
    /** What happened, in a few words. */
    title: PropTypes.node.isRequired,
    /** An optional description under the title. */
    children: PropTypes.node,
    /** Actions under the description, in the order given, at most two. Links on a default flag, buttons on a bold one. An action with an `href` is a link on both; a bold flag draws it as a button. While `onClick`'s promise runs, the flag waits and another press does nothing. `data-agent-confirm` says what an action does when only a person may press it. */
    actions: PropTypes.arrayOf(PropTypes.shape({
        text: PropTypes.string.isRequired,
        href: PropTypes.string,
        target: PropTypes.string,
        onClick: PropTypes.func,
        'data-agent-confirm': PropTypes.string,
    })),
    /** The default flag's leading icon: a status icon name, or an element such as an Avatar. Unset, the information icon in the subtle icon color. Ignored on a bold flag, which shows its appearance's icon. */
    icon: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
    /** Whether a bold flag starts expanded. */
    defaultExpanded: PropTypes.bool,
    /** Whether the flag is open. Defaults to true; false closes it. */
    open: PropTypes.bool,
    /** Called with `(open, details)` when the flag asks to close. `open` is `false`, and `details` is ui-sdk's: `reason` is `close-press`, `escape-key`, `swipe`, `timeout` or, for an agent, `imperative`. The caller sets `open` to false. */
    onOpenChange: PropTypes.func,
    /** How long it stays before closing itself, in ms. `FLAG_AUTO_CLOSE_MS` by default; keep it at that or more so a slow reader is not cut off. */
    delay: PropTypes.number,
    /** Close itself after `delay`. Defaults to true for normal, information and success; warning and error never close themselves. */
    autohide: PropTypes.bool,
    /** Draws a 4 px countdown bar as the flag's top cap, emptying over `delay`, and steps the corners from 12 to 4. For a timed action such as Undo: the first action undoes, `onOpenChange` commits. The bar and the wait pause together. */
    timer: PropTypes.bool,
    /** Extra class on the flag surface. */
    className: PropTypes.string,
    /** Extra class on the header row that holds the title and timestamp. */
    headerClass: PropTypes.string,
    /** Extra class on the description container. */
    bodyClass: PropTypes.string,
    /** Small text beside the title, such as "11 mins ago". */
    timestamp: PropTypes.node,
    /** The sound token it plays as it lands, through the app's sound setting, or `false` for none. Unset, an `error` flag plays `error` and every other appearance plays `notify`. Pass `false` when a flag should stay quiet, such as during a session. */
    sound: PropTypes.oneOfType([PropTypes.string, PropTypes.oneOf([false])]),
    /** Hold reduced motion on or off for this flag. Unset, it follows its FlagGroup, then the person's setting. */
    reducedMotion: PropTypes.bool,
    /** Optional entrance stagger delay in ms when arriving as part of a burst. */
    staggerDelayMs: PropTypes.number,
    /** Called once the leaving flag's exit animation finishes and it unmounts. */
    onExited: PropTypes.func,
    /** Inline styles applied to the flag surface. */
    style: PropTypes.object,
};

/**
 * FlagGroup: where flags sit: top-right by default, fixed to the screen,
 * Popup/gap-screen 8 from its edges, stacking Popup/stack-flag 16 apart.
 * Accepts either `<Flag>` children or a `flags` queue list (`useFlagQueue`) with the group's `onDismiss`.
 */
export const FlagGroup = ({
    position = 'top-end', // 'top-start', 'top-center', 'top-end', 'middle-start', etc.
    containerPosition = 'fixed',
    className = '',
    reducedMotion,
    flags,
    onDismiss,
    finalFocus,
    children,
    'aria-label': label,
    ...props
}) => {
    const coordinator = useFlagGroupCoordinator(reducedMotion);
    const prevFlagsRef = useRef(flags ?? []);
    const [leavingFlags, setLeavingFlags] = useState([]);

    if (Array.isArray(flags)) {
        const prev = prevFlagsRef.current;
        if (prev !== flags) {
            const nextIds = new Set(flags.map((item) => item.id));
            const newlyRemoved = prev
                .map((item, index) => ({ item, index }))
                .filter(({ item }) => item?.id && !nextIds.has(item.id));
            prevFlagsRef.current = flags;
            if (newlyRemoved.length > 0) {
                setLeavingFlags((existing) => {
                    const seen = new Set(existing.map((entry) => entry.item.id));
                    const additions = newlyRemoved.filter(({ item }) => !seen.has(item.id));
                    return additions.length > 0 ? [...existing, ...additions] : existing;
                });
            }
        }
    }

    const renderQueueItems = () => {
        if (!Array.isArray(flags)) return children;
        const activeIds = new Set(flags.map((item) => item.id));
        const merged = flags.map((item) => ({ item, open: true }));
        const pending = leavingFlags
            .filter(({ item }) => !activeIds.has(item.id))
            .sort((a, b) => a.index - b.index);
        for (const entry of pending) {
            const insertAt = Math.min(entry.index, merged.length);
            merged.splice(insertAt, 0, { item: entry.item, open: false });
        }
        return merged.map(({ item, open }) => {
            const { id: flagId, children: description, description: altDescription, onDismiss: itemDismiss, ...rest } = item;
            return (
                <Flag
                    key={flagId}
                    id={flagId}
                    open={open}
                    onExited={() => {
                        setLeavingFlags((current) => current.filter((entry) => entry.item.id !== flagId));
                    }}
                    {...rest}
                    onOpenChange={(_open, details) => {
                        itemDismiss?.(flagId, details);
                        onDismiss?.(flagId, details);
                    }}
                >
                    {description ?? altDescription}
                </Flag>
            );
        });
    };

    return (
        <FlagStackContext.Provider value={coordinator}>
            <LayoutGroup id={coordinator.groupId}>
                <FlagRegion
                    position={position}
                    label={label}
                    // In the page's flow it is part of the page; over the page it is a landmark.
                    role={containerPosition === 'static' ? 'group' : undefined}
                    overPage={containerPosition === 'fixed'}
                    finalFocus={finalFocus}
                    data-position={position}
                    data-container-position={containerPosition}
                    className={`plus-flag-container ${className}`}
                    {...props}
                >
                    {renderQueueItems()}
                </FlagRegion>
            </LayoutGroup>
        </FlagStackContext.Provider>
    );
};

FlagGroup.propTypes = {
    /** Where the stack sits: `top-end` (default), `top-start`, `top-center`, `middle-*` or `bottom-*`. */
    position: PropTypes.string,
    /** `fixed` (default) holds the stack to the screen, above everything open; `absolute` or `static` to a parent. */
    containerPosition: PropTypes.string,
    /** Hold reduced motion on or off for every flag inside. Unset, flags follow the person's setting. */
    reducedMotion: PropTypes.bool,
    /** Optional visible flag items from `useFlagQueue`; dismissed items stay mounted for their exit before unmounting. */
    flags: PropTypes.arrayOf(PropTypes.shape({
        id: PropTypes.string.isRequired,
        title: PropTypes.node.isRequired,
    })),
    /** Called with `flag.id` and the flag's own `onOpenChange` details when an item in `flags` is dismissed or times out. */
    onDismiss: PropTypes.func,
    /** Where focus goes when the group leaves the page with focus inside it, and what holds the group stays. By itself it goes back to where it was before. Called with that element, or null if it is gone or can't take focus; return an element to send focus there instead, or nothing to leave it. */
    finalFocus: PropTypes.func,
    /** Names the group for assistive tech. `Notifications` by default; give each its own when a page has two. */
    'aria-label': PropTypes.string,
    className: PropTypes.string,
    children: PropTypes.node
};

export default Flag;
