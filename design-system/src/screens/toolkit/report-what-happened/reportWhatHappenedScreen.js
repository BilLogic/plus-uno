import FLOW_PARTS_DATA from "@/flows/flow-parts.json";
import screenStoriesRaw from "./ReportWhatHappenedScreen.stories.jsx?raw";

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return "";
    const body = block.split("\n").map((line) => line.replace(/^\s*\*\s?/, "")).join("\n").trim();
    return body.split("\n\n")[0].replace(/\s+/g, " ").trim();
}

export const REPORT_WHAT_HAPPENED_PURPOSE = purposeOf(screenStoriesRaw);

export const REPORT_WHAT_HAPPENED_PARTS = [
    {
        name: "Report card",
        purpose: FLOW_PARTS_DATA.Toolkit.ReportForm.description,
        docsId: "screens-toolkit-report-what-happened-report-card--docs",
    },
];

export const REPORT_WHAT_HAPPENED_STATES_PREFIX = "screens-toolkit-report-what-happened-states";
