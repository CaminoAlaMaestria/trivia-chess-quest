import { useEffect, useState } from "react";

export const TIME_OPTIONS = [0, 10, 20, 30, 45, 60] as const;

/**
 * Countdown for a single question. Returns the remaining seconds (or null when
 * no limit is set). Restarts whenever `key` changes.
 */
export function useQuestionTimer(
  seconds: number,
  key: string | number,
  active: boolean,
  onExpire: () => void,
): number | null {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    setLeft(seconds);
  }, [seconds, key]);

  useEffect(() => {
    if (!active || seconds <= 0) return;
    const id = setInterval(() => {
      setLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          onExpire();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, seconds, key]);

  return seconds > 0 ? left : null;
}
