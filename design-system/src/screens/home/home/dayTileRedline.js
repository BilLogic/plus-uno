/**
 * Redline acceptance for the Next 5 days tile in TodayCard.
 */
export const DAY_TILE_REDLINE_ACCEPT = {
    rule: 'text-inset',
    selector: 'div > div > div.plus-home-day-tile',
    reason: 'The day tiles keep the small side padding design drew at every width, so five fit in a row. Beside the main column they are also narrow, so widths and line breaks follow what each day holds.',
};
