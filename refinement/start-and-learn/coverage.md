# Log-in, onboarding and training: coverage

Ticket #4232. **20 Flows and 8 screens** looked at. Numbers point to `findings.md`.

**How:** every state under "Screens" was captured at 1440, 1024 and 375, in light and dark, and looked at. Six Home states these Flows pass through were too. That is 68 states and 408 captures. The ten log-in walks, and the whole-flow stories for lessons and modules, were run live.

## Flows

Widths are 1440, 1024 and 375 unless it says otherwise.

### Employment & access

| Flow | States seen | Result |
|---|---|---|
| Log in | Log in, logging in with Google, with Clever, Home; also by keyboard | Good |
| Accept the tutor agreements | Before you start, required box missing, saving; also with a long first name at 375 | Good (one line for #4222) |
| Try again after a failed log-in | Login did not complete | Good |
| Ask for access when I have no invitation | No invitation | Good |
| Try again when my agreement did not save | Did not save, then Home | Good |
| Log back in after a timeout | Session ended, then Home | Good |

### Onboarding modules and sign-up

| Flow | States seen | Result |
|---|---|---|
| Get started as a new tutor | Home for a new tutor, Onboarding | 3, 11, 15 |
| Finish my onboarding modules | Every section, quiz (one pick, several picks, not quite, done), Reflect, Module done, Done module reopened, save failed | 2, 3, 4, 5, 7, 8, 10, 13 |
| Complete lead tutor onboarding (Lead tutor) | Onboarding, lead tutor view | Good. Module 11 is not built, so not opened |
| Finish onboarding to unlock sign-up | Onboarding, Onboarding done, Home onboarded, waiting, locked Toolkit row | 3, 4, 15 |

### Trying and leaving

| Flow | States seen | Result |
|---|---|---|
| Try a demo | Demo, nothing picked, Back, Supervisor | Good |
| Log out | Tutor menu on Home, Logged out | Good |

### Continued learning and certificate

| Flow | States seen | Result |
|---|---|---|
| Find a lesson to take | Lessons in every state, filter with no match | 12, 14 |
| Take a lesson | Whole flow live, every question state, Lesson complete | 1, 2, 6, 8, 9, 10 |
| Go on when the AI feedback does not come | Feedback didn't come | 13 |
| Try again when my answer did not save | Save and exit didn't save; also at 520 | 1, 7 |
| Review a lesson I finished | Done lesson reopened, first and last step | 8 |
| Browse session clips | Clips, See all, filtered, first visit, could not load | 12, 14 |
| Save a clip for later | Saved clips, Saved clips empty | Good. Saving itself is not built, so not walked |
| Claim and share my Certified Tutor certificate | Certificate earned on Home, Onboarding done | Good |

## Screens

All at 1440, 1024 and 375, light and dark.

| Screen | States seen | Result |
|---|---|---|
| Login, Overview | Log in · No invitation · Logged out · Session ended · Login did not complete · Logging in with Google · with Clever | Good |
| Login, Before you start | Before you start · Required box missing · Saving · Did not save | Good (one line for #4222) |
| Login, Try a demo | Demo · Nothing picked | Good |
| Training, Lessons overview | Lessons · Many lessons assigned · First visit · Nothing assigned · Every lesson done · Loading · Couldn't load · Filter with no match · Lesson complete | 12, 14 |
| Training, Lesson | Lesson · Answer too short · Reading the answer · Feedback to rate · Rating picked · Rating submitted · All feedback used · Feedback didn't come · Loading · Couldn't load · Save and exit didn't save · Check yourself · Done lesson reopened | 1, 2, 6, 7, 8, 9, 10, 13 |
| Training, Onboarding overview | Onboarding · Loading · Onboarding done · Onboarding done, modules open · Lead tutor view · Finished module | 3, 11 |
| Training, Onboarding module | Before you start · Before students join · Tutoring · Tutoring, regular data · Reflect · Module done · Done module reopened · Loading · Couldn't load · Save and exit didn't save · Quiz, not quite · Quiz, select all · Quiz done | 2, 4, 5, 7, 8, 10, 13, 14 (spelling) |
| Training, Clips | Clips · See all · Filtered, no matches · Saved · Saved, empty · First visit · Loading · Could not load | 12, 14 |

Home belongs to another ticket. It was seen only where these Flows cross it: new tutor, onboarded, waiting, locked Toolkit row, certificate earned, tutor menu (15).

The Login card, Login page, Clip library section, Onboarding steps table, Certificate card and Onboarding module card were seen inside these screens, not in their own stories.

## Existing checks

The layout check (`redline`) passes on both areas: Login has 38 stories with 0 findings, and Training has 109 stories with nothing that fails. It was not run on the Flow stories.

## Not reached

- A very long email in "No invitation". The story ignored the one I passed in.
- 200% zoom, and a real screen reader.
- Module 11 for lead tutors, and saving a clip: not built.
- Opening and playing a clip.
- Lesson sections whose content isn't written yet. They show only a title.
- The proposals against the story tests.
