---
embodiment: ide
summary: The story set — drafting the main-path and edge stories for one PRD, the six lenses, the data trail, and the designer's check. Loaded by method § 4, and by uno-prototype when a PRD arrives without one.
---

# The story set

A **story set** is every user story one PRD has to answer: the **main stories**
(the ideal path, one per role and goal) and the **edge stories** found by walking
each main story through the six lenses below. The designer checks the set before
the PRD is drafted; the PRD's acceptance criteria come from its kept stories.

Early prototypes stay on the main path by choice. The story set is what makes that
choice visible: everything the prototype leaves out is a named, deferred story, so
review and handoff can see what is still unanswered.

## Story shape

One line per story, with an ID, a source and the designer's mark:

| ID | Story | Source | Mark |
|---|---|---|---|
| M1 | As a tutor opening a returning student's goal-setting modal, I see my earlier notes about them, so I remember what worked. | PRD § Problem | keep |
| E3 | As a tutor whose earlier note was edited after the session, I see it under the session's date, so the order stays true. | proposed (Figma frame open question) | defer |

- **IDs:** `M<n>` for main stories, `E<n>` for edge stories. They stay stable once
  the designer has seen them, so the prototype brief, the manifest and the review
  can cite them.
- **Roles** are the blueprint's lanes for this path (tutor, supervisor, admin,
  student, the AI), named as the blueprint names them.
- **Source** is the finding, PRD line or blueprint cell the story comes from, or
  `proposed` with what prompted it. A proposed story is a question put to the
  designer; it carries no weight as evidence until the designer keeps it.
- **Mark** is the designer's: **keep** (in scope, becomes acceptance criteria),
  **defer** (real, later; goes to the PRD's open questions with the reason),
  **cut** (out of scope for good, with the reason).

## The six lenses

Walk **every main story** through **every lens**. A lens yields one or more edge
stories, or the line "none: <reason>". The set is complete when every cell of
main story × lens holds one or the other.

1. **Amount.** None, one, many, and the limit: the empty list, the single item,
   the list that needs paging or folding, the field at its maximum length.
2. **Failure.** Slow, failed, partly saved, retried: what the person sees while
   it loads, when it fails, and after they try again.
3. **Roles.** Each lane on this path: what that role sees, what it can change,
   and what it sees of someone else's work. A role the PRD leaves unmentioned still
   gets its line.
4. **Data trail.** Follow each piece of data the story creates or changes across
   the roles: who reads it next and when it appears for them, who else can change
   it, how the others learn of a change, and which change wins when two roles act
   on it at once. Start from the blueprint's cells for this path, which already
   name who touches what. This lens finds the gaps that live between screens,
   which a screen-by-screen read misses.
5. **Time.** Dates and time zones, what counts as "today", deadlines that pass,
   things that expire, the same view a week later.
6. **Return.** Leaving midway and coming back, undoing, editing something from
   the past, the first visit against the tenth.

**Interactions.** Where a main story has the person drag, draw, resize, reorder
or connect things, write one more edge story: what they do, and how someone does
the same without a pointer. The build works out keys and focus later.

## The designer's check

Present the set as one table, main stories first, edge stories grouped by the
main story they came from. Recommend a mark for each with a one-line reason, and
put the data-trail stories where the designer will see them first: they are the
most often missed. Ask once for the marks and offer
**keep the recommendations** as the default answer; the designer may override
by ID ("keep your recommendations, defer E4").

The check is done when every story carries the designer's mark. Then:

- **keep** stories become the PRD's user stories and acceptance criteria;
- **defer** stories go to the PRD's open questions with their reason;
- **cut** stories are listed once under the PRD's scope, so nobody proposes them
  again.

The paired write (method § 5) carries each kept story to uno-blueprint as a path
(`docs/connectors/supabase/overview.md` § Where user stories live); deferred and
cut stories live in the PRD.
