import { useCallback, useEffect, useState } from "react";

/**
 * Runs `load` on mount and again whenever `load` changes, for example for
 * another team, and tracks its loading and error state.
 *
 * Both arguments have to keep their identity between renders (useCallback),
 * otherwise every render loads again.
 */
export function useLoad(
  load: () => Promise<void>,
  toErrorMessage: (err: unknown) => string,
) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Resets during rendering, so the data of the previous `load` never shows as loaded.
  const [currentLoad, setCurrentLoad] = useState(() => load);
  if (currentLoad !== load) {
    setCurrentLoad(() => load);
    setLoading(true);
    setError(null);
  }

  useEffect(() => {
    // An earlier load that is still running must not end the loading state of this one.
    let isCurrent = true;
    load()
      .catch((err: unknown) => {
        if (isCurrent) setError(toErrorMessage(err));
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [load, toErrorMessage]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await load();
    } catch (err) {
      setError(toErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [load, toErrorMessage]);

  return { loading, error, setError, reload };
}
