/**
 * Wraps a handler given to a ui-sdk action. ui-sdk keeps a failed action in its own state, and the
 * page's error handling still has to hear of it.
 */
export const reportFailure = (handler) => handler && ((...args) => {
    try {
        const result = handler(...args);
        result?.then?.(undefined, reportError);
        return result;
    } catch (error) {
        reportError(error);
        throw error;
    }
});
