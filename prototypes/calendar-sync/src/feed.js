/**
 * The tutor's calendar feed, as the prototype stands it in. The Handoff Spec
 * addresses one feed per tutor by an unguessable token in the path
 * (`/calendar/feed/{token}.ics`); the host and the token are open for dev, so
 * this placeholder hangs the path off the prototype's own origin.
 */
export const FEED_TOKEN = 'demo-tutor-token';

/** The feed over HTTPS (or the dev server's scheme): what Copy Link copies. */
export const feedUrl = (origin = window.location.origin) => `${origin}/calendar/feed/${FEED_TOKEN}.ics`;

/** The same feed as `webcal://`, which Open In Apple hands to the OS. */
export const webcalUrl = (url = feedUrl()) => url.replace(/^https?:\/\//, 'webcal://');

/** Google Calendar's "From URL" settings page, opened from the Google-state message. */
export const GOOGLE_ADD_BY_URL = 'https://calendar.google.com/calendar/u/0/r/settings/addbyurl';

/** The Help Center article the Modal's Learn more opens. */
export const HELP_CENTER_ARTICLE = 'https://app.notion.com/p/3b4b7cca4982812088f7cde4b758ab8e';

/**
 * Engineer-only states, forced from the query string:
 * `?clipboard=denied` (no clipboard permission) and `?webcal=fail` (the webcal handler does not fire).
 */
export const forcedStates = (search = window.location.search) => {
    const params = new URLSearchParams(search);
    return {
        clipboardDenied: params.get('clipboard') === 'denied',
        webcalFails: params.get('webcal') === 'fail',
    };
};

/** Copies text to the clipboard; resolves false when the browser refuses or the state is forced. */
export const copyToClipboard = async (text, { denied = false } = {}) => {
    if (denied || !navigator.clipboard?.writeText) return false;
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        return false;
    }
};

/**
 * Hands a `webcal://` link to the OS and reports whether a handler took it:
 * the page loses focus when Apple Calendar opens. No blur within the wait
 * means no handler fired. Resolves false at once when the state is forced.
 */
export const openWebcal = (url, { fails = false, wait = 1500 } = {}) => new Promise((resolve) => {
    if (fails) {
        resolve(false);
        return;
    }
    let settled = false;
    const onBlur = () => {
        settled = true;
        window.removeEventListener('blur', onBlur);
        resolve(true);
    };
    window.addEventListener('blur', onBlur);
    window.location.assign(url);
    window.setTimeout(() => {
        if (settled) return;
        window.removeEventListener('blur', onBlur);
        resolve(false);
    }, wait);
});
