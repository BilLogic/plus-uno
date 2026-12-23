---
"plus-ds": minor
---

A person, an agent and a team each have one look, in `Avatar` and `Tag` alike: a person is round, in a color of their own; an agent is square and purple with a robot; a team is square and teal. `Avatar` takes a new `type` (`person`, `agent` or `team`) that sets both.

A person's color is blue, green, yellow or magenta, worked out from their name, so the same person has the same color in every list and tag. Where a screen has only initials, or writes a name two ways, give `colorFrom` the person's id or full name. An `Avatar` with no name stays blue.

In a `Tag`, the avatar has an even 1 around it, its corners follow the tag's, and one larger letter replaces two small ones. The agent's hexagon is gone. A `color` you set still wins over the type's. Leave `color` out for their own.

`AvatarGroup` no longer makes every avatar a circle by default: each keeps its own type's shape unless you set `shape` on the group. The `plus-tag--person`, `plus-tag--agent` and `plus-tag--team` classes are replaced by `plus-tag--avatar` with `plus-tag--circle` or `plus-tag--square`.
