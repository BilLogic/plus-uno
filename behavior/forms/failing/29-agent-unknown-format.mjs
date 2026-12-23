import { agent, is } from '../lib.mjs';

export const title = 'An agent asking for a format the editor lacks is told no';
export default async (open) => {
    const page = await open('c=RichTextEditor');
    const answer = await agent(page, { ref: 'First', action: 'format', args: ['nonsense'] });
    is(answer.ok, false, 'the answer to format("nonsense")');
};
