---
"plus-ds": minor
---

A person, an agent and a team have one shape and one color each, in `Avatar` and `Tag` alike: a person is round and blue, an agent square and purple with a robot, a team square and teal. `Avatar` takes a new `type` (`person`, `agent` or `team`) that sets both. An `Avatar` without `type` looks as it did.

In a `Tag`, the avatar has an even 1 around it, its corners follow the tag's, and one larger letter replaces two small ones. The agent's hexagon is gone. A `color` you set still wins over the type's. Leave `color` out for the type's own.

`AvatarGroup` no longer makes every avatar a circle by default: each keeps its own type's shape unless you set `shape` on the group. The `plus-tag--person`, `plus-tag--agent` and `plus-tag--team` classes are replaced by `plus-tag--avatar` with `plus-tag--circle` or `plus-tag--square`.
