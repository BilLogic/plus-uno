import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { FlagGroup, PanelOverlay } from '@/components';
import { isSecondHalf } from '@/lib/onePress';
import { usePageNarrow } from '@/lib/pageWidth';

import { BESIDE_PANEL, DECISION_FLAGS, DecisionPanel, describeRequest } from '../admin/sessions/ApprovalsTable.jsx';
import { goneWords, useCallOffDecisions } from '../admin/sessions/useCallOffDecisions.jsx';
import GonePanel from '../shared/GonePanel.jsx';
import { useGoneWhileOpen } from '../shared/useGoneWhileOpen.js';

/**
 * The call-off Panel on Home: the same Panel, Flag and Undo as in Sessions, so
 * a decision made here reads and reports the same way.
 *
 * `otherFlags` are the section's own, drawn in the same stack; `besidePanel`
 * moves the stack off a Panel the section has open.
 *
 * `decisions` are the ones a host shares with Sessions, from
 * `useSharedCallOffDecisions`: a decision, a lead made and an Undo then read the
 * same on both. Left out, Home keeps its own.
 *
 * `order` is the call-off ids in the order their rows show; the Panel steps
 * through them. `fallbackFocus` is where focus lands when no row is left.
 *
 * @returns `isDecided(id)`, `hasLead(id)` (its fill-in was made lead), `open(id)` and `element`, the Panel and its Flags.
 */
export function useHomeCallOffs({ callOffs, decisions: shared, order, linkFor, fallbackFocus, onDecide, onUndo, onMakeLead, onOpenTutor, container, otherFlags = [], besidePanel = false }) {
    const [selectedId, setSelectedId] = useState(null);
    const [layer, setLayer] = useState(null);
    const isNarrow = usePageNarrow();
    const triggerRef = useRef(null);
    const focusNext = useRef(null);
    const onPutBack = (request) => { focusNext.current = () => linkFor(request.id); };
    const own = useCallOffDecisions({
        callOffs,
        onDecide,
        onUndo,
        onMakeLead,
        onPutBack,
        onRetry: (request, outcome) => own.take([request], outcome),
    });
    const { decided, leadsMade, take, add, makeLead, flags } = shared ?? own;
    // Shared decisions ask whichever page shows them where focus goes. Only this page's answer is taken away with it.
    const handlers = useRef(null);
    const table = shared?.table;
    if (table) {
        handlers.current = { onPutBack };
        table.current = handlers.current;
    }
    useEffect(() => () => { if (table?.current === handlers.current) table.current = {}; }, [table]);

    const shown = order
        .filter((id) => !decided[id])
        .map((id) => callOffs.find((c) => c.id === id))
        .filter(Boolean);
    const selectedIndex = shown.findIndex((r) => r.id === selectedId);
    const selected = selectedIndex >= 0 ? shown[selectedIndex] : null;
    const gone = useGoneWhileOpen({
        open: selected,
        index: selectedIndex,
        isGone: (r) => r.id === selectedId && !decided[r.id] && !callOffs.some((c) => c.id === r.id),
        words: (r) => {
            const { title, why } = goneWords([r]);
            return `${title}. ${why}`;
        },
    });

    useEffect(() => {
        const target = focusNext.current;
        if (!target) return;
        focusNext.current = null;
        target()?.focus();
    });

    const panelElement = () => layer?.ownerDocument.querySelector('[data-approvals-panel]')?.closest('[role="complementary"]') ?? null;
    const placeAt = (index) => linkFor(shown[Math.min(index, shown.length - 1)]?.id) ?? fallbackFocus();
    const open = (id) => {
        triggerRef.current = linkFor(id);
        setSelectedId(id);
    };
    const step = (by) => open(shown[selectedIndex + by].id);
    const close = () => {
        if (gone) triggerRef.current = placeAt(gone.index);
        setSelectedId(null);
    };

    const save = (outcome, event) => {
        if (isSecondHalf(event)) return;
        const request = selected;
        const next = shown[selectedIndex + 1];
        add([request], outcome);
        take([request], outcome);
        if (next) {
            open(next.id);
            focusNext.current = panelElement;
            return;
        }
        const target = () => linkFor(shown[selectedIndex - 1]?.id) ?? fallbackFocus();
        triggerRef.current = target();
        focusNext.current = target;
        setSelectedId(null);
    };

    const floating = (
        <div ref={setLayer} style={{ display: 'contents' }}>
            {flags.length + otherFlags.length > 0 && (
                <FlagGroup
                    position="top-end"
                    data-testid={DECISION_FLAGS}
                    style={(selected || gone || besidePanel) && !isNarrow ? { insetInlineEnd: BESIDE_PANEL } : undefined}
                    flags={[...otherFlags, ...flags]}
                />
            )}
        </div>
    );

    const element = (
        <>
            {container ? createPortal(floating, container) : floating}
            {layer && (
                <PanelOverlay
                    open={Boolean(selected || gone)}
                    onOpenChange={(isOpen) => { if (!isOpen) close(); }}
                    placement="end"
                    label="Decide a call-off"
                    container={layer}
                    triggerRef={triggerRef}
                >
                    {selected && (
                        <DecisionPanel
                            request={selected}
                            leadMade={Boolean(leadsMade[selected.id])}
                            onMakeLead={() => makeLead(selected)}
                            onPrevious={selectedIndex > 0 ? () => step(-1) : undefined}
                            onNext={selectedIndex < shown.length - 1 ? () => step(1) : undefined}
                            onClose={() => setSelectedId(null)}
                            onSave={save}
                            onOpenTutor={onOpenTutor}
                        />
                    )}
                    {gone && (
                        <GonePanel
                            title={describeRequest(gone.record).title}
                            icon="calendar-xmark"
                            header={goneWords([gone.record]).header}
                            description={goneWords([gone.record]).why}
                            backText="Back to Home"
                            onClose={close}
                        />
                    )}
                </PanelOverlay>
            )}
        </>
    );

    return { isDecided: (id) => Boolean(decided[id]), hasLead: (id) => Boolean(leadsMade[id]), open, element };
}

export default useHomeCallOffs;
