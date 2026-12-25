---
summary: Words, people, sentences and mechanics for product copy
---

<!-- Tier: 2 -->

<!-- Human twin: Brand › Content › Language (Storybook). The two change together. -->

# Language

One way to write each thing, so every screen reads the same. A Do/Don't pair
appears only where a rule is ambiguous.

## Words

- Use the word a tutor would say out loud: verbs over abstract nouns, short words over long ones.
  - Do: "Pick a time that works for you."
  - Don't: "Choose your availability."
- Spell out team terms. A new tutor doesn't know the shorthand yet.
  - Do: "Your tutor improvement plan is ready."
  - Don't: "Your TIP is ready."

PLUS word list:

| Say | Not |
|-----|-----|
| session | meeting, class |
| call off | cancel |
| fill-in | sub |
| lead tutor | TA, captain |
| reflection | survey |
| student | kid, tutee |

`GLOSSARY.md` holds the canonical product terms.

## People

Write so every student, family and school is included, including those who never open the app.

- Describe the work, not who the student is.
  - Do: "Leo is working on two-step equations."
  - Don't: "Leo is struggling with equations."
- Write for any household; families, devices and quiet rooms differ.
  - Do: "Ask someone at home to sign the form."
  - Don't: "Ask a parent or guardian to sign the form."
- Show the least you need. Shared screens get first name and last initial; research exports carry no names. A view we ask people to share hides everything behind it.
  - Do: "Ana P. · Grade 7" on a projected screen.
  - Don't: "Ana Pérez · Grade 7" on a projected screen.

## Sentences

- Say who acted; use passive only in a tight flag.
  - Do: "Your lead tutor approved the swap."
  - Don't: "Swap approved." in a notice
- PLUS is "we", the reader is "you". Use contractions.
  - Do: "We'll remind you 30 min before."
  - Don't: "A reminder will be sent 30 min before."

## Screens

Say each fact once per view. A fact (a number, name, status, date or instruction) has one home on the screen: where the reader meets it first or acts on it. Other places link to that home or leave the fact out.

- Test each extra copy: hide it. If the reader loses no information and no way to act, delete it.
  - Do: a tab reads "Unexcused · 12" and the toolbar has no count.
  - Don't: the tab reads "Unexcused · 12" and the toolbar repeats "12 unexcused absences".
- The usual repeats: a description that restates the title, helper text that restates the field label, a panel title that repeats its row.

Not a repeat:
- A summary and its detail at different depths, such as a count on a collapsed row and the list it opens to.
- The selected navigation item and the page title.
- A Modal naming what it acts on, because it covers the page: "Remove Ana P. from Group A?"
- The same label on separate rows.

Make facts agree. When two places state one fact, on one page or on two, they use the same words and the same number.

- Do: the form says "Log in with Google", and so does the message after it.
- Don't: the message after it says "Set a password".

What the words sit beside must bear them out:
- A count names what it counts, and matches the list under it.
- A sentence over a list is true of every row in it.
- The words beside a button name the thing that button opens.
- A label stays the same in every state of a card; only its value changes.

## Let the layout say it

Before adding a label, caption, heading or helper line, try saying it with where
the thing sits: its group, its order, the space around it, the column it shares.
Add words only for what a reader could not tell from that.

- Test it the same way as a repeat: hide the words. If position and grouping
  still say what they said, leave them out.
- **Right:** a chart card is a title and the chart, with words only when the
  chart can't be understood without them.
- **Right:** a confirmation's title asks, and the line under it says only what
  the title doesn't.
- **Wrong:** a heading over each of two groups that space and order already
  tell apart.

Keep the names of controls and facts the layout can't carry: a field's label, a
button's words, a unit, a date range nothing else gives, a warning that data is
missing. What leaves the screen stays for keyboard and screen reader users.

## Mechanics

| Topic | Rule | Example |
|-------|------|---------|
| Capitalization | Sentence case everywhere: titles, headings, navigation, buttons, labels | Open session notes |
| Punctuation | No period in titles, buttons or labels; no exclamation marks in errors | Reflection submitted |
| Numbers | Digits in the UI; spell out one to nine in a sentence. Say what is counted and for when, and match the noun to the count | 1 session left · 3 sessions last week |
| Part of a list | "Showing", how many show, "of", the total, then the noun in the plural; no period | Showing 3 of 7 tabs |
| Dates | Shortest clear format; add the year only in records | Wed, Nov 13 |
| Times | Local time, 12-hour with AM or PM, no time zone label; a control that sets a time for people in other time zones names the zone (see the Date time picker's docs) | 3:30 PM |
| Ranges | En dash, no spaces; write AM or PM once when shared | 3:30–4:15 PM |
| Recent | Relative under a week, then the date | 10 min ago · Yesterday · Nov 4 |
| School calendar | Terms, not quarters | Fall term |

Do/Don't for times:
- Do: "Wed, Nov 13 · 3:30 PM"
- Don't: "Wed, Nov 13 at 3:30" (no AM or PM)
