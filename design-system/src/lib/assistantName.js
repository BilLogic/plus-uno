/** Claude's own browser says so. Nothing else tells the page who is acting. */
const fromBrowser = () => (typeof navigator !== 'undefined' && /\bClaude\b/.test(navigator.userAgent) ? 'Claude' : undefined);

let given;

/** Sets the name every sentence about the assistant uses. The bridge calls it when it is started with one. */
export const nameAssistant = (name) => { given = name; };

/** The assistant's name in a sentence: the one given, "Claude" where the browser says so, "the AI assistant" otherwise. */
export const assistantName = () => given ?? fromBrowser() ?? 'the AI assistant';
