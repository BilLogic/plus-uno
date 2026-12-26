/** Moves focus to a title, which takes it only from code: Tab passes it by. */
export const focusTitle = (title) => {
    if (!title) return;
    title.tabIndex = -1;
    title.focus();
};
