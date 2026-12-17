import ReflectionsPage from '@/flows/toolkit/reflections/ReflectionsPage.jsx';
import React from "react";
import { expect, userEvent, within } from "storybook/test";

import ScreenPage from "@/storybook-docs/flow-parts/ScreenPage.jsx";
import * as reflectionsStates from "./Reflections.stories.jsx";
import {
    REFLECTIONS_PARTS,
    REFLECTIONS_PURPOSE,
    REFLECTIONS_STATES_PREFIX,
} from "./reflectionsScreen.js";

const renderScreenDocs = () => (
    <ScreenPage
        name="Reflections"
        area="Toolkit"
        purpose={REFLECTIONS_PURPOSE}
        stories={reflectionsStates}
        defaultState="Default"
        parts={REFLECTIONS_PARTS}
        statesStoryPrefix={REFLECTIONS_STATES_PREFIX}
    />
);

/**
 * Toolkit › Reflections: the tutor's own reflections on one page.
 */
export default {
    title: "Screens/Toolkit/Reflections",
    component: ReflectionsPage,
    tags: ['autodocs'],
    parameters: {
        layout: "padded",
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Reflections = {
    tags: ['!dev'],
    name: "Reflections",
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole("heading", { level: 1, name: "Reflections" })).toBeInTheDocument();
        await expect(canvas.getByRole("heading", { level: 2, name: "States" })).toBeInTheDocument();
        const combobox = canvas.getByRole("combobox", { name: "State" });
        await expect(combobox).toBeInTheDocument();

        await expect(canvas.getByRole("heading", { level: 2, name: "Parts" })).toBeInTheDocument();
        for (const part of REFLECTIONS_PARTS) {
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
