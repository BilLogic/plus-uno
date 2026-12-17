import StudentsPage from '@/flows/toolkit/students/StudentsPage.jsx';
import React from "react";
import { expect, userEvent, within } from "storybook/test";

import ScreenPage from "@/storybook-docs/flow-parts/ScreenPage.jsx";
import * as studentsStates from "./Students.stories.jsx";
import {
    STUDENTS_PARTS,
    STUDENTS_PURPOSE,
    STUDENTS_STATES_PREFIX,
} from "./studentsScreen.js";

const renderScreenDocs = () => (
    <ScreenPage
        name="Students"
        area="Toolkit"
        purpose={STUDENTS_PURPOSE}
        stories={studentsStates}
        defaultState="Default"
        parts={STUDENTS_PARTS}
        statesStoryPrefix={STUDENTS_STATES_PREFIX}
    />
);

/**
 * Toolkit › Students: everyone a tutor has tutored this semester, one row per student with how their week stands.
 */
export default {
    title: "Screens/Toolkit/Students",
    component: StudentsPage,
    tags: ['autodocs'],
    parameters: {
        layout: "padded",
        docs: {
            page: renderScreenDocs,
        },
    },
};

export const Students = {
    tags: ['!dev'],
    name: "Students",
    render: renderScreenDocs,
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);

        await expect(canvas.getByRole("heading", { level: 1, name: "Students" })).toBeInTheDocument();
        await expect(canvas.getByRole("heading", { level: 2, name: "States" })).toBeInTheDocument();
        const combobox = canvas.getByRole("combobox", { name: "State" });
        await expect(combobox).toBeInTheDocument();

        await expect(canvas.getByRole("heading", { level: 2, name: "Parts" })).toBeInTheDocument();
        for (const part of STUDENTS_PARTS) {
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
