import FeedbackPage from '@/flows/toolkit/feedback/FeedbackPage.jsx';
import React from "react";
import { expect, userEvent, within } from "storybook/test";

import ScreenPage from "@/storybook-docs/flow-parts/ScreenPage.jsx";
import * as feedbackStates from "./Feedback.stories.jsx";
import {
    FEEDBACK_PARTS,
    FEEDBACK_PURPOSE,
    FEEDBACK_STATES_PREFIX,
} from "./feedbackScreen.js";

const renderScreenDocs = () => (
    <ScreenPage
        name="Feedback"
        area="Toolkit"
        purpose={FEEDBACK_PURPOSE}
        stories={feedbackStates}
        defaultState="Default"
        parts={FEEDBACK_PARTS}
        statesStoryPrefix={FEEDBACK_STATES_PREFIX}
    />
);

/**
 * Weekly tutor feedback from supervisors and students, with streaks and filters.
 */
export default {
    title: "Screens/Toolkit/Feedback",
    component: FeedbackPage,
    tags: ['autodocs'],
    parameters: {
        layout: "padded",
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Feedback = {
    tags: ['!dev'],
    name: "Feedback",
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole("heading", { level: 1, name: "Feedback" })).toBeInTheDocument();
        await expect(canvas.getByRole("heading", { level: 2, name: "States" })).toBeInTheDocument();
        const combobox = canvas.getByRole("combobox", { name: "State" });
        await expect(combobox).toBeInTheDocument();

        await expect(canvas.getByRole("heading", { level: 2, name: "Parts" })).toBeInTheDocument();
        for (const part of FEEDBACK_PARTS) {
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
