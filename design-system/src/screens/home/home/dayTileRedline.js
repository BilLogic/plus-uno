/**
 * Redline acceptance for the Next 5 days tile in TodayCard.
 */
export const DAY_TILE_REDLINE_ACCEPT = {
    rule: 'text-inset',
    selector: 'div > div > div.plus-home-day-tile',
    reason: 'The five day tiles share the narrow side column, so they keep the small side padding by design.',
};
