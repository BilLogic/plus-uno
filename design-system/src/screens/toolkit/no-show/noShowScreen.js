import FLOW_PARTS_DATA from "@/flows/flow-parts.json";
import screenStoriesRaw from "./NoShowScreen.stories.jsx?raw";

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return "";
    const body = block.split("\n").map((line) => line.replace(/^\s*\*\s?/, "")).join("\n").trim();
    return body.split("\n\n")[0].replace(/\s+/g, " ").trim();
}

export const NO_SHOW_PURPOSE = purposeOf(screenStoriesRaw);

export const NO_SHOW_PARTS = [
    {
        name: "No-show modal",
        purpose: FLOW_PARTS_DATA.Toolkit.NoShowForm.description,
        docsId: "screens-toolkit-no-show-no-show-modal--docs",
    },
];

export const NO_SHOW_STATES_PREFIX = "screens-toolkit-no-show-states";
