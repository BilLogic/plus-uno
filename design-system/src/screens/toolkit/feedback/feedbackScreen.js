import FLOW_PARTS_DATA from "@/flows/flow-parts.json";
import screenStoriesRaw from "./FeedbackScreen.stories.jsx?raw";

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return "";
    const body = block.split("\n").map((line) => line.replace(/^\s*\*\s?/, "")).join("\n").trim();
    return body.split("\n\n")[0].replace(/\s+/g, " ").trim();
}

export const FEEDBACK_PURPOSE = purposeOf(screenStoriesRaw);

export const FEEDBACK_PARTS = [
    {
        name: "Feedback item",
        purpose: FLOW_PARTS_DATA.Toolkit.FeedbackItem.description,
        docsId: "screens-toolkit-feedback-feedback-item--docs",
    },
    {
        name: "Feedback streak",
        purpose: FLOW_PARTS_DATA.Toolkit.FeedbackStreak.description,
        docsId: "screens-toolkit-feedback-feedback-streak--docs",
    },
];

export const FEEDBACK_STATES_PREFIX = "screens-toolkit-feedback-states";
