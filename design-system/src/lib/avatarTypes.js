/**
 * Who an avatar stands for, and the shape, color and icon each has.
 * `Avatar` and `Tag` both read it, so one person looks the same in a list and in a tag.
 * The colors are Tag color names; `icon` shows when there is no picture and no letters.
 * A person's color here is the one for nobody in particular; `avatarLookOf` gives each their own.
 */
export const AVATAR_TYPE_LOOKS = Object.freeze({
    person: { shape: 'circle', color: 'blue', icon: 'user' },
    agent: { shape: 'square', color: 'purple', icon: 'robot' },
    team: { shape: 'square', color: 'teal', icon: 'user-group' },
});

/** The three types: a person, an agent or a team. */
export const AVATAR_TYPES = ['person', 'agent', 'team'];

/** The colors people have. Purple is an agent's, teal a team's, and gray means disabled or a count. */
export const PERSON_COLORS = ['blue', 'green', 'yellow', 'magenta'];

/** Who it is, however it is typed: "Zoë Lund", " zoe lund" and the id `zoe-lund` are one person. */
const identityOf = (who) => String(who ?? '')
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

/**
 * A person's color, worked out from who they are: a stable id, or their full
 * name. The same person gets the same color on every screen and in any order.
 * With nobody named, it is blue.
 */
export const colorOfPerson = (who) => {
    const identity = identityOf(who);
    if (!identity) return AVATAR_TYPE_LOOKS.person.color;
    let hash = 0;
    for (const letter of identity) hash = (Math.imul(hash, 31) + letter.codePointAt(0)) >>> 0;
    // Mixed again (MurmurHash3's last step), or names that end alike would share a color.
    hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
    hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
    hash = (hash ^ (hash >>> 16)) >>> 0;
    return PERSON_COLORS[hash % PERSON_COLORS.length];
};

/** The shape, color and icon of a type, with a person in their own color. */
export const avatarLookOf = (type, who) => {
    const look = AVATAR_TYPE_LOOKS[type] ?? AVATAR_TYPE_LOOKS.person;
    return look === AVATAR_TYPE_LOOKS.person ? { ...look, color: colorOfPerson(who) } : look;
};
