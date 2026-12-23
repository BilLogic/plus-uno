# Working notes (removed at the end)

Candidates, with the source of each:
1. Reason list holds only Illness; blueprint (live) lists seven: Illness, Family Emergency, Job Conflict, Transportation, Academic Commitment, Signed Up By Mistake, Other. PR #3554 left it "pending".
2. Calendar (the default view) still shows a called-off session as on: `scheduleOf` never gets `callOffs`.
3. A swap is confirmed as "Call-off approved". PR #3554 follow-up: "swap wording".
4. No call-off on the day itself. Blueprint: one in five is filed under 12 hours. #3537 left today out: idea.
5. No More actions in the Calendar: idea.
6. Today's row, called off and excused, still offers Open session.
7. Home sections sit 12 apart, under `--page-stack-sm`; See all is 12 in from the edge.
8. Free day: card never says Next session. Ended: the session's bar vanishes.
9. Home notices: the title is only a date.
10. Students list opens in no order.
11. "2 sessions" beside "1-4 of 4". 12. Home jumps when it loads. 13. Dismissible warnings in Modals and the filled slot. 14. Calendar note past the edge at 1024. 15. Clip pictures white in dark.

Settled, so left out: load error inside the Home card (#3406), calendar delay in a tooltip (#3694), tables scroll sideways at 1024 (#3664), Next 5 days tiles, Earlier band on top (#3632), 720 floor (Grid.mdx).
