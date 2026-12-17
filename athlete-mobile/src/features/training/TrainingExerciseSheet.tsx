import { useExerciseSheetPause } from "@/features/training/hooks/useExerciseSheetPause";
import { useExerciseSheetSteps } from "@/features/training/hooks/useExerciseSheetSteps";
import { useExerciseSheetTimer } from "@/features/training/hooks/useExerciseSheetTimer";
import { type ListRow } from "@/features/training/hooks/useTrainingListRows";
import { type SheetRestControl } from "@/features/training/utils/checklistRest";
import { type DifficultyFeedbackType } from "@/schemas/generator.schema";
import { Box } from "@/theme/Box";
import { useTheme } from "@/theme/theme";
import { BottomSheet, RNHostView } from "@expo/ui";
import { type FC } from "react";
import { useWindowDimensions } from "react-native";
import { TrainingExerciseStats } from "./TrainingExerciseStats";
import { TrainingRestStep } from "./TrainingRestStep";
import {
  type PauseControl,
  TrainingSheetHeading,
} from "./TrainingSheetHeading";
import { SheetSetActions } from "./TrainingSheetSetActions";

// The set step needs about 450pt without the picture, so short phones such as
// a 667pt iPhone SE and phones in landscape skip it.
const SHEET_PICTURE_MIN_WINDOW_HEIGHT = 700;

export type TrainingExerciseSheetProps = {
  row: ListRow | null;
  isPresented: boolean;
  sessionKey: number;
  duration: number | undefined;
  /** Running time a resumed set continues from. */
  startElapsedMs: number;
  isScreenFocused: boolean;
  repsValue: number;
  rest?: SheetRestControl;
  onChangeReps: (value: string) => void;
  onSubmitReps: () => void;
  onComplete: (feedback?: DifficultyFeedbackType) => void;
  onSkip: () => void;
  onPause: () => void;
  onResume: () => void;
  onNext: () => void;
  onDismiss: () => void;
  onTimerStop: (index: number, elapsedMs: number) => void;
};

type ContentProps = Omit<
  TrainingExerciseSheetProps,
  "row" | "isPresented" | "sessionKey" | "isScreenFocused"
> & { row: ListRow; isTimerActive: boolean };

const SheetSetHeading: FC<{
  row: ListRow;
  seconds: number;
  isTimed: boolean;
  pause?: PauseControl;
}> = ({ row, seconds, isTimed, pause }) => {
  const { height } = useWindowDimensions();

  return (
    <TrainingSheetHeading
      title={row.displayName}
      subtitle={row.setLabel}
      picture={
        height >= SHEET_PICTURE_MIN_WINDOW_HEIGHT
          ? { url: row.pictureUrl, valueKind: row.valueKind }
          : undefined
      }
      seconds={seconds}
      isTimed={isTimed}
      timerTestID="training-list-sheet-timer"
      pause={pause}
    >
      <TrainingExerciseStats
        targetReps={row.targetReps}
        targetWeight={row.targetWeight}
        targetDuration={row.targetDuration}
        heartRateBand={row.heartRateBand}
      />
    </TrainingSheetHeading>
  );
};

const TrainingExerciseSheetContent: FC<ContentProps> = ({
  row,
  duration,
  startElapsedMs,
  isTimerActive,
  repsValue,
  rest,
  onChangeReps,
  onSubmitReps,
  onComplete,
  onSkip,
  onPause,
  onResume,
  onNext,
  onDismiss,
  onTimerStop,
}) => {
  const pause = useExerciseSheetPause({ onPause, onResume });
  const steps = useExerciseSheetSteps({
    row,
    rest,
    onSubmitReps,
    onComplete,
    onNext,
    onDismiss,
  });

  const { displayedSeconds, isCountingDown } = useExerciseSheetTimer({
    exerciseId: row.exerciseId,
    duration,
    isActive: isTimerActive && !steps.runningRest && !pause.isPaused,
    initialElapsedMs: startElapsedMs,
    onStop: (elapsedMs) => onTimerStop(row.index, elapsedMs),
  });

  if (steps.runningRest) {
    return (
      <Box padding="l">
        <TrainingRestStep
          rest={steps.runningRest.plan}
          isActive={isTimerActive}
          onEnd={steps.handleRestEnd}
        />
      </Box>
    );
  }

  return (
    <Box padding="l" gap="m" testID={`training-list-sheet-set-${row.index}`}>
      <SheetSetHeading
        row={row}
        seconds={displayedSeconds}
        isTimed={typeof duration === "number"}
        pause={row.isTest ? undefined : pause}
      />

      <SheetSetActions
        row={row}
        repsValue={repsValue}
        isCountingDown={isCountingDown}
        steps={steps}
        onChangeReps={onChangeReps}
        onSkip={onSkip}
        onNext={onNext}
      />
    </Box>
  );
};

/**
 * Bottom sheet for one set of the checklist: shows the exercise name, the set,
 * target reps and weight, a countdown (timed exercises) or stopwatch (open-ended ones), and a Next
 * step that completes the set, or first reveals the too hard, succeeded, too easy
 * choice. A planned rest after the set runs before Next opens the next set.
 * Skip stays enabled during the countdown, so an athlete can drop a set mid-way.
 * A pause button next to the timer freezes it until resumed. A set reopened
 * after enough running time continues its timer from startElapsedMs, unpaused.
 * A strength test shows the reps input instead.
 */
export const TrainingExerciseSheet: FC<TrainingExerciseSheetProps> = ({
  row,
  isPresented,
  sessionKey,
  isScreenFocused,
  ...contentProps
}) => {
  const { colors } = useTheme();

  // @expo/ui has no scheme prop for the sheet, so it follows the device. The
  // sheet colors are set explicitly; scrim and drag handle still follow the device.
  return (
    <BottomSheet
      isPresented={isPresented}
      onDismiss={contentProps.onDismiss}
      contentPadding={0}
      containerColor={colors.surface}
      contentColor={colors.onSurface}
      testID="training-list-sheet"
    >
      {row && (
        <RNHostView matchContents={{ vertical: true }}>
          <TrainingExerciseSheetContent
            key={sessionKey}
            row={row}
            isTimerActive={isPresented && isScreenFocused}
            {...contentProps}
          />
        </RNHostView>
      )}
    </BottomSheet>
  );
};
