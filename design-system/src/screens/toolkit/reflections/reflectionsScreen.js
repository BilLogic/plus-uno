import FLOW_PARTS_DATA from "@/flows/flow-parts.json";
import screenStoriesRaw from "./ReflectionsScreen.stories.jsx?raw";

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return "";
    const body = block.split("\n").map((line) => line.replace(/^\s*\*\s?/, "")).join("\n").trim();
    return body.split("\n\n")[0].replace(/\s+/g, " ").trim();
}

export const REFLECTIONS_PURPOSE = purposeOf(screenStoriesRaw);

export const REFLECTIONS_PARTS = [
    {
        name: "Reflections table",
        purpose: FLOW_PARTS_DATA.Toolkit.ReflectionsTable.description,
        docsId: "screens-toolkit-reflections-reflections-table--docs",
    },
    {
        name: "Reflection charts card",
        purpose: FLOW_PARTS_DATA.Toolkit.Charts.description,
        docsId: "screens-toolkit-reflections-reflection-charts-card--docs",
    },
    {
        name: "Reflection due card",
        purpose: FLOW_PARTS_DATA.Toolkit.DueBanner.description,
        docsId: "screens-toolkit-reflections-reflection-due-card--docs",
    },
];

export const REFLECTIONS_STATES_PREFIX = "screens-toolkit-reflections-states";
