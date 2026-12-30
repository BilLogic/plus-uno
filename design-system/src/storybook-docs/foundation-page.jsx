import React, { useEffect, useState } from 'react';
import { typeStyle } from './lib/type-style.js';

/**
 * The Foundation docs scaffold: the chrome every Foundations page shares, so a
 * page file holds only its content. A page is, in order, a hero, a contents
 * list, its sections (Overview first, Related last) and Accessibility.
 * Every block styles itself with `--ds-*` and component tokens, so a page follows the toolbar's Color mode and Contrast switches.
 */

const SECTION_ATTR = 'data-foundation-section';

const linkStyle = { ...typeStyle('body-default'), color: 'var(--ds-link)', textDecoration: 'underline' };

/**
 * Kind label, title and one-line summary. The title is the page's one `h1`,
 * so a page does not also render `<Title />`. `kind` names the page's layer;
 * it reads "Foundation" unless the page says otherwise.
 */
export const FoundationHero = ({ title, summary, kind = 'Foundation' }) => (
    <header className="sb-docs-header">
        <span style={{ ...typeStyle('heading-xxs'), color: 'var(--ds-text-subtle)' }}>{kind}</span>
        <h1 style={{ margin: 0, ...typeStyle('heading-xl'), color: 'var(--ds-text)' }}>{title}</h1>
        <div style={{ margin: 0, ...typeStyle('body-lg'), color: 'var(--ds-text-subtle)', maxWidth: '64ch' }}>{summary}</div>
    </header>
);

/**
 * "Contents": one link per section of the page, read from the sections
 * themselves so the list can never fall behind them.
 */
export const FoundationContents = () => {
    const [items, setItems] = useState([]);
    useEffect(() => {
        setItems(
            [...document.querySelectorAll(`[${SECTION_ATTR}]`)].map((el) => ({
                id: el.id,
                title: el.getAttribute(SECTION_ATTR),
            })),
        );
    }, []);
    return (
        <nav aria-label="Contents">
            <h2 style={{ margin: 0, marginBlockEnd: 'var(--stack-md)', ...typeStyle('heading-xs'), color: 'var(--ds-text)' }}>
                Contents
            </h2>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', gap: 'var(--stack-md) var(--inline-xl)' }}>
                {items.map((item) => (
                    <li key={item.id} style={{ margin: 0 }}>
                        <a href={`#${item.id}`} style={linkStyle}>{item.title}</a>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

const slug = (title) => title.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** One section of a Foundation page: an anchored `h2` over its content. */
export const FoundationSection = ({ title, id = slug(title), children }) => (
    <section
        id={`foundation-${id}`}
        className="sb-docs-section"
        {...{ [SECTION_ATTR]: title }}
    >
        <h2 style={{ margin: 0, ...typeStyle('heading-lg'), color: 'var(--ds-text)' }}>{title}</h2>
        {children}
    </section>
);

/** A sub-heading inside a section. */
export const FoundationSubsection = ({ title, children }) => (
    <div className="sb-docs-subsection">
        <h3 style={{ margin: 0, ...typeStyle('heading-md'), color: 'var(--ds-text)' }}>{title}</h3>
        {children}
    </div>
);

/** Related pages, last on the page. Each item is `{ title, description, href }`. */
export const FoundationRelated = ({ items }) => (
    <ul
        style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, var(--card-min-width-sm)), 1fr))',
            gap: 'var(--grid-gutter)',
        }}
    >
        {items.map((item) => (
            <li key={item.title} style={{ margin: 0 }}>
                <a
                    href={item.href}
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'var(--card-stack-sm)',
                        height: '100%',
                        boxSizing: 'border-box',
                        padding: 'var(--card-pad)',
                        borderRadius: 'var(--card-radius)',
                        background: 'var(--ds-surface-raised)',
                        boxShadow: 'var(--ds-shadow-raised)',
                        color: 'var(--ds-text)',
                        textDecoration: 'none',
                    }}
                >
                    <span style={{ ...typeStyle('heading-xs') }}>{item.title}</span>
                    <span style={{ ...typeStyle('body-default'), color: 'var(--ds-text-subtle)' }}>{item.description}</span>
                </a>
            </li>
        ))}
    </ul>
);

/** A specimen frame: examples drawn from live tokens on the sunken ground. */
export const FoundationExample = ({ caption, children }) => (
    <figure style={{ margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)' }}>
        <div
            style={{
                padding: 'var(--card-pad)',
                borderRadius: 'var(--card-radius)',
                background: 'var(--ds-surface-sunken)',
                color: 'var(--ds-text)',
                ...typeStyle('body-default'),
            }}
        >
            {children}
        </div>
        {caption && <figcaption style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)' }}>{caption}</figcaption>}
    </figure>
);

/** Prose with paragraph rhythm, for sections written as sentences. */
export const FoundationProse = ({ children }) => (
    <div className="sb-docs-measure" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-md)', ...typeStyle('body-default'), color: 'var(--ds-text)' }}>
        {children}
    </div>
);

/**
 * A row of token swatches. Each item is `{ token, label?, text? }`: the swatch
 * fills with the token as the page resolves it, and `text` names the
 * foreground token drawn on it. Nothing here restates a value by hand.
 */
export const TokenSwatches = ({ items, min = 'var(--card-min-width-sm)' }) => (
    <ul
        style={{
            margin: 0,
            padding: 0,
            listStyle: 'none',
            display: 'grid',
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${min}), 1fr))`,
            gap: 'var(--stack-md)',
        }}
    >
        {items.map((item) => (
            <li key={item.token} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--stack-sm)' }}>
                <span
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        minHeight: 'var(--control-md)',
                        borderRadius: 'var(--radius-lg)',
                        background: `var(${item.token})`,
                        color: item.text ? `var(${item.text})` : 'var(--ds-text)',
                        ...typeStyle('body-default'),
                        boxShadow: 'inset 0 0 0 var(--border-width-default) var(--ds-border)',
                    }}
                >
                    {item.sample ?? 'Aa'}
                </span>
                <span style={{ ...typeStyle('body-sm'), color: 'var(--ds-text-subtle)', wordBreak: 'break-word' }}>
                    {item.label ?? item.token}
                </span>
            </li>
        ))}
    </ul>
);

/**
 * A link to another page in this Storybook, by its id: a docs page by default,
 * or a story when `story` names one (a page with no docs entry).
 */
export const DocsLink = ({ id, story, children }) => (
    <a
        href={story ? `?path=/story/${id}--${story}` : `?path=/docs/${id}--docs`}
        style={{ color: 'var(--ds-link)', textDecoration: 'underline' }}
    >
        {children}
    </a>
);
