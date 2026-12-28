import React, { useId, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { usePart, usePrimitive } from '@ui-sdk/react/primitive';
import IconButton from '@/components/buttons/IconButton';
import { useDisabled } from '@/lib/disabled';
import VisuallyHidden from '../../utilities/VisuallyHidden';
import { canvas, curve, entering, leaving } from './canvasBehavior';
import './Canvas.scss';

const Node = ({ value, label, readOnly, describedBy }) => usePart(canvas, 'node', { value }, {
    className: 'plus-canvas__node',
    role: 'group',
    'aria-label': label,
    'aria-roledescription': 'node',
    'aria-describedby': describedBy,
    render: <div />,
    children: (
        <>
            <span className="plus-canvas__label">{label}</span>
            {!readOnly && <Port value={value} />}
        </>
    ),
});

Node.propTypes = {
    value: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    readOnly: PropTypes.bool.isRequired,
    describedBy: PropTypes.string.isRequired,
};

// Dragged to another node to draw a line. From the keyboard, C on the node does the same.
const Port = ({ value }) => usePart(canvas, 'port', { value }, { className: 'plus-canvas__port', 'aria-hidden': true, render: <span /> });

Port.propTypes = {
    value: PropTypes.string.isRequired,
};

const Draft = () => usePart(canvas, 'draft', {}, { className: 'plus-canvas__edge plus-canvas__edge--draft', render: <path /> });

/**
 * Canvas: labeled nodes people arrange and join, on a surface that pans and zooms.
 */
const Canvas = ({
    label,
    nodes,
    defaultNodes,
    onNodesChange,
    edges,
    defaultEdges = [],
    onEdgesChange,
    readOnly: readOnlyProp = false,
    className = '',
    ...props
}) => {
    const [readOnly, groupRef] = useDisabled(readOnlyProp);
    const [ownNodes, setOwnNodes] = useState(() => defaultNodes ?? []);
    const [ownEdges, setOwnEdges] = useState(defaultEdges);
    const currentNodes = nodes ?? ownNodes;
    const currentEdges = edges ?? ownEdges;
    const keysId = useId();

    const positions = useMemo(() => Object.fromEntries(currentNodes.map(({ id, x, y }) => [id, { x, y }])), [currentNodes]);
    const labels = useMemo(() => Object.fromEntries(currentNodes.map((node) => [node.id, node.label])), [currentNodes]);

    const handle = usePrimitive(canvas, {
        positions,
        labels,
        edges: currentEdges,
        readOnly,
        onPositionsChange: (next, details) => {
            const moved = currentNodes.map((node) => ({ ...node, ...next[node.id] }));
            onNodesChange?.(moved, details);
            if (!details.canceled && nodes === undefined) setOwnNodes(moved);
        },
        onEdgesChange: (next, details) => {
            onEdgesChange?.(next, details);
            if (!details.canceled && edges === undefined) setOwnEdges(next);
        },
    });
    const { api } = handle;

    const world = (
        <World>
            <svg className="plus-canvas__edges" aria-hidden="true">
                {currentEdges.filter(({ from, to }) => positions[from] && positions[to]).map(({ from, to }) => (
                    <path key={`${from}-${to}`} className="plus-canvas__edge" d={curve(leaving(positions[from]), entering(positions[to]))} />
                ))}
                <Draft />
            </svg>
            {currentNodes.map((node) => (
                <Node key={node.id} value={node.id} label={node.label} readOnly={readOnly} describedBy={keysId} />
            ))}
        </World>
    );

    const surface = usePart(handle, 'root', {}, {
        ref: groupRef,
        className: 'plus-canvas__surface',
        role: 'group',
        'aria-label': label,
        tabIndex: 0,
        render: <div />,
        children: world,
    });

    // The lines are drawn, so a screen reader gets them as a list.
    const lines = currentEdges.filter(({ from, to }) => labels[from] && labels[to]);

    return (
        <div className={['plus-canvas', className].filter(Boolean).join(' ')} {...props}>
            {surface}
            <div className="plus-canvas__tools">
                <IconButton icon="minus" label="Zoom out" appearance="subtle" spacing="compact" onClick={() => api.viewport.zoomBy(0.8)} />
                <IconButton icon="plus" label="Zoom in" appearance="subtle" spacing="compact" onClick={() => api.viewport.zoomBy(1.25)} />
                <IconButton icon="expand" label="Fit to view" appearance="subtle" spacing="compact" onClick={() => api.fit()} />
            </div>
            <VisuallyHidden id={keysId}>
                Alt and an arrow key move the node. Arrows alone go between nodes. C starts a line, arrows pick where it ends, Enter draws it.
            </VisuallyHidden>
            <VisuallyHidden>
                <ul aria-label={`Lines in ${label}`}>
                    {lines.map(({ from, to }) => <li key={`${from}-${to}`}>{`${labels[from]} to ${labels[to]}`}</li>)}
                </ul>
            </VisuallyHidden>
        </div>
    );
};

const World = ({ children }) => usePart(canvas, 'world', {}, { className: 'plus-canvas__world', render: <div />, children });

World.propTypes = {
    children: PropTypes.node,
};

const nodeShape = PropTypes.shape({
    /** Unique string of the node. */
    id: PropTypes.string.isRequired,
    /** Name shown in the node. */
    label: PropTypes.string.isRequired,
    /** Pixels from the left of the canvas. */
    x: PropTypes.number.isRequired,
    /** Pixels from the top of the canvas. */
    y: PropTypes.number.isRequired,
});

const edgeShape = PropTypes.shape({ from: PropTypes.string.isRequired, to: PropTypes.string.isRequired });

Canvas.propTypes = {
    /** Accessible name of the surface. */
    label: PropTypes.string.isRequired,
    /** Controlled nodes. */
    nodes: PropTypes.arrayOf(nodeShape),
    /** First nodes when uncontrolled. */
    defaultNodes: PropTypes.arrayOf(nodeShape),
    /** Called with `(nodes, details)` when a node moves. */
    onNodesChange: PropTypes.func,
    /** Controlled lines, each from one node to another. */
    edges: PropTypes.arrayOf(edgeShape),
    /** First lines when uncontrolled. */
    defaultEdges: PropTypes.arrayOf(edgeShape),
    /** Called with `(edges, details)` when a line is drawn or removed. */
    onEdgesChange: PropTypes.func,
    /** The canvas can be panned and zoomed, not changed. */
    readOnly: PropTypes.bool,
    /** Additional class name on the wrapper. */
    className: PropTypes.string,
};

export default Canvas;
