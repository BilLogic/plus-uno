/**
 * A component example on a docs page can be clicked, but it must not take the
 * reader anywhere: a link does not open its address and a form does not send.
 * The component's own handlers still run.
 *
 * These are React props for the example's boundary, so they also hear what the
 * example portals elsewhere (a Modal, a menu). The press is prevented on the way
 * back up, after the component has had it, so a component that stands down on
 * `defaultPrevented` still works. A handler that stops propagation would skip
 * that step, so stopping is made to prevent too.
 */
const linkOf = (event) => event.target?.closest?.('a[href], area[href]');
// `method="dialog"` closes its dialog and sends nothing.
const sends = (event) => event.target?.getAttribute?.('method')?.toLowerCase() !== 'dialog';

const preventOnStop = (event) => {
    const native = event.nativeEvent;
    const stop = native.stopPropagation;
    native.stopPropagation = () => {
        native.preventDefault();
        stop.call(native);
    };
};

const guard = (applies) => ({
    capture: (event) => { if (applies(event)) preventOnStop(event); },
    bubble: (event) => { if (applies(event)) event.preventDefault(); },
});

const link = guard(linkOf);
const form = guard(sends);

export const exampleGuards = {
    onClickCapture: link.capture,
    onClick: link.bubble,
    onAuxClickCapture: link.capture,
    onAuxClick: link.bubble,
    onSubmitCapture: form.capture,
    onSubmit: form.bubble,
};
