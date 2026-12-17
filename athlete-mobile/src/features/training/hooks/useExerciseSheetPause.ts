import { useEffect, useEffectEvent, useState } from "react";

type Args = {
  onPause: () => void;
  onResume: () => void;
  /** Pauses the timer while true, e.g. while the info view shows. */
  isHeld: boolean;
};

/**
 * Pause state of the exercise sheet's set timer. It lives in the sheet
 * content, so a new sheet session starts unpaused. A hold pauses the timer
 * until it ends, and a tap on the toggle overrides the hold.
 */
export function useExerciseSheetPause({ onPause, onResume, isHeld }: Args) {
  // The athlete's own choice; null follows the hold.
  const [isPausedByChoice, setIsPausedByChoice] = useState<boolean | null>(
    null,
  );
  const [prevIsHeld, setPrevIsHeld] = useState(isHeld);
  // A resume lasts until the hold changes; a pause stays.
  if (prevIsHeld !== isHeld) {
    setPrevIsHeld(isHeld);
    if (isPausedByChoice === false) setIsPausedByChoice(null);
  }
  const isPaused = isPausedByChoice ?? isHeld;

  const pauseTiming = useEffectEvent(onPause);
  const resumeTiming = useEffectEvent(onResume);
  useEffect(() => {
    if (!isPaused) return;
    pauseTiming();
    return () => resumeTiming();
  }, [isPaused]);

  return { isPaused, onToggle: () => setIsPausedByChoice(!isPaused) };
}
