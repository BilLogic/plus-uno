# Coverage: the live session

Built from `main` at e89f48f. 16 Flows, 2 screens, 51 screen stories: 306 pictures at 1440, 1024 and 375, light and dark. I opened every one, plus ten states at 720. Dark was read mostly from contact sheets, and closely where a finding shows it.

## Flows

| Flow | How it was walked | Result |
|---|---|---|
| Get ready for a session | Checked all four steps; the view moves on by itself | 5, 7, 18 |
| Join my session on time | Home at 1440, 1024 and 375, light, before the join window | good; see 7 |
| Read what works for a student | Opened, tip open, all notes, back | 3, 10 |
| Switch to another of today’s sessions | Switched to Mr. Okafor; focus lands on the title | 8 |
| Catch up goals for a student who missed last session | Student list, then the update check-in | 1, 12 |
| Run a goal check-in | Set, update and check; closed partway and restarted; save failed | 1, 11, 12, 13 |
| Ask the lead tutor for help | Menu, pop-up, requested; focus lands on the tag | 4, 14, 15 |
| Add a student who joined unexpectedly | Answered; focus lands on the Added today tag | good; 375 is in For #4222 |
| Fix a student’s preferred name | Edit, save failed, saved, Undo; focus returns to the row | 19 |
| Report a student in the wrong class | Sent with nothing picked, then sent; send failed; next session’s decisions | 16 |
| Mark attendance and engagement | Before attendance, both menus, busiest room | 3, 6 |
| Try again when my students did not load | Loading, failed | 19, and For #4222 |
| Wrap up the session and go to Reflect | Next: Reflect; attendance arrives filled in | 5 |
| Take notes on a student | Typed, saved, failed, closed, opened again, too long; the pop-up also at 1280 by 720 and 1440 by 780 | 2, 9 |
| See how my students are doing | Each view, search, no match | 19 |
| See how the students in my groups are doing (Lead tutor) | Needs support view, paging | good |

The Flows above were walked at 1440, light. Other widths and dark were seen state by state.

## Toolkit Session detail, 43 states

Each at 1440, 1024 and 375, light and dark.

| State | Result |
|---|---|
| WholeFlow | 5 |
| GetReady | 5, 7, 18 |
| GetReadyFirstSession | 5, 7, 18 |
| GetReadySupervisorTip | 5, 7, 18 |
| GetReadyAssignmentsReady | 5, 7, 18 |
| SessionSwitcherTutor | good; the tip after switching is 8 |
| SessionSwitcherOtherDay | good |
| WorkWithStudents | 3, 4, 5 |
| WorkBeforeAttendance | 3, 6 |
| WorkAttendanceOpen | 6 |
| WorkEngagementOpen | good |
| WorkNoStudents | good |
| WorkLoading | good |
| WorkLoadError | 19, and For #4222 |
| WorkPeak | 3, 6 |
| StudentPopupOpened | 10 |
| StudentPopupNoteEmpty | 9, 10 |
| StudentPopupTyping | 9 |
| StudentPopupSaved | 9 |
| StudentPopupNoNotes | good |
| StudentPopupTipOpen | 10 |
| StudentPopupAllNotes | good |
| StudentPopupSaveFailed | 2 |
| StudentPopupTooLong | 2 |
| GoalCheckinReview | 13 |
| GoalCheckinUpdate | 1, 12 |
| GoalCheckinSet | 1, 12 |
| GoalCheckinCheck | 1, 11 |
| GoalCheckinPlan | 1, 12 |
| GoalCheckinSaveFailed | 1, 11 |
| NeedHelpMenuOpen | 4 |
| NeedHelpRequest | 4, 14 |
| NeedHelpRequested | 15 |
| RosterWalkIn | good at 1440 and 1024; 375 is in For #4222 |
| RosterPopupMore | good |
| RosterEditName | good |
| RosterNameSaveFailed | 19 |
| RosterNameSaved | 19 |
| RosterReportMoved | good |
| RosterReportSendFailed | good |
| RosterReportSame | good |
| RosterSent | good |
| RosterOutcome | 16 |

## Toolkit Session detail, parts

Seen inside the screen states above, not as separate part stories.

| Part | Result |
|---|---|
| Student table | 3, 6 |
| Student modal | 1, 2, 9, 10, 13, 17 |
| Checklist row | good |
| Goal check-in section | 11, 12 |
| Roster changes section | 16, 19 |

## Toolkit Students, 4 states and its table

Each at 1440, 1024 and 375, light and dark.

| State | Result |
|---|---|
| StudentsList | 19 |
| NoMatch | good at 1440 and 1024; 375 is in For #4222 |
| Loading | good |
| LeadView | good |
| Switching views, searching, paging, row actions | good |

## Content and access

- **Amounts:** no students, 5, the busiest room of 11, 27 and 189 in Students. A 46-letter name holds in the list, the proposed link and the pop-up.
- **Keyboard:** focus after each move was read by script. It lands where work continues every time. The outline it draws on titles is in For #4222.
- **Redline checker:** Session detail and Students at 1440, 1024 and 768. Session detail had 0 failures and 214 reports, mostly type weight inside shared components; the useful ones are in findings 11 and 14.

## Not reached

- **Join Zoom and Back to the session on Home.** I saw the card only before the join window. Home is another review’s.
- **A student opened from Toolkit Students, and the “…” on each row.** Neither opens anything yet; the page says so. If this ships as is, both are dead ends.
- **A real screen reader, real touch, and 200% zoom.** Not tried.
- **Part stories on their own, and Strategy with Write your own.** Not opened.
- **Reflect past its first step.** Another review’s. At 375 its attendance menus cover the students’ names.

## Worth an engineer’s look

With the processor slowed twelvefold, fast typing in Today’s note lost one letter in 27. At six times slower it lost none, and a plain Text area lost none at either. Not a finding, since I couldn’t make it happen at a normal pace. Tutors do run Zoom at the same time.
