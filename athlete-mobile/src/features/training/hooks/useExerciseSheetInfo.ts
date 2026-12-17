import { getExerciseById } from "@/data/exerciseRegistry";
import { hasExerciseInformation } from "@/features/training/ExerciseInformation";
import { useState } from "react";

type SheetInfo = {
  sessionKey: number;
  exerciseId: string | undefined;
  isExpanded: boolean;
};

/**
 * The exercise whose information the sheet offers, and whether it shows.
 * Keyed by session, so every newly opened set starts collapsed on its own
 * exercise. A rest switches to the upcoming exercise.
 */
export function useExerciseSheetInfo(
  sessionKey: number,
  exerciseId: string | undefined,
) {
  const [info, setInfo] = useState<SheetInfo | null>(null);
  const shown =
    info?.sessionKey === sessionKey
      ? info
      : { sessionKey, exerciseId, isExpanded: false };
  const exercise = shown.exerciseId
    ? getExerciseById(shown.exerciseId)
    : undefined;

  return {
    exercise,
    isExpandable: hasExerciseInformation(exercise),
    isExpanded: shown.isExpanded,
    setExpanded: (isExpanded: boolean) => setInfo({ ...shown, isExpanded }),
    showRestInfo: (nextExerciseId: string | undefined) =>
      setInfo({ sessionKey, exerciseId: nextExerciseId, isExpanded: false }),
  };
}
