// jsdom has no layout engine, so ui-sdk merges every slide into one page unless
// the viewport and item geometry are stubbed.
export const installCarouselLayout = ({ viewportWidth = 800, slideWidth = 500, step = 370 } = {}) => {
    const descs = ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight', 'offsetLeft', 'offsetWidth', 'offsetHeight']
        .map((prop) => [prop, Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop)]);
    const origGetRect = Element.prototype.getBoundingClientRect;
    const origGetStyle = window.getComputedStyle;
    const pad = (viewportWidth - step) / 2;

    const itemPos = (el) => {
        const items = [...(el.parentElement?.children ?? [])];
        const anyOrdered = items.some((item) => item.style.order !== '');
        const visualIndex = anyOrdered ? (el.style.order === '' ? 0 : Number(el.style.order)) : items.indexOf(el);
        return pad + visualIndex * step - (slideWidth - step) / 2;
    };

    const isViewport = (el) => el.classList?.contains('plus-carousel-viewport');
    const isItem = (el) => el.classList?.contains('plus-carousel-item');

    Object.defineProperties(HTMLElement.prototype, {
        clientWidth: { configurable: true, get() { return isViewport(this) ? viewportWidth : 0; } },
        clientHeight: { configurable: true, get() { return isViewport(this) ? 320 : 0; } },
        scrollWidth: {
            configurable: true,
            get() {
                if (!isViewport(this)) return 0;
                const count = this.querySelectorAll('.plus-carousel-item').length;
                return viewportWidth + Math.max(0, count - 1) * step;
            },
        },
        scrollHeight: { configurable: true, get() { return isViewport(this) ? 320 : 0; } },
        offsetLeft: { configurable: true, get() { return isItem(this) ? itemPos(this) : 0; } },
        offsetWidth: { configurable: true, get() { return isItem(this) ? slideWidth : 0; } },
        offsetHeight: { configurable: true, get() { return isItem(this) ? 300 : 0; } },
    });

    Element.prototype.getBoundingClientRect = function () {
        if (isViewport(this)) {
            return { left: 0, right: viewportWidth, top: 0, bottom: 320, width: viewportWidth, height: 320, x: 0, y: 0 };
        }
        if (isItem(this)) {
            const vp = this.closest('.plus-carousel-viewport');
            const left = itemPos(this) - (vp?.scrollLeft ?? 0);
            return { left, right: left + slideWidth, top: 0, bottom: 300, width: slideWidth, height: 300, x: left, y: 0 };
        }
        return origGetRect.call(this);
    };

    window.getComputedStyle = (el, pseudo) => {
        const style = origGetStyle(el, pseudo);
        if (isItem(el)) {
            return new Proxy(style, {
                get(target, prop) {
                    if (prop === 'width') return `${slideWidth}px`;
                    if (prop === 'height') return '300px';
                    const val = target[prop];
                    return typeof val === 'function' ? val.bind(target) : val;
                },
            });
        }
        return style;
    };

    return () => {
        for (const [prop, desc] of descs) {
            if (desc) Object.defineProperty(HTMLElement.prototype, prop, desc);
        }
        Element.prototype.getBoundingClientRect = origGetRect;
        window.getComputedStyle = origGetStyle;
    };
};
