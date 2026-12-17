import NoShowFlow from '@/flows/toolkit/no-show/NoShowFlow.jsx';
import React from "react";
import { expect, userEvent, within } from "storybook/test";

import ScreenPage from "@/storybook-docs/flow-parts/ScreenPage.jsx";
import * as noShowStates from "./NoShow.stories.jsx";
import {
    NO_SHOW_PARTS,
    NO_SHOW_PURPOSE,
    NO_SHOW_STATES_PREFIX,
} from "./noShowScreen.js";

const renderScreenDocs = () => (
    <ScreenPage
        name="No-show"
        area="Toolkit"
        purpose={NO_SHOW_PURPOSE}
        stories={noShowStates}
        defaultState="WholeFlow"
        parts={NO_SHOW_PARTS}
        statesStoryPrefix={NO_SHOW_STATES_PREFIX}
    />
);

/**
 * Toolkit › No-show: the short form a tutor who was not marked present sends Sam R. to decide whether the missed session is excused.
 */
export default {
    title: "Screens/Toolkit/No-show",
    component: NoShowFlow,
    tags: ['autodocs'],
    parameters: {
        layout: "padded",
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const NoShow = {
    tags: ['!dev'],
    name: "No-show",
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole("heading", { level: 1, name: "No-show" })).toBeInTheDocument();
        await expect(canvas.getByRole("heading", { level: 2, name: "States" })).toBeInTheDocument();
        const combobox = canvas.getByRole("combobox", { name: "State" });
        await expect(combobox).toBeInTheDocument();

        await expect(canvas.getByRole("heading", { level: 2, name: "Parts" })).toBeInTheDocument();
        for (const part of NO_SHOW_PARTS) {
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
