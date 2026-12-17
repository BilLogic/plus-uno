import ReportFlow from '@/flows/toolkit/report/ReportFlow.jsx';
import React from "react";
import { expect, userEvent, within } from "storybook/test";

import ScreenPage from "@/storybook-docs/flow-parts/ScreenPage.jsx";
import * as reportStates from "./Report.stories.jsx";
import {
    REPORT_WHAT_HAPPENED_PARTS,
    REPORT_WHAT_HAPPENED_PURPOSE,
    REPORT_WHAT_HAPPENED_STATES_PREFIX,
} from "./reportWhatHappenedScreen.js";

const renderScreenDocs = () => (
    <ScreenPage
        name="Report what happened"
        area="Toolkit"
        purpose={REPORT_WHAT_HAPPENED_PURPOSE}
        stories={reportStates}
        defaultState="WholeFlow"
        parts={REPORT_WHAT_HAPPENED_PARTS}
        statesStoryPrefix={REPORT_WHAT_HAPPENED_STATES_PREFIX}
    />
);

/**
 * Toolkit › Report what happened: the form a tutor sends instead of a reflection when the session did not happen and no attendance was recorded.
 */
export default {
    title: "Screens/Toolkit/Report what happened",
    component: ReportFlow,
    tags: ['autodocs'],
    parameters: {
        layout: "padded",
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const ReportWhatHappened = {
    tags: ['!dev'],
    name: "Report what happened",
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole("heading", { level: 1, name: "Report what happened" })).toBeInTheDocument();
        await expect(canvas.getByRole("heading", { level: 2, name: "States" })).toBeInTheDocument();
        const combobox = canvas.getByRole("combobox", { name: "State" });
        await expect(combobox).toBeInTheDocument();

        await expect(canvas.getByRole("heading", { level: 2, name: "Parts" })).toBeInTheDocument();
        for (const part of REPORT_WHAT_HAPPENED_PARTS) {
            await expect(canvas.getByRole("link", { name: new RegExp(part.name, "i") })).toBeInTheDocument();
        }

        const initialValue = combobox.value;
        const options = Array.from(combobox.querySelectorAll("option")).map((o) => o.value);
        const nextState = options.find((opt) => opt && opt !== initialValue);
        if (nextState) {
            await userEvent.selectOptions(combobox, nextState);
            await expect(combobox).toHaveValue(nextState);
        }
    },
};
