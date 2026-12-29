export class TutorProblem extends Error {}

/** A sentence that is safe to show a student, whatever went wrong. */
export const problemText = (err: unknown) => (err instanceof TutorProblem ? err.message : "Something went wrong. Try again.");
