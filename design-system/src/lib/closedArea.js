import { createContext } from 'react';

/** Whether a component sits in a section that has closed around it (`HeightPanel`). What it had open closes too. */
export const ClosedAreaContext = createContext(false);
