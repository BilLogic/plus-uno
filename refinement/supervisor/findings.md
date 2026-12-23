# The supervisor's work and moving around the app: findings

For [#4233](https://github.com/BilLogic/plus-uno/issues/4233), under [#4228](https://github.com/BilLogic/plus-uno/issues/4228). Seen on `main` at `e89f48f`.

17 findings: 11 bugs, 5 refinements, 1 idea. They are ranked by how many people meet each one, how often, and how much fixing it helps. Every "Proposed" picture is the live story with the change made in a throwaway copy, using our own components and tokens. No product file changed. The throwaway changes were not linted or unit tested.

**What already works and should stay:** Excuse, with its Undo timer and "Make Kofi lead" in the same Flag. Focus moving to the next call-off after a decision. Load failures that say what to do. "No match" naming what was searched. Dark mode at every width.

| # | Finding | Kind | Size |
|---|---|---|---|
| 1 | On a phone, confirmations land off the screen | bug | S–M |
| 2 | Unexcused, Approve, Decline and Remove finish without a word | bug | M |
| 3 | Remind messages tutors who owe nothing | bug | S |
| 4 | The Sidebar in the app isn't the one its screens are drawn with | bug | S |
| 5 | Home's loudest button is not its most urgent | refinement | S |
| 6 | The decision Panel says things twice, away from the buttons | refinement | M |
| 7 | Name the new lead from Home | idea | M |
| 8 | Coaching opens looking filtered | refinement | S–M |
| 9 | My tutors has no order | refinement | S |
| 10 | The date floats away from the greeting | bug | S |
| 11 | Unexcused is red in Coaching and yellow in Sessions | bug | S |
| 12 | Two stories about how a new tutor logs in | bug | S |
| 13 | "Profile saved" names the wrong field | bug | S |
| 14 | Edit and Save drop the keyboard's place | bug | S |
| 15 | University is typed by hand when editing | refinement | S |
| 16 | Import problems can't be read on a phone | bug | S–M |
| 17 | Flag areas are in title case | bug | S |

## 1. On a phone, confirmations land off the screen (bug)

![](01-confirmations-off-screen-on-a-phone.png)

- **Who it helps:** any supervisor on a phone. They press Remind, Save or Excuse and see nothing, so they press again or give up. Undo is out of reach too.
- **Evidence:** at 375 the "Reminder sent" and "Profile saved" Flags sit at 377 to 736, past the right edge. With the Panel open, the Excused Flag and its Undo sit at -392 to -33. The Notifications pattern puts Flags "at the top right", where the person will see them. The page being 720 wide is a written rule and stays; a Flag isn't page content.
- **Change:** draw these Flags in the frame's overlay layer (`OverFrame` in `flows/shared/FrameOverlay.jsx`), as Modals already are. In `ApprovalsTable.jsx`, don't move the Flag aside for the Panel under 768.
- **Cost:** on a phone the Flag covers the Panel's header until it leaves or is closed.
- **Also touches:** Coaching, Add tutors, and the tutor's Lessons and session screens place Flags the same way. I measured only the supervisor's.

## 2. Unexcused, Approve, Decline and Remove finish without a word (bug)

![](02-decisions-that-finish-in-silence.png)

- **Who it helps:** every supervisor who decides call-offs. Unexcused counts against a tutor, and a slip can't be taken back. Excuse, the gentler choice, has a confirmation and Undo.
- **Evidence:** the Notifications pattern: "Offer Undo on a Flag with a timer, and commit when it ends." [PR #3548](https://github.com/BilLogic/plus-uno/pull/3548) raised this gap for Bill and I found no answer.
- **Change:** the same Flag for all four. Remove tutor gets no Undo, because it already asks first. The words in the picture are a proposal.
- **Also touches:** the decision is sent when the Flag ends, as Excuse does now, so the count and the tutor's Inbox update wait for it.

## 3. Remind messages tutors who owe nothing (bug)

![](03-remind-goes-to-tutors-who-owe-nothing.png)

- **Who it helps:** tutors, who get told off for work they did; and supervisors, whose reminders stop being believed.
- **Evidence:** pick three tutors, two of them with "—" under Missing, and the Flag says "To 3 tutors in Slack". The Flow is named "Remind tutors who owe work". Sessions already counts only the rows an action applies to ("Excused, 2").
- **Change:** "Remind, 1" sends to those who owe. It goes away when nobody selected owes anything.
- **Also touches:** `TutorsPage.jsx` (`handleBulkRemind`) and that Flow's page and test.

## 4. The Sidebar in the app isn't the one its screens are drawn with (bug)

![](04-two-sidebars-for-one-supervisor.png)

- **Who it helps:** every supervisor, on every page. They see Compliance, a second Reflections and Groups, and Coaching, their daily queue, drops to the bottom.
- **Evidence:** Home and Admin on their own show Coaching, Tutors, Sessions, Students, as ruled in [#3125](https://github.com/BilLogic/plus-uno/issues/3125). `AppFlow.jsx` passes the right rows and also `user="supervisor"`, which adds the old set from `sidebarConfig.js`.
- **Change:** stop passing `user` there, or bring `sidebarConfig.js` up to date. The second also fixes the Sidebar's own examples.
- **Also touches:** the App journey and Move between areas stories.

## 5. Home's loudest button is not its most urgent (refinement)

![](05-the-loudest-button-is-not-the-most-urgent.png)

- **Who it helps:** every supervisor opening Home. The only filled button is Prep debrief, due at 3:00 PM. The 2:10 PM session with no lead, 18 minutes away, sits above it in gray.
- **Evidence:** our own guidance keeps Primary for the main action. Here it marks a kind of task, so it points the wrong way.
- **Change:** make Prep debrief a Default button. The order and the due tags then carry the urgency.
- **Also touches:** one value in `flows/home/fixtures.js`. If 7 is approved, Make Kofi lead becomes the one filled button.

## 6. The decision Panel says things twice, away from the buttons (refinement)

![](06-the-decision-panel-repeats-itself.png)

- **Who it helps:** supervisors deciding a call-off minutes before a session. "No lead" is said three times and "Leah Park fills in" twice, while what each button does is listed apart from it.
- **Evidence:** `language.md`: "Say each fact once per view." The Common actions pattern: a Panel's footer is `FooterActions`.
- **Change:** say each fact once, put each result right above its button, and use `FooterActions`.
- **Also touches:** `ApprovalsTable.jsx` and all three kinds of request. Checked at 1024, 375 and dark.

## 7. Name the new lead from Home (idea)

![](07-name-the-new-lead-from-home.png)

- **Who it helps:** a supervisor with a session starting without a lead. Home says "Kofi Mensah can lead" but offers only Excuse and Unexcused, so the urgent fix is a page away.
- **Evidence:** the Flow is called "Name a new lead before deciding a lead's call-off", and Sessions already has this button.
- **Change:** the row offers Make Kofi lead first, then the decision.
- **Case against it:** someone who wants to decide first must go to Sessions, and Home's rows become two steps. If Home should only point to work, leave it out and do 5 alone.
- **Also touches:** `ToDoSectionSupervisor.jsx`, and Home and Sessions must share the result.

## 8. Coaching opens looking filtered (refinement)

![](08-coaching-opens-looking-filtered.png)

- **Who it helps:** supervisors opening their review queue. It shows a lit filter, "14 of 70" and Reset filters before they touch anything, as if something is hidden. At 1024 the filters split apart.
- **Evidence:** Sessions says "Scope: My tutors" and Tutors says "View: My tutors", both unlit. Coaching says "Scope: Mine · CMU, A to K".
- **Change:** "Scope: My tutors", unlit, with count and Reset only once something is filtered. The filters wrap together. Its empty search should also name what was searched, as the other two do.
- **Also touches:** `FlagsTable.jsx`. The tutor range stays in the menu.

## 9. My tutors has no order (refinement)

![](09-my-tutors-has-no-order.png)

- **Who it helps:** supervisors looking for one person among 28. The list opens unsorted, with no arrow to say so.
- **Evidence:** All tutors, on the same screen, opens by last name with an arrow.
- **Change:** the same starting order for both.
- **Another view:** most urgent first may serve better, but then the list must say so.
- **Also touches:** `useTutorsSession.js` and `TutorsPage.jsx`.

## 10. The date floats away from the greeting (bug)

![](10-the-date-floats-away-from-the-greeting.png)

- **Who it helps:** everyone, every day, a little. The date belongs to the greeting and reads as loose text.
- **Evidence:** the title's own bottom margin adds to the stack's gap, so the space is doubled. Other page headers don't do this.
- **Change:** drop the extra margin.
- **Also touches:** the tutor's Home (`HomePage.jsx`) has the same cause.

## 11. Unexcused is red in Coaching and yellow in Sessions (bug)

![](11-unexcused-has-two-colors.png)

- **Who it helps:** supervisors who work in both. The same word looks like two levels of trouble.
- **Evidence:** the Indicators pattern asks for one meaning per appearance, and #3125 asks for one way of holding tutors to account.
- **Change:** Coaching takes the Sessions look: yellow for Unexcused, gray for the rest.
- **Also touches:** `DECISION_APPEARANCE` in `FlagsTable.jsx`.

## 12. Two stories about how a new tutor logs in (bug)

![](12-two-stories-about-the-invite.png)

- **Who it helps:** supervisors answering "how do I get in?". The form says the tutor logs in with Google. The Flag then says the invite is "to set a password".
- **Evidence:** the Log in Flow has no password.
- **Change:** the Flag says what the form says.
- **Also touches:** one line in `TutorsPage.jsx`.

## 13. "Profile saved" names the wrong field (bug)

![](13-profile-saved-names-the-wrong-field.png)

- **Who it helps:** anyone editing a record. Change only the Slack email and it says "Preferred name is now 'Ben.'", which reads like a mistake.
- **Change:** name the field that changed, with "and 2 more" when there are several.
- **Also touches:** `TutorRecordPage.jsx` and its test, which checks today's words.

## 14. Edit and Save drop the keyboard's place (bug)

![](14-the-keyboard-loses-its-place.png)

- **Who it helps:** people who use a keyboard or a screen reader. After Edit, and again after Save, focus is on nothing and Tab starts from the top of the page.
- **Evidence:** measured: focus is on the page body both times. WCAG 2.4.3, Focus Order.
- **Change:** Edit goes to First name. Save goes back to Edit. Checked by keyboard, not with a real screen reader.
- **Also touches:** `TutorRecordPage.jsx`; Cancel should do the same.

## 15. University is typed by hand when editing (refinement)

![](15-university-is-typed-by-hand.png)

- **Who it helps:** supervisors, and whoever relies on the list. "Carnegie Melon" saves. University also decides which supervisor a tutor gets, so a typo can matter later.
- **Evidence:** Add tutors uses a list for this, and the CSV import stops this same typo.
- **Change:** the same Select in both places.
- **Also touches:** `TutorRecordPage.jsx`.

## 16. Import problems can't be read on a phone (bug)

![](16-import-rows-unreadable-on-a-phone.png)

- **Who it helps:** the few who import on a phone. The Issue column breaks words every few letters, and names are cut to "Leah …".
- **Change:** under 768, put the issue under the name, and let the file's row wrap.
- **Also touches:** `AddTutorsModal.jsx`. Wider screens stay as they are.

## 17. Flag areas are in title case (bug)

![](17-flag-areas-in-title-case.png)

- **Who it helps:** everyone reading Coaching, a little. "Assigned Student Coverage" looks like a product name.
- **Evidence:** our content rules use sentence case everywhere.
- **Change:** "Assigned student coverage", and so on.
- **Also touches:** `AREAS` in the coaching fixtures. If the live service sends these names, change them there.

## For #4222

- **Modal:** opens with focus on Close even when it holds a form. The Forms pattern says "Focus goes to the first input". (`Modal.jsx`, seen in Add tutors)
- **Breadcrumb:** in the page's top bar, a lone crumb is cut to one letter ("T…", "H…") with over 700 of free width: the text gets 18 of the 45 it needs. (Sidebar closed and AI chat stories, 1440 and 1024)
- **Sidebar tab:** the count on an open row runs under its close button ("Finish your profile 2 of 3"). (Sidebar, Inner task open row)
- **Dynamic table:** a load error keeps the column headers and has no box, while empty and no-match replace the whole table. (Tutors, Coaching)
- **Dynamic table:** the row whose Panel is open turns strong yellow, which competes with the yellow "needs attention" tags in it. (Sessions)
- **Icon:** `file-csv` is wider than its space and crowds the file name. (Add tutors)
- **Select:** the open list has an empty strip under its last option. (University, picture 15)

## Decided on #4228

Sample data disagreed between screens. Bill decided on 23 Dec; neither is changed in the product yet.

- **Garfield, Thursday 2:10 PM** has enough tutors and needs a lead. Home stops counting it as looking for a fill-in and says it needs a lead. Do this with 5 or 7.
- **Diego Alvarez** has 1 unexcused call-off this term everywhere. Admin Sessions changes from 0 to 1, so the "Makes … this term" words for Diego follow from 1.
