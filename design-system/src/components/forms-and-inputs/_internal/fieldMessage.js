/**
 * The one message a field shows under itself, and its tone: an error first, then a warning, then a
 * confirmation, else the standing help.
 *
 * @returns {{ tone: 'help'|'invalid'|'warning'|'success', message: * }}
 */
export default function fieldMessage({ invalid, errorMessage, warningMessage, successMessage, caption }) {
    if (invalid) return { tone: 'invalid', message: errorMessage || caption };
    if (warningMessage) return { tone: 'warning', message: warningMessage };
    if (successMessage) return { tone: 'success', message: successMessage };
    return { tone: 'help', message: caption };
}
