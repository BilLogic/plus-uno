import React from 'react';

import { Button, CountTag, Tabs, TextField, Card, Frame, Icon } from '@/components';

/**
 * Known-bad screens for the redline check (`npm run redline`). Each story
 * reproduces a screen the team redlined by hand, defects included, so the
 * check can be seen to fail on it. Not docs: the sidebar leaves these out.
 *
 * The off-scale heights below are the defect being reproduced, which is why
 * they are literals: no token holds 30, 38 or 58.
 */
export default {
    title: 'Get started/Redline fixtures',
    tags: ['!dev', '!autodocs'],
};

const BEFORE_REDESIGN = `
.redline-fixture-reflection,
.redline-fixture-reflection .redline-fixture-question,
.redline-fixture-reflection .redline-fixture-row,
.redline-fixture-reflection .plus-text-field {
    display: flex;
    gap: var(--card-stack-lg);
}
.redline-fixture-reflection,
.redline-fixture-reflection .redline-fixture-question,
.redline-fixture-reflection .plus-text-field {
    flex-direction: column;
}
.redline-fixture-reflection .redline-fixture-row { flex-direction: row; align-items: flex-start; }
.redline-fixture-reflection .plus-field { height: 38px; min-height: 0; } /* docs-literal: the off-scale field height this fixture reproduces */
.redline-fixture-reflection .redline-fixture-row .plus-btn { height: 30px; min-height: 0; } /* docs-literal: the off-scale button height this fixture reproduces */
.redline-fixture-reflection .redline-fixture-row .redline-fixture-tall { height: 58px; } /* docs-literal: the off-scale tall button this fixture reproduces */
`;

/**
 * The session reflection form before its redesign: 30, 38 and 58 px controls,
 * the same 12 px gap between questions as inside them, and two filled buttons.
 */
export const ReflectionBeforeRedesign = () => (
    <div className="redline-fixture-reflection" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <style>{BEFORE_REDESIGN}</style>
        <div className="redline-fixture-question">
            <TextField label="How did the session go?" placeholder="A sentence or two" />
            <TextField label="What will you try next time?" placeholder="One thing to try" />
        </div>
        <div className="redline-fixture-question">
            <div className="redline-fixture-row">
                <TextField label="Goal for next session" placeholder="Add a goal" />
                <Button text="Add" />
            </div>
            <TextField label="Support you need" placeholder="Optional" />
        </div>
        <div className="redline-fixture-row">
            <Button appearance="primary" text="Save draft" />
            <Button appearance="primary" text="Submit reflection" className="redline-fixture-tall" />
        </div>
    </div>
);

ReflectionBeforeRedesign.parameters = {
    redline: {
        accept: [
            {
                rule: 'corner-radius',
                selector: 'div.redline-fixture-reflection > div.redline-fixture-row > button.plus-btn.plus-btn--primary',
                label: 'Submit reflection',
                reason: 'Tall 58 px fixture button intentionally keeps default button radius so the fixture isolates the control-height defect.',
            },
        ],
    },
};

const TOOLBAR_ROW = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--card-stack-lg)' };

/**
 * A tab that counts its absences in a Count tag, and a toolbar under it that
 * says the same count in a sentence: one fact, two homes.
 */
export const CountRepeatedInToolbar = () => (
    <div className="redline-fixture-repeat" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <Tabs aria-label="Absences" defaultValue="unexcused">
            <Tabs.Tab value="unexcused">Unexcused <CountTag value={12} /></Tabs.Tab>
            <Tabs.Tab value="excused">Excused</Tabs.Tab>
        </Tabs>
        <div style={TOOLBAR_ROW}>
            <p style={{ margin: 0 }}>12 unexcused absences</p>
            <Button text="Export" />
        </div>
    </div>
);

/** The same screen with the count in its one home: the tab. The toolbar keeps the action. */
export const CountOnce = () => (
    <div className="redline-fixture-repeat" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <Tabs aria-label="Absences" defaultValue="unexcused">
            <Tabs.Tab value="unexcused">Unexcused <CountTag value={12} /></Tabs.Tab>
            <Tabs.Tab value="excused">Excused</Tabs.Tab>
        </Tabs>
        <div style={TOOLBAR_ROW}>
            <Button text="Export" />
        </div>
    </div>
);

const CRAFT_BREAKS = `
.redline-fixture-craft { display: flex; flex-direction: column; gap: var(--page-stack-md); }
.redline-fixture-craft .redline-fixture-heading { margin: 0 0 0 0; }
.redline-fixture-craft .redline-fixture-list { display: flex; flex-direction: column; gap: 16px; margin: 0; padding: 0; list-style: none; } /* docs-literal: items farther apart than the heading */
.redline-fixture-craft .redline-fixture-truncating .plus-container-card-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } /* docs-literal: a Card title that truncates */
.redline-fixture-craft .redline-fixture-proportional .plus-count.plus-count { font-variant-numeric: normal; }
`;

/**
 * One screen that breaks each rule the gate holds, once: a Card inside a Card,
 * two raised Cards, a Count tag in proportional figures, a Card title that
 * ends in an ellipsis, a heading closer to its list than the list's own
 * items, two selected items in one navigation, and a page wider than its
 * Frame. The gate run leaves the fixtures out; only the check's own tests measure this one.
 */
export const CraftBreaks = () => (
    <div className="redline-fixture-craft" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <style>{CRAFT_BREAKS}</style>
        <Card surface="raised" title="Outer">
            <Card surface="raised" title="Inner">Nested</Card>
        </Card>
        <div className="redline-fixture-proportional">
            <CountTag value={12} />
        </div>
        <div className="redline-fixture-truncating" style={{ width: 160 }}>
            <Card title="A very long Card title that cannot fit its line">Body</Card>
        </div>
        <div>
            <h3 className="redline-fixture-heading">Today</h3>
            <ul className="redline-fixture-list">
                <li>First</li>
                <li>Second</li>
                <li>Third</li>
            </ul>
        </div>
        <nav aria-label="Fixture navigation">
            <a href="#one" aria-current="page">One</a>
            <a href="#two" aria-current="page">Two</a>
        </nav>
        <Frame surfaceDirect>
            <div style={{ width: 'calc(var(--content-max-width) * 2)' }}>Wider than its page</div>
        </Frame>
    </div>
);

const AXIS_BREAKS = `
.redline-fixture-axes { display: flex; flex-direction: column; gap: var(--page-stack-md); }
.redline-fixture-axes .redline-fixture-todo { display: flex; flex-direction: column; gap: var(--stack-sm); margin: 0; padding: 0; }
.redline-fixture-axes .redline-fixture-todo-row { display: flex; align-items: center; gap: var(--inline-md); }
.redline-fixture-axes .redline-fixture-todo-lead { display: flex; align-items: center; justify-content: center; inline-size: 32px; block-size: 32px; flex: none; } /* docs-literal: the 32 leading box the To do rows share */
.redline-fixture-axes .redline-fixture-todo-lead--wide { inline-size: 36px; block-size: 36px; } /* docs-literal: the 36 box that puts the ring 2 off the icon axis and the row 4 taller */
.redline-fixture-axes .redline-fixture-todo-title { flex: 1; font-weight: var(--type-weight-medium); }
.redline-fixture-axes .redline-fixture-todo-title--regular { font-weight: var(--type-weight-regular); }
.redline-fixture-axes .redline-fixture-days { display: grid; grid-template-columns: repeat(5, auto); justify-content: start; gap: var(--inline-sm); }
.redline-fixture-axes .redline-fixture-day { display: flex; flex-direction: column; align-items: center; padding: 6px 4px; background-color: var(--ds-background-neutral); border-radius: var(--radius-md); text-align: center; } /* docs-literal: the 6px 4px padding Next 5 days tiles had: side smaller than top, text 4 from the edge */
.redline-fixture-axes .redline-fixture-day--narrow { inline-size: 50px; } /* docs-literal: a tile width that wraps its time */
.redline-fixture-axes .redline-fixture-day--wide { inline-size: 64px; } /* docs-literal: a tile width that does not */
.redline-fixture-axes .redline-fixture-header { display: grid; grid-template-columns: 1fr auto; align-items: start; gap: var(--inline-md); }
.redline-fixture-axes .redline-fixture-header-title { margin: 0; }
.redline-fixture-axes .redline-fixture-header-action { margin-block-start: 6px; } /* docs-literal: the action sits 6 off the title's center line, in its own block */
`;

const TODO_ROWS = [
    { id: 'plan', title: 'Plan the next session', wide: false },
    { id: 'notes', title: 'Write session notes', wide: false },
    { id: 'goals', title: 'Review goals', wide: false },
    { id: 'certified', title: 'Certified', wide: true },
];

const DAYS = [
    { day: 'Mon', time: '3:30 PM', narrow: true },
    { day: 'Tue', time: '4:00 PM', narrow: false },
    { day: 'Wed', time: '3:30 PM', narrow: true },
    { day: 'Thu', time: '4:00 PM', narrow: false },
    { day: 'Fri', time: '3:30 PM', narrow: true },
];

/**
 * One screen that breaks each rule that measures a list, a tile set and a
 * header, once: a To do list whose last row has a 36 leading box (ring and
 * title off the list's axes, a taller row, a title at 400 among titles at 500),
 * five day tiles of two widths with 6px 4px padding and a time that wraps in
 * some, and a Card header whose action sits 6 below its title's center. The
 * gate run leaves the fixtures out; only the check's own tests measure this one.
 */
export const AxisBreaks = () => (
    <div className="redline-fixture-axes" style={{ maxWidth: 'var(--content-width)', padding: 'var(--page-pad)' }}>
        <style>{AXIS_BREAKS}</style>
        <div role="list" className="redline-fixture-todo">
            {TODO_ROWS.map((row) => (
                <div key={row.id} role="listitem" className="redline-fixture-todo-row">
                    <span className={`redline-fixture-todo-lead${row.wide ? ' redline-fixture-todo-lead--wide' : ''}`}>
                        <Icon name="circle-check" iconStyle="solid" />
                    </span>
                    <span className={`redline-fixture-todo-title${row.wide ? ' redline-fixture-todo-title--regular' : ''}`}>{row.title}</span>
                    <Button text="Open" />
                </div>
            ))}
        </div>
        <div className="redline-fixture-days">
            {DAYS.map((d) => (
                <div key={d.day} className={`redline-fixture-day ${d.narrow ? 'redline-fixture-day--narrow' : 'redline-fixture-day--wide'}`}>
                    <span>{d.time}</span>
                    <span>Session</span>
                </div>
            ))}
        </div>
        <Card>
            <div className="redline-fixture-header">
                <h2 className="redline-fixture-header-title">Next session</h2>
                <div className="redline-fixture-header-action">
                    <Button text="Open session" />
                </div>
            </div>
        </Card>
    </div>
);
