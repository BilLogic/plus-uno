---
"plus-ds": minor
---

Avatars you can read, and quieter gray tags.

- At 96 and 128 an `Avatar`'s icon is half its width (48 and 64, up from 24), and at 128 the letters grow to a third of it. Letters and the team icon sit in the exact middle at every size.
- An `AvatarGroup` overlaps by an eighth instead of a quarter, and covered letters move into view. The `+n` moves one quiet gray step on hover, so its number reads at 4.5:1 or better in light and dark.
- An icon in a `Tag` or a `CompetencyTag` is 12 (16 in a spacious `CompetencyTag`) in the tag's own color, in a 16 square where an avatar would be. `elemBefore` is drawn at that size whatever size you give it. While the tag saves, the spinner takes the icon's square, so the tag keeps its width and a swatch beside the icon stays. Use an icon only when it means something.
- A gray `StatusTag` or `ChangeTag` has an edge as soft as the colored ones.
- The icon in a `DateTag` is centered beside its words.
