import { READ_FIRST_MS } from '@/lib/readFirst';

/**
 * Waits as long as a person needs before an agent's question takes their
 * answer. Every test that answers one with a press calls this once it shows.
 */
export const readQuestion = () => new Promise((resolve) => { setTimeout(resolve, READ_FIRST_MS + 100); });
