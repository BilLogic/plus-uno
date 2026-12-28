// Stands in for dataviz/PlusChart in a build without charts: a labelled box at the chart's height.
import React, { forwardRef } from 'react';

export const escapeCategory = (category) => String(category);

const PlusChart = forwardRef(function PlusChart({ options, containerProps }, ref) {
    const height = containerProps?.style?.height ?? options?.chart?.height ?? 400;
    const small = typeof height === 'number' && height < 80;
    const title = options?.title?.text;
    const label = 'Chart left out of this copy';
    return (
        <div
            ref={ref}
            {...containerProps}
            role="img"
            aria-label={title ? `${label}: ${title}` : label}
            data-chart-placeholder=""
            style={{
                width: '100%',
                ...containerProps?.style,
                height,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                textAlign: 'center',
                border: '1px dashed var(--ds-border)',
                color: 'var(--ds-text-subtle, currentColor)',
                font: 'var(--body-sm, 12px sans-serif)',
            }}
        >
            {!small && title ? <strong>{title}</strong> : null}
            <span>{small ? 'No chart' : label}</span>
        </div>
    );
});

export default PlusChart;
