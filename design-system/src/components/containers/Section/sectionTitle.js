/**
 * A Section's title inside `host`, made able to take focus: where focus goes when the thing that
 * had it left the page. A screen asks here so the Section's class names stay the Section's own.
 */
export const sectionTitleIn = (host) => {
    const title = host?.querySelector('.plus-container-section-title') ?? null;
    if (title && !title.hasAttribute('tabindex')) title.setAttribute('tabindex', '-1');
    return title;
};
