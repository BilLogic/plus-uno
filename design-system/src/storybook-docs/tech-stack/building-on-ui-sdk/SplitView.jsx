import React from 'react';
import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/react/resizable';
import { Icon, TextArea } from '@/components';
import './SplitView.scss';

/** Two panes side by side, with a handle that resizes them. */
export function SplitView({ start, end, resizeLabel }) {
    return (
        <Resizable className="split-view">
            <ResizablePanel className="split-view__pane" defaultSize={50} minSize={30}>
                {start}
            </ResizablePanel>
            <ResizableHandle className="split-view__handle" aria-label={resizeLabel}>
                <Icon name="grip-lines-vertical" size={12} color="subtle" />
            </ResizableHandle>
            <ResizablePanel className="split-view__pane" minSize={30}>
                {end}
            </ResizablePanel>
        </Resizable>
    );
}

/** The session plan stays in view while the tutor writes notes. */
export function PlanAndNotes() {
    return (
        <SplitView
            resizeLabel="Resize session plan"
            start={(
                <>
                    <h3>Session plan</h3>
                    <ol>
                        <li>Warm up with two fraction problems.</li>
                        <li>Work through adding fractions with different denominators.</li>
                        <li>Set a goal for next time.</li>
                    </ol>
                </>
            )}
            end={<TextArea label="Session notes" rows={6} />}
        />
    );
}
