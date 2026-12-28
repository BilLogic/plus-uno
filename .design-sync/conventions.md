# Building with PLUS

**For the PLUS team.** Share it with PLUS designers. PLUS has a license to use Highcharts.
The notes link to internal Figma and GitHub pages, so keep it inside the team.

PLUS is the design system of the PLUS tutoring platform. Everything is on `window.PlusDS`
(React). No provider or wrapper is needed: load `components/bundle.js` and `components/bundle.css`.

## Where things are
- `components/<Name>/README.md`: how to use that component. Read it before using one.
- `components/index.d.ts`: every component's props and allowed values. Use only declared props.
- `components/bundle.css` and `tokens.css`: tokens and component classes.
- `guidelines/`: the design rules (files `01-…` to `16-…`). Read the ones for what you are making.
- `guidelines/pages/index.txt`: the list of full docs pages, one per component and screen. Read the page before you design with it.

## On a Design canvas
- Mount each component with `<x-import component-from-global-scope="PlusDS.Page" …>` and nest the parts inside it.
- A prop that takes an element (`sidebar`, `actions`, `trigger`, `footer`) cannot be an attribute or a nested
  `x-import`: a nested one lands in the page content. Build it in `renderVals` and pass it in by name:
  `sidebar: React.createElement(window.PlusDS.Sidebar, { user: 'tutor', activeId: 'home' })`, then
  `<x-import component-from-global-scope="PlusDS.Frame" sidebar="{{ sidebar }}">`.

## Rules
- A full screen starts from a container: `Frame` (app shell, give it `sidebar={<Sidebar user="tutor" …/>}`),
  then `Page`, `Section`, `Card`, `Table`; overlays are `Modal`, `Panel`, `Popup`. Then fill slots with components.
- Use PLUS components before writing markup. A component not in `index.d.ts` or the list below does not exist.
- Style your own layout with tokens only, never literal colors or pixel values:
  - color by role: `var(--ds-text)`, `var(--ds-surface)`, `var(--ds-surface-raised)`, `var(--ds-border)`,
    `var(--ds-icon)`, `var(--ds-link)`, `var(--ds-background-…)`
  - space `var(--space-050)`, `var(--space-100)`, `var(--space-200)`, `var(--space-300)`
  - type as a whole shorthand: `font: var(--heading-md)`, `font: var(--body-default)`, `var(--body-sm)`
  - radius `var(--radius-sm)`, `var(--radius-md)`, `var(--radius-lg)`
  - never `--palette-*`
- Icons are Font Awesome Free (shipped): `<i className="fa-solid fa-calendar" aria-hidden="true" />`,
  or `iconBefore` / `iconAfter` props where declared.
- Color mode: `data-color-mode="light" | "dark" | "auto"` on `<html>`.
- Fonts are Google Sans Flex and Google Sans Code, loaded by the stylesheet.
- Charts (`BarChart`, `LineChart`, …) use Highcharts, which PLUS has a license to use.

## Parts and helpers (exported, documented with their parent, no card of their own)
- Table: `TableRow`, `TableCell`, `HeadCell`, `ListRow`, `RowAction`, `RowLink`, `TableBulkActions`,
  `TableEmptyBox`, `TableFooter`, `TableFooterRow`, `TableMessageRow`, `TableSummaryRow`
- Panel: `PanelContainer`, `PanelHeader`, `PanelSubheader`, `PanelBody`, `PanelFooter`, `PanelDisclaimer`,
  `PanelActionGroup`, `PanelBackAction`, `PanelCloseAction`, `PanelDownAction`, `PanelUpAction`,
  `PanelMoreAction`, `PanelNewTabAction`, `PanelViewSwitcher`, `PanelOverlay`, `PanelProvider`
- DropdownMenu: `DropdownMenuSection`, `ButtonItem`, `CheckboxItem`, `RadioItem`, `LinkItem`, `CustomItem`, `Menubar`
- Spotlight: `SpotlightProvider`, `SpotlightTarget`, `SpotlightAction`
- Object icons: `GoalIcon`, `LessonIcon`, `NoteIcon`, `ReflectionIcon`, `SessionIcon`, `StudentIcon`
- Motion: `AreaStage`, `DrillStack`, `SlideViews`, `StepStage`, `SwapInPlace`, `PresenceSlot`, `LoadRevealSlot`, `LoadThenReveal`
- Others: `FlagGroup`, `FrameToggle`, `HeadingContextProvider`, `OpenTabsProvider`, `SidebarAccount`,
  `SearchFieldAction`, `InlineEditableTextfield`, `SoundProvider`, `TypingText`

## Props of the parts that have no card
- `RowAction`: `word` (the text people see), `label` (spoken name, must contain the word), `onClick`.
  Without `word` or `menu` it draws nothing.
- Panel: `<PanelContainer width={…}>` holds `<PanelHeader title="…" actions={<PanelCloseAction onClick={…} />} />`,
  `<PanelBody>` and `<PanelFooter>`. The action parts take `onClick`.

## Spacing you add yourself
- `Page` puts no space between a `Section` and a `Table` after it, and `PanelBody` none between its children:
  wrap them in `display: 'flex', flexDirection: 'column', gap: 'var(--space-200)'`.
- There is no stat tile component. Use `Card` with a label and a `font: var(--heading-md)` number.

## Example

```jsx
const { Frame, Page, Section, Button, TextField, Sidebar } = window.PlusDS;

<Frame sidebar={<Sidebar user="tutor" activeTabId="home" />}>
  <Page title="Sessions">
    <Section title="Find a session" actions={<Button appearance="primary" text="Book session" />}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-100)' }}>
        <TextField label="Student name" />
      </div>
    </Section>
  </Page>
</Frame>
```

## Pages you can rearrange

For these four pages, start here and not from `renderScreen`: each block is its own element, so it can
be moved, removed or swapped, and its visible strings are props. Wrap them in
`<Frame sidebar={<Sidebar user="…" activeId="…" />}><Page title="…">…</Page></Frame>`, and give columns
`display: 'flex', flexDirection: 'column', gap: 'var(--page-stack-md)'`.

- **Tutor Home** (`user="tutor"`, `activeId="home"`). Wide column: `HomeNextSession` (`school teacher time countdown`),
  `HomeToDo` (`task1Title task1Detail task1Due task1Action` … 10), `HomeSessionsMap`. Narrow column:
  `HomeNextDays` (`day1 day1Time day1Status` … 5), `HomeStudents` (`title caption moreCount student1Name student1Note` … 6). Also `HomeClips`.
- **Tutor Sessions** (`user="tutor"`, `activeId="toolkit-sessions"`): `SessionsList` (`row1Date row1Time row1School row1Teacher row1Tutors` … 10).
- **Supervisor Home** (`user="supervisor"`, `activeId="home"`). Wide column: `SupervisorToday` (`title live detail action fix1Tag fix1Text` … 4;
  it leaves out the day timeline), `SupervisorToDo` (`task1Title task1Detail task1Due task1Action` … 12). Narrow column:
  `SupervisorFillIns` (`title count countCaption item1School item1Detail` … 4), `SupervisorKeepingUp` (`title note metric1Label metric1Value metric1Text` … 4).
- **Admin Students** (`user="supervisor"`, `activeId="admin-students"`): `Tabs` above `StudentsRoster` (`student1Name` … 30).

## Start from a real page

`window.PlusDS.screens` holds the product's screens and screen parts, one entry per state.
`renderScreen(title, state, overrides)` returns one as a React element to render; `art` holds the brand pictures as image sources.

```jsx
const { renderScreen, art } = window.PlusDS;
renderScreen('Home/Overview');                 // the first state
<img src={art['<path under assets/images>']} alt="" />
```

A mounted screen is one block: its parts cannot be edited one by one on a canvas. To change a
screen, rebuild that area from the components above, using the screen as the reference.

Titles and states:

<!-- screens:start -->
- `Admin/Coaching/Coach review table`: Default, ByTutor, SuggestionOpen, TutorOpen, DraftsNotReady, NoMatch, Loading, CouldntLoad
- `Admin/Coaching/Debrief`: Default, SendModal, Sent, Changed, NotSaved, Empty, Loading, CouldntLoad
- `Admin/Coaching/Flag decision`: Default, NotAViolation, Escalates, Saving, DidntSave, Decided, YourFlag
- `Admin/Coaching/Flags table`: Mine, RecordingOpen, Decided, Loading, CouldntLoad, CaughtUp
- `Admin/Coaching/Follow-ups table`: Default, AssignALesson, SendANote, None, NoMatch, Loading, CouldntLoad
- `Admin/Coaching/Highlights`: Default, Open, NotChecked, Waiting, Shared, NoneToApprove, NoMatch, Loading, CouldntLoad
- `Admin/Coaching/Overview`: Mine, RecordingOpen, Review, ReviewSaveFailed, ReviewEscalated, ReviewLoading, ReviewError, ReviewVideoError, ReviewAddHighlight, Highlights, HighlightOpen, HighlightsWaiting, HighlightsEmpty, Feedback, FeedbackSuggestion, FeedbackByTutor, FeedbackTutor, FeedbackAddItem, FeedbackNotDrafted, FollowUps, FollowUpLesson, FollowUpNote, FollowUpRemind, FollowUpsEmpty, Debrief, DebriefSend, DebriefChanged, DebriefNotSaved, DebriefPresenting
- `Admin/Coaching/Recording player`: Default, Playing, AllLanes, VideoLoading, VideoCouldntLoad
- `Admin/Coaching/Transcript`: Default, Flagged, LinesPicked
- `Admin/Sessions/Approvals table`: ToDecide, AllTutors, DecisionPanelNoLead, DecisionPanelFilled, WeeklyChangeRequest, NoLongerNeedsADecision, NothingToDecide, RowsSelected, CountSeveralAsUnexcused, OneWentWhileAsking, NoneLeftToDecide, Decided, Automated
- `Admin/Sessions/Cancel session modal`: Form, Sending, Failed, AlreadyCanceled, Started
- `Admin/Sessions/Detail`: Default, TutorsStudents, BeforeItStarts, RosterRunning, Assignments, Empty, Reflect, ReadAReflection, Overdue, ReflectEarly, CancelTheSession, Canceled, CanceledByYou, UpdatesStopped, Loading, Error
- `Admin/Sessions/Escalations table`: Open, AllTutors, Closed, EscalationPanelOpen, SharedNote, FromACoachingReview, ClosedPanel, NoOpenEscalations, NoMatch, Loading, CouldntLoad
- `Admin/Sessions/Live students table`: Running, NotAssigned, BeforeItStarts, Loading, CouldntLoad, TutorsStudents
- `Admin/Sessions/Overview`: ScheduleWeek, ScheduleDay, ScheduleTable, SessionWithNoLead, NoSessions, Loading, CouldntLoad, CallOffsToDecide, DecideInThePanel, NothingToDecide, RowsSelected, CountSeveralAsUnexcused, Decided, Automated, Escalations, HandleAnEscalation, ClosedEscalations, NoOpenEscalations, Reflections, ReadAReflection, NoReflections
- `Admin/Sessions/Reflections table`: ThisWeek, AllTutors, ReflectionPanelOpen, Escalated, NoneYet, NoMatch, Loading, CouldntLoad
- `Admin/Sessions/Schedule`: Week, Day, TableView, SessionWithNoLead, CanceledSession, NothingNeedsYou, NoMatch, NoSessions, Loading, CouldntLoad
- `Admin/Sessions/Session reflections table`: Due, Overdue, NotEnded, Loading, CouldntLoad
- `Admin/Sessions/Tutor groups section`: Assigned, NotAssigned, BeforeItStarts, NoLead, Loading, CouldntLoad
- `Admin/Sessions/Tutor roster table`: BeforeItStarts, Running, PartlyMarked, Canceled, Loading, CouldntLoad
- `Admin/Students/Add student modal`: Search, Found, NewStudent, DidNotSave
- `Admin/Students/Overview`: AllStudents, StudentOpen, OneTeachersRoster, RosterRequests, MoveRequest, LeftTheSchool, DeclineRequest, ConfirmTheClass, MissingDetails, PreferredName, DuplicateStudents, DuplicateWithTwoSchoolIds, SchoolUpdate, SchoolUpdateThatLooksBroken, SeveralMovesPicked, ApproveSeveralMoves, NothingToDecide, AddStudent, AddStudentFound, AddStudentNew, Loading, CouldntLoad, NoStudents, NoMatch, TeacherRosterCheck, TeacherRosterCheckSent, TeacherRosterCheckExpired, MissingStudent
- `Admin/Students/Requests table`: ToDecide, Move, Duplicate, TwoSchoolIds, SchoolUpdate, BrokenUpdate, SeveralMoves, NothingToDecide, NoMatch, Loading, CouldntLoad
- `Admin/Students/Roster check form`: Right, WithIssues, Sent, DidNotSend, Expired, NoStudents, Loading, CouldntLoad
- `Admin/Students/Roster table`: Active, OneRoster, EmailedRoster, OffTheRoster, PanelOpen, Empty, NoMatch, Loading, CouldntLoad
- `Admin/Tutors/Attendance strip`: Default, AllAttended, MissedWeeks, ExcusedWeek, NoSessionsYet
- `Admin/Tutors/Detail`: Record, EditProfile, Saved, SaveDidntWork, Status, Schedule, RemoveTutor, DiscardEdits, RemoveDidntWork, Loading, CouldntLoad
- `Admin/Tutors/Overview`: MyTutors, Loading, CouldntLoad, FilterWithNoMatch, Onboarding, NoTutorsOnboarding, AllTutors, Missing, BulkSelection, EmailsCopied, EmailsNotCopied, ExportThisList, ExportSelectedRows, ReminderSent, ReminderDidntSend, ReminderSentToSelectedRows, SelectedRowsWerentReminded, AddOneTutor, FieldErrors, DuplicateEmail, AddDidntWork, ChooseACSV, ReadingTheFile, RowsNeedAttention, Done
- `Home/Inbox panel`: LeadTutor, Supervisor, Tutor, AllTab, EmptyUnread
- `Home/Notice message`: FillInOpen, FillInTaken, FillInsThisWeek, FeedbackReady, NewClip, AfterCancellation
- `Home/Overview`: Tutor, TutorLoading, TutorError, NewTutor, Onboarded, Waiting, LockedToolkitRow, Lead, LeadError, TutorInbox, CertificateEarned, LeadInbox, TutorMenu, LeadMenu, Supervisor, SupervisorFilter, SupervisorMissedSession, SupervisorLoading, SupervisorError, SupervisorInbox, SupervisorMenu
- `Home/Profile menu`: LeadTutor, Supervisor, Tutor
- `Home/Profile`: Empty, Complete, MissingAnswers, Saved, SaveFailed
- `Home/Students card`: Default, DuringTheSession, NoStudentHistory
- `Home/To do section (Supervisor)`: Default, KindCoaching, CallOffsFailed, KindMenuOpen, QuietDay, Busiest
- `Home/To do section`: Default, ToDoView, DoneView, ReflectionsOwed, Busiest, AllCaughtUp, CertificateEarned
- `Home/Today card (Lead tutor)`: LeadJoinOpens, LeadLive, LeadDoneEarlierToday, LeadNoSessionToday, LeadBeforeTheSession
- `Home/Today card`: BeforeTheSession, StartsSoon, StartingNow, Live, EndingSoon, Ended, TwoSessionsToday, FreeDay, TodayCanceled, SemesterOver, Loading, SessionsDidntLoad
- `Login/Before you start`: BeforeYouStart, RequiredBoxMissing, Saving, DidNotSave
- `Login/Login card`: Default, NoInvitation, LoggedOut, SessionEnded, LoginFailed, GooglePending, CleverPending
- `Login/Overview`: Login, NoInvitation, LoggedOut, SessionEnded, LoginFailed, GooglePending, CleverPending
- `Login/Try a demo`: Demo, NothingPicked
- `Research/AI accuracy/Agreement table`: LastWeek, AnExperiment, NothingDecided, NoMatch, Loading, CouldntLoad
- `Research/AI accuracy/Configurations table`: Recorded, NoneYet, Loading, CouldntLoad
- `Research/AI accuracy/Experiments table`: All, Running, NoneYet, NoMatch, Loading, CouldntLoad
- `Research/AI accuracy/Overview`: OpenReports, ReportOpen, ReportInTesting, ReportClosed, NoReports, Agreement, AreaOpen, AgreementOfAnExperiment, NoFlagsDecided, SpotCheck, SpotCheckDone, Experiments, ExperimentRunning, ExperimentFinished, NoClearDifference, ExperimentDraft, NewExperiment, NoExperiments, Configurations, NoConfigurations, Loading, CouldntLoad
- `Research/AI accuracy/Reports table`: Open, Closed, NoneOpen, NoMatch, Loading, CouldntLoad
- `Toolkit/Feedback/Feedback item`: TryNextClosed, SupervisorClosed, TryNextOpen, DoingWellOpen, SupervisorOpen, ExampleItems
- `Toolkit/Feedback/Feedback streak`: OnAStreak, NoTipTried
- `Toolkit/Feedback/Overview`: Current, Earlier, NewTutor, NoRecordings, Loading, LoadError
- `Toolkit/Reflections/AI note cleanup`: NoteFromTheSession, InReview, Kept, NoNote
- `Toolkit/Reflections/AI question block`: ReadingYourNotes, ReadingPastReflections, ReadingAPastTranscript, CheckingAPastRecording, QuestionReady
- `Toolkit/Reflections/Form feedback section`: Empty, RatedOnly, RatedWithComments, UnansweredOnSubmit
- `Toolkit/Reflections/No-show modal`: Form, ReasonOpen, Other, Error, Sent
- `Toolkit/Reflections/Overview`: Owed, Submitted, NewTutor, Loading, LoadError, WholeFlow, MissedSessionDecided
- `Toolkit/Reflections/Recording upload section`: Empty, Uploading, Failed, Uploaded, MissingOnNext, DidNotRecord
- `Toolkit/Reflections/Reflection charts card`: WithReflectionsOwed, CaughtUp
- `Toolkit/Reflections/Reflection due card`: Owed, CaughtUp, OneToWrite, NextIsOverdue
- `Toolkit/Reflections/Reflections table`: WithReflectionsOwed, CaughtUp, ToWriteEmpty
- `Toolkit/Reflections/Report card`: Empty, RecordingNo, RecordingYes, SubmitWithGaps, Sent
- `Toolkit/Reflections/Report what happened`: WholeFlow, ReportWhatHappened, RecordingYes, SubmitWithGaps, RecordingMissingOnSubmit, ReportSent
- `Toolkit/Reflections/Roster recap section`: OpenPendingAndSaved, Collapsed
- `Toolkit/Reflections/Session info card`: CarriedOver, MissingValues
- `Toolkit/Reflections/Student questions section`: Collapsed, Open, OpenWithAnswers, OpenWithError, Done, ReadOnly, ConcernChosen, CollapsedWithError
- `Toolkit/Reflections/Submitted modal`: Submitted, WithAnEscalation, FromReflections
- `Toolkit/Reflections/Whole session section`: Open, UnansweredOnSubmit, Rated2, Rated3, Rated5, RatedFollowUpUnansweredOnSubmit
- `Toolkit/Sessions/Add to roster modal`: NothingTyped, Found, PossibleMatch, Many, NoOne, NewStudent, NoLastName
- `Toolkit/Sessions/Add tutor modal (Lead tutor)`: NothingTyped, Found, SameName, SameNameOneHere, PossibleMatch, NoOne
- `Toolkit/Sessions/Assignments section`: Editing, NeedATutor, FillInTutor, BeforeTheStart, Folded, ReadOnly
- `Toolkit/Sessions/Checklist row`: Unchecked, Checked, WithSecondLine, TrackedStepWaiting, TrackedStepChecked
- `Toolkit/Sessions/Detail (Lead tutor)`: GetReady, SessionInfo, RosterBefore, Roster, RosterTutorAbsent, AddTutor, TutorAdded, RosterLoading, RosterFailed, AssignmentsBefore, Assignments, CopyAssignments, CopyRefused, AboveTheSchoolsNumber, EditAssignments, NeedATutor, Reassigned, NoOneToReassign, FillInArrived, GiveStudents, TwoLeads, StudentAdded, Peak, SaveFailed, RequestTutors, RequestSent, RequestFailed, RequestMessageEdited, WorkNoStudents, WorkWithStudents, WholeFlow
- `Toolkit/Sessions/Detail`: WholeFlow, GetReady, GetReadyFirstSession, GetReadySupervisorTip, GetReadyAssignmentsReady, SessionSwitcherTutor, SessionSwitcherOtherDay, WorkWithStudents, WorkBeforeAttendance, WorkAttendanceOpen, WorkEngagementOpen, WorkNoStudents, WorkLoading, WorkLoadError, WorkPeak, StudentPopupOpened, StudentPopupNoteEmpty, StudentPopupTyping, StudentPopupSaved, StudentPopupNoNotes, StudentPopupTipOpen, StudentPopupAllNotes, StudentPopupSaveFailed, StudentPopupTooLong, GoalCheckinReview, GoalCheckinUpdate, GoalCheckinSet, GoalCheckinCheck, GoalCheckinPlan, GoalCheckinSaveFailed, NeedHelpButton, NeedHelpRequest, NeedHelpRequested, RosterWalkIn, AddStudentFound, AddStudentPossible, AddStudentNew, RosterPopupMore, RosterEditName, RosterNameSaveFailed, RosterNameSaved, RosterReportMoved, RosterReportSendFailed, RosterReportSame, RosterSent, RosterOutcome, GoalExempt, GoalExemptPopup, GoalExemptHelped, GoalReportForm, GoalReportSendFailed, GoalReportSent, FewStudents, NeedHelpLead, SupervisorsAsked, FirstTimeNote
- `Toolkit/Sessions/Goal check-in section`: ProgressUpdate, EffortUpdate, ProgressSet, Strategy, StrategyListOpen, StrategyMissing, StrategyChosen, ProgressCheck, EffortCheck, BannerHidden, WriteYourOwn
- `Toolkit/Sessions/Overview`: OpenToYouSchedule, NothingOpen, Earlier, Taken, TakenBySomeoneElse, SignUpOneStep, SlotFilledWhileDeciding, SignUpSmallOverlap, SignUpBlockedByOverlap, SignedUp, CallOffMenu, CallOffForm, CallOffLate, CallOffSent, CallOffWithdraw, LeaveSlotMenu, LeaveSlotForm, LeaveSlotSent, CallOffExcused, ScheduleCalendar, ScheduleCalendarNextWeek, ScheduleCalendarCalledOff, ScheduleCalendarSignUps, ScheduleCalendarBusy, ScheduleCalendarMax, CalendarSyncOpen, CalendarSwap
- `Toolkit/Sessions/Request tutors panel (Lead tutor)`: AlreadySent, LateInTheSession, DidNotSend
- `Toolkit/Sessions/Roster changes section`: WalkIn, WalkInOnAPhone, PopupMore, EditName, NameSaved, ReportMoved, ReportSame, Sent, Outcome
- `Toolkit/Sessions/Roster section (Lead tutor)`: BeforeTheStart, TutorAbsent, Empty
- `Toolkit/Sessions/Student modal`: NoteEmpty, Typing, Saved, SaveFailed, TooLong, TipOpen, EveryConfidence, NoNotesYet, AllNotes, Goals, GoalsChecked, GoalsEmpty, NoPastNotes, PastNotes, PastNotesOpen, PastNotesFourOrMore, AllPastNotesShown
- `Toolkit/Sessions/Student table`: ToDo, Done, BeforeAttendance, Absent, AttendanceListOpen, EngagementListOpen, NoStudents, Loading, LoadError, Peak
- `Toolkit/Students/Overview`: StudentsList, NoMatch, Loading, LeadView
- `Toolkit/Students/Students table`: AllStudents, NeedsSupport, EligibleForReward, Loading, NoMatch
- `Training/Clips/Detail`: Clip, Comments, LikedAndSaved, Ended, FirstToComment, NoTranscript, VideoError, Loading, LoadError, Gone
- `Training/Clips/Overview`: Library, SeeAll, Filtered, Saved, SavedEmpty, FirstVisit, Loading, LoadError
- `Training/Clips/Suggest a clip`: Pick, TimeNotRead, Describe, AnswersMissing, NotSent, Sent, NoRecordings, NoTranscript, Loading, LoadError
- `Training/Lessons/Detail`: Lesson, AnswerTooShort, ReadingTheAnswer, FeedbackToRate, RatingPicked, RatingSubmitted, AllFeedbackUsed, FeedbackDidntCome, Loading, CouldntLoadThisLesson, SaveAndExitDidntSave, CheckYourself, DoneLessonReopened
- `Training/Lessons/Overview`: Lessons, ManyLessonsAssigned, FirstVisit, NothingAssigned, EveryLessonDone, Loading, CouldntLoadLessons, FilterWithNoMatch, LessonComplete
- `Training/Onboarding/Detail`: BeforeYouStart, BeforeStudentsJoin, Tutoring, TutoringRegularData, Reflect, ModuleDone, DoneModuleReopened, Loading, CouldntLoadThisModule, SaveAndExitDidntSave, QuizNotQuite, QuizSelectAll, QuizDone, DuringASession, AfterASession, QuizDoneFinishes
- `Training/Onboarding/Overview`: Onboarding, NotStarted, LessonsLeft, OneStepLeft, Loading, Done, DoneModulesOpen, LeadTutor, FinishedModule
<!-- screens:end -->
