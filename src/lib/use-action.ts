import { useState } from "react";

/** Tracks the pending and error state of one async action at a time. */
export function useAction() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setIsPending(true);
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setIsPending(false);
    }
  }

  return { run, isPending, error };
}
