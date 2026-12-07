/** Runs `fn` and returns the error it throws, so its fields (e.g. `code`) can be asserted. */
export function captureError(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error('Expected the function to throw');
}
