import React from 'react';
import PropTypes from 'prop-types';
import { Button, DynamicTable, Modal } from '@/components';
import { typeStyle } from '../lib/type-style.js';

/*
 * Teaching-page pictures made of the PLUS parts themselves, for the scenes whose
 * lesson needs no drawn path. Each takes the values its scene animates.
 */

const NOOP = () => {};
/** The dialog is drawn at half size, so a whole Modal reads inside a tile. */
const MODAL_ZOOM = 0.5;

const SESSIONS = [['1', 'Fractions, Monday 4 PM'], ['2', 'Ratios, Tuesday 3 PM'], ['3', 'Decimals, Friday 4 PM']];

const Table = ({ label, head, rows }) => (
  <DynamicTable
    label={label}
    head={{ cells: [{ key: 'name', content: head }] }}
    rows={rows.map(([key, content]) => ({ key, cells: [{ key: 'name', content }] }))}
  />
);
Table.propTypes = { label: PropTypes.string, head: PropTypes.string, rows: PropTypes.array };

/** Lifts the page minimum width, so a table fits a tile. */
// docs-literal: a zero width has no token
const FIT = { inlineSize: '100%', '--content-min-width': '0px' };

/** A dialog over a page: `m` its opacity, `s` its scale, `d` the Blanket's, `x` a sideways kick in drawing units. */
export const RealModal = ({ m = 1, s = 1, d = 1, x = 0, title, action }) => (
  <div style={{ position: 'relative', alignSelf: 'stretch', inlineSize: '100%', display: 'grid', placeItems: 'center', overflow: 'hidden', borderRadius: 'var(--radius-md)' }}>
    <div style={FIT}>
      <Table label="Sessions" head="Session" rows={SESSIONS} />
    </div>
    <div style={{ position: 'absolute', inset: 0, background: 'var(--ds-blanket)', opacity: d }} />
    <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', opacity: m, transform: `translateX(${x * 2}px) scale(${s})` }}>
      {/* The picture brings its own Blanket; the one above is the only one, so it can fade on its own. */}
      <div style={{ ...FIT, zoom: MODAL_ZOOM, inlineSize: 'max-content', '--ds-blanket': 'transparent' }}>
        <Modal inline="static" blanket={false} open width="4-col" title={title} onOpenChange={NOOP} footer={<Button appearance="primary" onClick={NOOP}>{action}</Button>}>
          Thursday, 4:00 to 5:00 PM
        </Modal>
      </div>
    </div>
  </div>
);
RealModal.propTypes = { m: PropTypes.number, s: PropTypes.number, d: PropTypes.number, x: PropTypes.number, title: PropTypes.string, action: PropTypes.string };

/** One list leaving (`a`) and another arriving (`b`) in the same place. */
export const RealFade = ({ a, b }) => (
  <div style={{ ...FIT, display: 'grid' }}>
    <div style={{ gridArea: '1 / 1', opacity: a }}>
      <Table label="Students" head="Student" rows={[['a', 'Ava Thompson'], ['l', 'Leo Park'], ['m', 'Maya Ortiz']]} />
    </div>
    <div style={{ gridArea: '1 / 1', opacity: b }}>
      <Table label="Sessions" head="Session" rows={SESSIONS} />
    </div>
  </div>
);
RealFade.propTypes = { a: PropTypes.number, b: PropTypes.number };

/** A highlight around one name, `h` from none to full. */
export const RealAttention = ({ h }) => (
  <div style={FIT}>
    <Table
      label="Students"
      head="Student"
      rows={[
        ['a', 'Ava Thompson'],
        ['l', (
          <span key="l" style={{ position: 'relative' }}>
            Leo Park
            <span
              style={{
                position: 'absolute',
                inset: 'calc(-1 * var(--stack-sm))',
                border: 'var(--border-width-selected) solid var(--ds-border-brand)',
                borderRadius: 'var(--radius-sm)',
                opacity: h,
              }}
            />
          </span>
        )],
        ['m', 'Maya Ortiz'],
      ]}
    />
  </div>
);
RealAttention.propTypes = { h: PropTypes.number };
