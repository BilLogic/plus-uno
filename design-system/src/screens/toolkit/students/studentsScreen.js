import FLOW_PARTS_DATA from "@/flows/flow-parts.json";
import screenStoriesRaw from "./StudentsScreen.stories.jsx?raw";

export function purposeOf(src) {
    const block = src.match(/\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\s*export\s+default/)?.[1];
    if (!block) return "";
    const body = block.split("\n").map((line) => line.replace(/^\s*\*\s?/, "")).join("\n").trim();
    return body.split("\n\n")[0].replace(/\s+/g, " ").trim();
}

export const STUDENTS_PURPOSE = purposeOf(screenStoriesRaw);

export const STUDENTS_PARTS = [
    {
        name: "Students table",
        purpose: FLOW_PARTS_DATA.Toolkit.StudentsList.description,
        docsId: "screens-toolkit-students-students-table--docs",
    },
];

export const STUDENTS_STATES_PREFIX = "screens-toolkit-students-states";
