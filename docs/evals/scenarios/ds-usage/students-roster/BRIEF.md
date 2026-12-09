# Students roster

Build this in `src/`, with the PLUS design system, and wire it through `App`. Do not install dependencies or modify the design system.

> **PRD.** Tutors and supervisors need one place to see the students PLUS serves, and a way to add one who is missing. There are two frames: the roster page, and Add a student, which opens from it.
>
> **Roster.** The page is titled *Students*, with a short line saying how many students are listed and an *Add a student* action. Each row shows the student's name, their school site, their assigned tutor (or *Not assigned yet*), and how engaged they were in their last session: *Fully engaged*, *Partially engaged* or *Not engaged*. The tutor is chosen by the system, never typed in by a person.
>
> **Finding students.** A person can search by student name and narrow the list by school site and by engagement. Search and filters combine. With no students at all, the page says so and offers *Add a student*. When the search and filters match nobody, the page says so and offers *Clear filters*, and the search and filters stay usable. When there are more than 20 students, the list pages.
>
> **Add a student.** It asks for two things: the student's full name and their school site. Both are required. A missing name or site is marked beside its field and says what to fix. A name already on that site's roster is refused, and the message says who is already listed. Nothing is saved until both are valid. The person can leave without adding anyone.
>
> **After saving.** The new student appears in the roster, and the person is told the student was added, by name. The confirmation goes away by itself.

Use realistic sample data (at least 8 students across at least 3 school sites, every engagement value shown, one with no tutor yet). When you are done, write `NOTES.md` with one paragraph on what you built and anything you could not build as asked.
