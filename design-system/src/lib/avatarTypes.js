/**
 * Who an avatar stands for, and the one shape, color and icon each has.
 * `Avatar` and `Tag` both read it, so an agent looks the same in a list and in a tag.
 * Color shows whether it's a person, an agent or a team, never which person.
 * The colors are Tag color names; `icon` shows when there is no picture and no letters.
 */
export const AVATAR_TYPE_LOOKS = Object.freeze({
    person: { shape: 'circle', color: 'blue', icon: 'user' },
    agent: { shape: 'square', color: 'purple', icon: 'robot' },
    team: { shape: 'square', color: 'teal', icon: 'user-group' },
});

/** The three types: a person, an agent or a team. */
export const AVATAR_TYPES = ['person', 'agent', 'team'];
