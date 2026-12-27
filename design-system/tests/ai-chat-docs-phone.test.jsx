import { afterEach, describe, expect, it, vi } from 'vitest';
import meta from '../src/components/ai/AiChat/AiChat.stories.jsx';

const screen = (matches) => vi.stubGlobal('matchMedia', () => ({ matches, addEventListener() {}, removeEventListener() {} }));
const opens = (viewMode) => meta.render({ defaultOpen: true }, { viewMode }).props.defaultOpen;

afterEach(() => vi.unstubAllGlobals());

describe('AI chat demo on a phone', () => {
    it('starts closed on the docs page, where an open chat would cover the page', () => {
        screen(true);
        expect(opens('docs')).toBe(false);
    });

    it('starts open on its own story, and on the docs page at a wider screen', () => {
        screen(true);
        expect(opens('story')).toBe(true);
        screen(false);
        expect(opens('docs')).toBe(true);
    });
});
