# Log-in, onboarding and training: findings

Ticket #4232, under spec #4228. Fifteen findings, most helpful first: **11 bugs, 3 refinements, 1 idea**.

- **Bug:** breaks one of our rules, or has one obviously right look.
- **Refinement:** same content and features, clearer.
- **Idea:** changes a step, or adds or removes something.

Each picture shows today beside proposed. "Proposed" is the live story with the change made in a throwaway copy, using our own components and tokens. No product file changed. The story tests were not run against the proposals; tests that assert the old behavior or wording would need updating, most of all for 2.

New wording in 2, 4, 6 and 14 is a draft for Bill to check.

File paths below start at `design-system/src/`.

---

## 1. Save and exit keeps your answer

![Today the answer is gone after Resume; proposed it is kept](01-answer-kept.png)

- **Kind:** bug
- **Who it helps:** every tutor who leaves a lesson partway. Save and exit is on every step and says the work is saved. Today their words are gone.
- **Evidence:** in the Lessons "Whole flow" story, type an answer, see "Saved", choose Save and exit, then Resume. The starting text is back, and so are section 3 and the old progress. Spec #4228 story 4 and #3337 stories 1, 16 and 28 ask for work to be kept. Onboarding modules already keep it.
- **Change:** keep each lesson's answers, finished sections and place, and restore them on Resume.
- **Size:** small. `flows/training/lessons/useLessonSession.js` (`openLesson` resets everything).
- **Also touches:** Take a lesson, Try again when my answer did not save. Stories hold data in memory, so this is the story's behavior, not proof that a live app loses work. It is still what engineers would copy.

## 2. Next says what it's waiting for

![Next stays pressable and gives its reason when pressed](02-next-says-why.png)

- **Kind:** bug
- **Who it helps:** every tutor, on most question steps. Today Next is gray with no reason. In one case a note opens by itself and covers the AI feedback the tutor is being asked to rate; at 375 it hides nearly all of what is on screen.
- **Evidence:** Disabled pattern, "Keep actions enabled and explain what is missing when pressed." Forms pattern, "Keep the submit button enabled and let it show what is missing."
- **Change:** Next still waits, as the Flow pages say. It stays pressable, and pressing it opens the same "Before you go on" note with the reason: "Write your answer in a full sentence", "Pick an answer", "Pick the right answer", "Rate the AI feedback on this answer", "Write your answer". It is disabled only while the AI is reading. Get feedback on a short answer also gets a message where it has none today (lesson "Prompting Students to Explain", Reflect).
- **Size:** medium. `LessonView.jsx`, `QuestionBlock.jsx`, `OnboardingModuleView.jsx`, and the story tests that expect a disabled Next.
- **Also touches:** steps 4 and 5 of the Take a lesson Flow page, where a rating "unlocks" Next and dismisses the note. The page and the Disabled pattern disagree here. This keeps the page's wait and follows the pattern on how it shows, so the page's wording changes if Bill says yes.

## 3. Onboarding opens on what to do next

![The current module leads the page in the Lessons card](03-onboarding-next-step.png)

- **Kind:** refinement
- **Who it helps:** every new tutor, each time they come back during onboarding. The one thing to do is a gray button on row 5 of a table.
- **Evidence:** Lessons and Home both lead with the next step. Onboarding is the odd one out.
- **Change:** put the card Lessons already uses above Progress: "Continue · module 5 of 10", Helping Students, 15 min, Continue module as the page's one Primary. The row keeps its status and link and drops its button.
- **Size:** small. `OnboardingPage.jsx`, `LessonsTopCard.jsx`. Seen at 1440 and 1024, light and dark.
- **Also touches:** Finish my onboarding modules, Finish onboarding to unlock sign-up. The table moves down about 100px.

## 4. "Module done" counts the lessons too

![Module done now names modules and lessons left](04-module-done-count.png)

- **Kind:** bug
- **Who it helps:** every new tutor, up to ten times. It says "Five modules to go before you can sign up", but three lessons are needed too. After module 10 with lessons left, it doesn't mention them at all.
- **Evidence:** the Onboarding page says sign-up opens "after all 15 steps", and Home counts the same 15.
- **Change:** "Five modules and three lessons to go before you can sign up for sessions. Next up is Tutoring Tools." The two headings "Module 5 of 10 done" and "Module done" become one.
- **Size:** small. `moduleSteps.js` (`leftAfter`), `OnboardingModuleView.jsx`, which needs the number of lessons left passed in.
- **Also touches:** step 7 of the Finish my onboarding modules Flow page.

## 5. Start next module fits on a phone

![At 375 both footer buttons are whole](05-phone-footer.png)

- **Kind:** bug
- **Who it helps:** anyone finishing a module on a phone. The main button is cut in half.
- **Evidence:** Common actions says that when two labels don't fit one row, the footer grows to hold both. The buttons stack, but the footer keeps one row's height.
- **Change:** make the footer's height a minimum, with `--stack-md` above and below. One row stays 52 high.
- **Size:** small. `flows/shared/FlowShell.jsx`.
- **Also touches:** every Flow on FlowShell: Reflection, Report, No-show and the session. The Frame page says the footer is "one row high"; it needs the same exception Common actions has.

## 6. A wrong pick in a lesson gets an answer

![A lesson says Not quite, as onboarding quizzes do](06-wrong-pick.png)

- **Kind:** idea. The code says no board ever drew this state.
- **Who it helps:** every tutor who picks wrong. Nothing happens and Next works, so they can leave thinking they were right.
- **Evidence:** onboarding quizzes answer a wrong pick with "Not quite", a reason, and "Pick again." #3769 describes that quiz as being like a lesson's check-yourself question.
- **Change:** add "Not quite. Pick again." under the options. Next still works. A reason per option would teach more, but someone has to write those.
- **Size:** small. `QuestionBlock.jsx`.
- **Also touches:** Take a lesson. The picked option keeps its ✓; see For #4222.

## 7. A failed save says so where you'll see it

![The save error moves to the top in the error color](07-save-failed-on-top.png)

- **Kind:** bug
- **Who it helps:** tutors on a weak connection. At 520 wide the message is below the visible page, so Save and exit seems to do nothing.
- **Evidence:** Errors pattern, "Show a rejected submit as a danger SectionMessage at the top of the form." Before you start already does.
- **Change:** move the message to the top and make it danger. Same words.
- **Size:** small. `LessonView.jsx`, `OnboardingModuleView.jsx`.
- **Also touches:** #4208, in hand, brings a message into view. This is only its place and color.

## 8. The first and last buttons do what they say

![The last button names where it goes, and Back rests on step one](08-ends-that-work.png)

- **Kind:** bug
- **Who it helps:** tutors rereading a finished module or lesson, and anyone on a lesson's first step.
- **Evidence:** Frame and Disabled both say Back is disabled on the first step. In a finished module the last step ends on a dead Next; in a finished lesson the last Next leaves for Lessons.
- **Change:** "Back to onboarding" and "Back to lessons" on the last step. Back disabled on step one. A finished Reflect drops "Your answer finishes this module."
- **Size:** small. `LessonView.jsx`, `OnboardingModuleView.jsx`.
- **Also touches:** Review a lesson I finished.

## 9. The question is as big as it matters

![The question is heading size while you answer](09-question-size.png)

- **Kind:** refinement
- **Who it helps:** every tutor on every written question. The question is a small label while they answer it, then grows once they no longer can.
- **Evidence:** Reflect and the quizzes show the question at heading size throughout.
- **Change:** use that heading here too, with the field's own label kept for screen readers.
- **Size:** small. `QuestionBlock.jsx`.
- **Also touches:** the proposed side of 1, 2, 7 and 13 shows it.

## 10. The title's focus ring is ours, and whole

![The title has the PLUS focus ring with no cut edge](10-title-focus-ring.png)

- **Kind:** bug
- **Who it helps:** keyboard users, on every step of every lesson and module.
- **Evidence:** Accessibility, "The ring is the same on every interactive element." Today it is the browser's own box, with its top cut off.
- **Change:** draw the ring with `--ds-border-focused` and leave room for it at the top.
- **Size:** small. `flows/shared/FlowShell.jsx`.
- **Also touches:** every Flow on FlowShell that moves focus to its title.

## 11. Profile and Slack are optional on both pages

![Onboarding uses Home's word, Optional](11-optional-is-optional.png)

- **Kind:** bug
- **Who it helps:** new tutors deciding what they must do. Home says "Optional"; Onboarding says "Also before your first session" about the same two.
- **Evidence:** the Get started as a new tutor Flow page calls the profile optional. Nothing I found says Slack is required.
- **Change:** title it "Optional" on Onboarding.
- **Size:** small, one line. `OnboardingPage.jsx`.
- **Also touches:** nothing. If Slack is in fact required, Home is the page to fix.

## 12. One name for a competency, one look for its link

![Both links say competency and look alike](12-one-word-one-link.png)

- **Kind:** refinement
- **Who it helps:** tutors moving between Lessons and Clips, which share the same eight groups.
- **Evidence:** one page says "skill" and underlines the link; the other says "competency" and looks like a button. The design system glossary's term is "Competency tag", and it lists "skill tag" as one to avoid.
- **Change:** "Clips in this competency" and "Lessons in this competency", both a Link.
- **Size:** small. `SkillGroup.jsx`, `ClipLibrarySection.jsx`.
- **Also touches:** Find a lesson to take, Browse session clips.

## 13. Say it once

![Repeated facts removed from three steps](13-said-once.png)

- **Kind:** bug
- **Who it helps:** tutors reading a message in a hurry.
- **Evidence:** content language guide, "Say each fact once per view." "Nothing used" shows twice on a short answer and when feedback doesn't come. "Quiz · done" sits on top of "Quiz done".
- **Change:** drop the second one.
- **Size:** small. `QuestionBlock.jsx`, `OnboardingModuleView.jsx`.
- **Also touches:** Go on when the AI feedback does not come.

## 14. Two messages that say what to do

![Clips error and empty Done tab say what to do](14-messages-that-help.png)

- **Kind:** bug
- **Who it helps:** tutors whose clips don't load, and new tutors opening Done.
- **Evidence:** the Errors pattern asks what happened and what to do. Lessons says "Check your connection and try again." with a Primary button; Clips says "Something went wrong". Empty Done has no explanation, and the code notes that its copy is waiting on a ruling.
- **Change:** Clips uses the Lessons wording and button. Done adds "Lessons show up here once you finish them." One module says "judgement"; American spelling is "judgment" (not pictured).
- **Size:** small. `ClipLibrarySection.jsx`, `LessonsPage.jsx`, `moduleFixtures.js`.
- **Also touches:** nothing else.

## 15. A lesson has the same facts everywhere

![Home and Training agree on time and next lesson](15-same-lesson-same-time.png)

- **Kind:** bug, in the sample data
- **Who it helps:** anyone who reads the stories as the product, and engineers who copy them.
- **Evidence:** Home says Using Motivational Strategies takes 12 min; Training says 14. After onboarding, Home suggests Building Cultural Competence next, a lesson onboarding includes.
- **Change:** Home uses Training's times and suggests Supporting a Growth Mindset, 13 min.
- **Size:** small. `flows/home/fixtures.js`.
- **Also touches:** Home stories. Reading both pages from one list would stop it coming back.

---

## For #4222

- **Card as a button:** its contents center vertically, so a one-line title sits 10px lower than a two-line one beside it (Lessons and Clips).
- **FooterActions:** with a link on the left it never stacks, so "Finish module" is cut to "Finis…" at 375 and "Finish mod…" at 520.
- **RadioGroup, soft:** no way to mark only the picked option wrong. A wrong pick keeps its ✓, and `invalid` reddens every option, the right one included.
- **Sidebar inner rows:** a section name is cut once it gets a tick ("Tools for supporting stu…").
- **FieldSet and Checkbox:** error text starts under the box, not under the label (Before you start).
- **CompetencyTag:** cuts "Manage and Understan…" inside a clip card.

## Seen and left alone

- **Log-in's three equal gray buttons.** The Login card rule says Google and Clever are equal and the card has no Primary.
- **Google's G in one color.** The Login card page describes a multicolor one, but the repo has no such picture to use.
- **Home, Onboarding, Lessons and Clips scroll sideways at 375.** The Grid page sets 768 as the narrowest width to design for. Spec #4228 story 6 asks for 375, so this is asked on #4228.
- **Saving a clip and Module 11.** Their Flow pages say "Not built yet".
- **"(required)" beside a single checkbox.** Too small to be worth a picture.
