/**
 * Redline acceptance for the Next 5 days tile in TodayCard.
 */
export const DAY_TILE_REDLINE_ACCEPT = {
    rule: 'text-inset',
    selector: 'div > div > div.plus-home-day-tile',
    reason: 'The day tiles stay as drawn by design: they share a narrow side column, so side padding is small, and widths and line breaks follow what each day holds.',
};
