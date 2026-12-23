# Log-in, onboarding and training: what was tested

Ticket #4246. 20 Flows, 8 screens and their Parts, the same scope as #4232. Numbers point to `failures.md`.

## The ten tests

1. Keyboard only, then touch at 375 · 2. Focus · 3. Stacked layers · 4. Double presses · 5. Slow, failed and late replies · 6. Leave and return · 7. Changes underneath · 8. Real amounts · 9. As an agent · 10. Built by hand

"—" means that test has nothing to act on there.

## Flows

| Flow | Went through | Result |
|---|---|---|
| Log in | 1 2 4 5 9 10 | 12 |
| Accept the tutor agreements | 1 2 4 5 9 10 | Held up |
| Try again after a failed log-in | 1 2 4 5 10 | 12 |
| Ask for access when I have no invitation | 1 2 (keyboard) | Held up |
| Try again when my agreement did not save | 2 4 5 9 | Held up. Every retry is answered |
| Log back in after a timeout | 1 2 (keyboard) | Held up |
| Try a demo | 1 2 4 5 6 9 10 | 19 |
| Log out | 1 2 3 (keyboard, up to pressing Log out) | Held up |
| Get started as a new tutor | 1 2 9 | 20 |
| Finish my onboarding modules | all but 7 | 4, 5, 7, 8, 12, 13, 21, 22 |
| Complete lead tutor onboarding | 1 2 (keyboard) | Held up as far as Start module; Module 11 isn't built |
| Finish onboarding to unlock sign-up | 1 2 9 | 4, 20 |
| Find a lesson to take | all | 7, 18, 20, 21 |
| Take a lesson | all | 1 to 6, 10, 11, 13, 14, 15, 17, 22 |
| Go on when the AI feedback does not come | 2 5 6 | 9 |
| Try again when my answer did not save | 2 5 | 12 |
| Review a lesson I finished | 2 6 | 3 |
| Browse session clips | all but 7 | 7, 16, 20 |
| Save a clip for later | 2 | 7. Saving isn't built |
| Claim and share my Certified Tutor certificate | 1 2 3 4 9 | Held up |

## Screens and Parts

| Screen or Part | Went through | Result |
|---|---|---|
| Login, Overview · Login card · Login page | 1 2 4 5 9 10 | 12 |
| Login, Before you start | 1 2 4 5 9 10 | Held up |
| Login, Try a demo | 1 2 4 5 9 10 | 19 |
| Training, Lessons | all | 7, 18, 20, 21 |
| Training, Lesson · AI feedback · question | all | 1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 17, 21, 22 |
| Training, Onboarding · steps table | 1 2 5 9 | 20, 21 |
| Training, Onboarding module | all but 7 | 4, 5, 7, 8, 12, 13, 21, 22 |
| Training, Clips · Clip library section | all but 7 | 7, 16, 20 |
| Certificate card · Module card (lead tutor) | 1 2 | Held up |

## What held up

- Every Flow that is built can be finished by keyboard. With touch, log-in, a demo, a lesson and a module can too, if the tutor doesn't ask for AI feedback (1).
- Get feedback, Continue to PLUS and Claim certificate ran once on a double press.
- A late reply never landed on the wrong question.
- Two quick answers across a sliding step both stayed.
- The certificate keeps Tab inside it. Escape or a press outside closes only it, and focus goes back to Claim certificate.
- Escape closes one layer in menus, filters and the floating Sidebar.
- 300 lessons, 16 assigned lessons and 400 clips worked. A shrinking list never left an empty page.
- An agent finished a lesson, passed a quiz question and accepted the agreements. It asked first for each one marked to ask, and a no left everything as it was. A person's words stayed when the agent moved the page.

## Skipped, and why

- **Reload, browser Back and Forward, links straight to a step.** These Flows keep everything in memory and have no addresses (#3337, Out of Scope).
- **A session that ends mid-lesson.** No screen exists for it.
- **AI chat and floating Panels.** None of these screens has one.
- **Test 7 on Onboarding and Clips.** Nothing on them changes from outside. On Lessons, only a changed or emptied assigned list was tried.
- **Test 9 on supervisors' views of these screens.** There are none.
- **Touch for log-out, the lead tutor view, and the no-invitation and timeout messages.**
- **A real screen reader, a real phone, and a real slow laptop.** Announcements were read from the page's live regions; touch and slowness were simulated.
- **Handing one tool's half-typed text to another** (dictation, input methods for other languages).
- **Module 11, saving a clip, opening a clip.** Not built.
