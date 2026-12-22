import React, { useEffect, useState } from 'react';
import { Icon, SegmentedControl } from '@/components';
import { DocsTable, DoDontCard } from '@/storybook-docs/ds-docs-layout.jsx';
import { usePageContrast } from '@/storybook-docs/lib/use-page-contrast.js';
import { typeStyle } from './lib/type-style.js';

/**
 * Building blocks for the Foundations docs pages: token tables whose values are
 * read from the page, Do and Don't pairs, and a light and dark comparison.
 *
 * Every block styles itself with `--ds-*` and component tokens, so a page built
 * from them follows the toolbar's Color mode and Contrast switches.
 */

const MODE_ATTRIBUTES = ['data-color-mode', 'data-contrast-mode'];

/** Reads a custom property as the page resolves it now. */
const readVar = (name) => {
    if (typeof document === 'undefined') return '';
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
};

/**
 * The resolved value of each named token, read again whenever <html> changes
 * color or contrast mode, so a table never restates a value by hand.
 */
export const useTokenValues = (names) => {
    const key = names.join('|');
    const read = () => Object.fromEntries(names.map((n) => [n, readVar(n)]));
    const [values, setValues] = useState(read);
    useEffect(() => {
        const refresh = () => setValues(read());
        refresh();
        const observer = new MutationObserver(refresh);
        observer.observe(document.documentElement, { attributes: true, attributeFilter: MODE_ATTRIBUTES });
        return () => observer.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);
    return values;
};

/** `16px` reads as `16`; anything else is shown as the page resolves it. */
const plain = (value) => (/^-?\d+(\.\d+)?px$/.test(value) ? value.replace(/px$/, '') : value);

const codeStyle = { font: 'var(--code-default)', color: 'var(--ds-text)', wordBreak: 'break-word' };

/** Inline code for JSX prose: `<C>--card-pad</C>`. */
export const C = ({ children }) => <code style={codeStyle}>{children}</code>;

/**
 * A reference table of tokens. Each row names the code token, and optionally
 * its Figma variable, a fixed value (for values that change with the screen),
 * and what it is for. A row with no `value` shows the value the page resolves.
 *
 * @param {{ token: string, figma?: string, value?: React.ReactNode, use?: React.ReactNode }[]} rows
 * @param {boolean} [swatch] draw a swatch of each token's color
 * @param {string} [valueHeader]
 * @param {boolean} [showFigma] show the Figma column when rows name one
 */
export const TokenTable = ({ rows, swatch = false, valueHeader = 'Value', showFigma = true }) => {
    const values = useTokenValues(rows.filter((r) => r.value === undefined).map((r) => r.token));
    const hasUse = rows.some((r) => r.use);
    const hasFigma = showFigma && rows.some((r) => r.figma);
    // The same column widths in every token table, set by which columns it has,
    // so a page of tables reads down one line instead of zigzagging between them.
    const widths = {
        'token,value': [40, 60],
        'token,figma,value': [35, 25, 40],
        'token,value,use': [40, 25, 35],
        'token,figma,value,use': [30, 20, 20, 30],
    }[['token', hasFigma && 'figma', 'value', hasUse && 'use'].filter(Boolean).join(',')];
    return (
        <DocsTable className="sb-ds-token-table">
            <colgroup>
                {widths.map((w, i) => <col key={i} style={{ width: `${w}%` }} />)}
            </colgroup>
            <thead>
                <tr>
                    <th scope="col">Token</th>
                    {hasFigma && <th scope="col">Figma</th>}
                    <th scope="col">{valueHeader}</th>
                    {hasUse && <th scope="col">Use</th>}
                </tr>
            </thead>
            <tbody>
                {rows.map((r) => (
                    <tr key={r.token}>
                        <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--inline-md)' }}>
                                {swatch && (
                                    <span
                                        aria-hidden="true"
                                        style={{
                                            width: 'var(--icon-lg)',
                                            height: 'var(--icon-lg)',
                                            flexShrink: 0,
                                            borderRadius: 'var(--radius-md)',
                                            background: `var(${r.token})`,
                                            boxShadow: 'inset 0 0 0 var(--border-width-default) var(--ds-border)',
                                        }}
                                    />
                                )}
                                <C>{r.token}</C>
                            </span>
                        </td>
                        {hasFigma && <td>{r.figma ? <C>{r.figma}</C> : '—'}</td>}
                        <td><C>{r.value !== undefined ? r.value : plain(values[r.token]) || '—'}</C></td>
                        {hasUse && <td>{r.use}</td>}
                    </tr>
                ))}
            </tbody>
        </DocsTable>
    );
};

/** A plain comparison table: `head` is the header row, `rows` the body. */
export const RefTable = ({ head, rows }) => (
    <DocsTable>
        <thead>
            <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
            {rows.map((row, i) => (
                <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
            ))}
        </tbody>
    </DocsTable>
);

/**
 * The Do half of a pair: a live example over its caption.
 * `code` is the example's source, folded behind Show code; leave it out only for a pair that is prose about a value, not a use of one.
 */
export const Do = ({ caption, code, children }) => <DoDontCard tone="do" caption={caption} code={code}>{children}</DoDontCard>;

/** The Don't half of a pair; `code` works as on `Do`. */
export const Dont = ({ caption, code, children }) => <DoDontCard tone="dont" caption={caption} code={code}>{children}</DoDontCard>;

/** A Do and its Don't side by side, on the same topic. */
export const DoDont = ({ children }) => (
    <div
        className="sb-ds-dodont-pair"
        style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(max(min(100%, var(--card-min-width-md)), calc((100% - var(--section-stack-lg)) / 2)), 1fr))',
            gap: 'var(--section-stack-lg)',
            alignItems: 'stretch',
        }}
    >
        {children}
    </div>
);

const MODES = [
    { id: 'both', label: 'Light and dark' },
    { id: 'light', label: 'Light' },
    { id: 'dark', label: 'Dark' },
];

/**
 * Draws its children in light and dark at once, or in one of them, whatever
 * the toolbar is set to. Each pane sets `data-color-mode` on itself, and the
 * generated tokens key off that attribute on any element, so the pane reads
 * its own mode's values. The page's contrast setting carries into both panes.
 * `stacked` puts the panes one above the other at full width, for a figure too wide to halve.
 * It is drawn as the Shadow ramp figures are: one neutral panel, the mode switch at the end of
 * its top row, and no Canvas frame around it (`data-docs-stage`).
 */
export const ModeCompare = ({ children, initial = 'both', stacked = false }) => {
    const [mode, setMode] = useState(initial);
    const contrast = usePageContrast();
    const panes = mode === 'both' ? ['light', 'dark'] : [mode];
    return (
        <div
            data-docs-stage=""
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--stack-lg)',
                boxSizing: 'border-box',
                width: '100%',
                padding: 'var(--card-pad)',
                borderRadius: 'var(--card-radius)',
                background: 'var(--ds-background-neutral)',
                color: 'var(--ds-text)',
            }}
        >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 'var(--inline-md)' }}>
                <SegmentedControl
                    label="Color mode for these examples"
                    spacing="compact"
                    value={mode}
                    onValueChange={setMode}
                    options={MODES.map((m) => ({ value: m.id, label: m.label }))}
                />
            </div>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: stacked ? '1fr' : 'repeat(auto-fit, minmax(min(100%, var(--card-min-width-sm)), 1fr))',
                    gap: 'var(--grid-gutter)',
                }}
            >
                {panes.map((p) => (
                    <div
                        key={p}
                        data-color-mode={p}
                        {...(contrast ? { 'data-contrast-mode': contrast } : {})}
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 'var(--stack-md)',
                            padding: 'var(--card-pad)',
                            borderRadius: 'var(--card-radius)',
                            background: 'var(--ds-surface-sunken)',
                            color: 'var(--ds-text)',
                            ...typeStyle('body-default'),
                        }}
                    >
                        <span style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>
                            {p === 'light' ? 'Light' : 'Dark'}
                        </span>
                        {typeof children === 'function' ? children(p) : children}
                    </div>
                ))}
            </div>
        </div>
    );
};

/**
 * A rule or note set apart from the prose. Neutral: a sunken surface and no
 * status color, because a rule is not a status. Use a Banner only for status.
 */
export const Callout = ({ title, children }) => (
    <aside
        style={{
            padding: 'var(--card-pad)',
            borderRadius: 'var(--card-radius)',
            background: 'var(--ds-surface-sunken)',
            color: 'var(--ds-text)',
            ...typeStyle('body-default'),
        }}
    >
        {title && <strong style={{ display: 'block', marginBottom: 'var(--stack-sm)', fontWeight: 'var(--type-weight-medium)' }}>{title}</strong>}
        {children}
    </aside>
);

/**
 * The focus ring as the app draws it: an outline in `--ds-border-focused`,
 * `--border-width-focused` wide, offset by `--focus-ring-width`. Every ring demo on
 * the Foundations pages goes through this block, so they draw one ring.
 */
export const RingDemo = ({ children, style }) => (
    <span
        style={{
            display: 'inline-flex',
            outline: 'var(--border-width-focused) solid var(--ds-border-focused)',
            outlineOffset: 'var(--focus-ring-width)',
            ...style,
        }}
    >
        {children}
    </span>
);

/**
 * A Font Awesome Free glyph at a documented plain size (12 or 16). `family`
 * prefixes the name (`fa-regular`); `size` passes straight to Icon.
 */
export const Glyph = ({ name, family, size = 16 }) => (
    <Icon name={family ? `${family} fa-${name}` : name} size={size} color="default" />
);
