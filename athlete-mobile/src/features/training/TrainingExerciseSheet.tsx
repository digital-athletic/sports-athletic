import { StackedExerciseInformation } from "@/features/training/ExerciseInformation";
import { useExerciseSheetInfo } from "@/features/training/hooks/useExerciseSheetInfo";
import { useExerciseSheetPause } from "@/features/training/hooks/useExerciseSheetPause";
import { useExerciseSheetSteps } from "@/features/training/hooks/useExerciseSheetSteps";
import { useExerciseSheetTimer } from "@/features/training/hooks/useExerciseSheetTimer";
import { type ListRow } from "@/features/training/hooks/useTrainingListRows";
import { type SheetRestControl } from "@/features/training/utils/checklistRest";
import { type ExerciseType } from "@/schemas/exercise.schema";
import { type DifficultyFeedbackType } from "@/schemas/generator.schema";
import { Box } from "@/theme/Box";
import { type FC } from "react";
import {
  ExerciseBottomSheet,
  type ExerciseSheetSections,
} from "./ExerciseBottomSheet";
import { TrainingExerciseStats } from "./TrainingExerciseStats";
import { TrainingRestStep } from "./TrainingRestStep";
import {
  type PauseControl,
  TrainingSheetHeading,
} from "./TrainingSheetHeading";
import { type InfoControl } from "./TrainingSheetInfoToggle";
import { SheetSetActions } from "./TrainingSheetSetActions";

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
> & {
  row: ListRow;
  isTimerActive: boolean;
  isExpanded: boolean;
  sections: ExerciseSheetSections;
  /** The set's exercise, or the upcoming one during a rest. */
  infoExercise: ExerciseType | undefined;
  /** False when that exercise has no information to show. */
  isExpandable: boolean;
  onExpandedChange: (isExpanded: boolean) => void;
  onRestStart: (nextExerciseId: string | undefined) => void;
};

const SheetSetHeading: FC<{
  row: ListRow;
  seconds: number;
  isTimed: boolean;
  pause?: PauseControl;
  info?: InfoControl;
}> = ({ row, seconds, isTimed, pause, info }) => (
  <TrainingSheetHeading
    title={row.displayName}
    subtitle={row.setLabel}
    seconds={seconds}
    isTimed={isTimed}
    timerTestID="training-list-sheet-timer"
    pause={pause}
    info={info}
  >
    <TrainingExerciseStats
      targetReps={row.targetReps}
      targetWeight={row.targetWeight}
      targetDuration={row.targetDuration}
      heartRateBand={row.heartRateBand}
    />
  </TrainingSheetHeading>
);

// Mounted while collapsed, so the video plays at once on expand.
const SheetDetails: FC<{
  exercise: ExerciseType | undefined;
  isExpanded: boolean;
  style: ExerciseSheetSections["detailsStyle"];
}> = ({ exercise, isExpanded, style }) => (
  <Box style={style} testID="training-list-sheet-information">
    <StackedExerciseInformation
      exercise={exercise}
      isVideoDisabled={!isExpanded}
    />
  </Box>
);

type ControlsProps = Pick<
  ContentProps,
  | "row"
  | "duration"
  | "isTimerActive"
  | "isExpanded"
  | "repsValue"
  | "isExpandable"
  | "onExpandedChange"
  | "onChangeReps"
  | "onSkip"
  | "onNext"
> & {
  timer: ReturnType<typeof useExerciseSheetTimer>;
  pause: PauseControl;
  steps: ReturnType<typeof useExerciseSheetSteps>;
  onLayout: ExerciseSheetSections["onControlsLayout"];
};

// During a break: the break countdown and the upcoming exercise. Otherwise:
// the set with its timer and buttons. The collapsed sheet takes their height.
const SheetControls: FC<ControlsProps> = ({
  row,
  duration,
  isTimerActive,
  isExpanded,
  isExpandable,
  onExpandedChange,
  timer,
  pause,
  steps,
  onLayout,
  ...actionProps
}) => {
  const info = isExpandable
    ? { isExpanded, onToggle: () => onExpandedChange(!isExpanded) }
    : undefined;

  if (steps.runningRest) {
    return (
      <Box padding="l" onLayout={onLayout}>
        <TrainingRestStep
          rest={steps.runningRest.plan}
          isActive={isTimerActive}
          onEnd={steps.handleRestEnd}
          nextSetInfo={info}
        />
      </Box>
    );
  }

  return (
    <Box
      padding="l"
      gap="m"
      onLayout={onLayout}
      testID={`training-list-sheet-set-${row.index}`}
    >
      <SheetSetHeading
        row={row}
        seconds={timer.displayedSeconds}
        isTimed={typeof duration === "number"}
        pause={row.isTest ? undefined : pause}
        info={info}
      />
      <SheetSetActions
        row={row}
        isCountingDown={timer.isCountingDown}
        steps={steps}
        {...actionProps}
      />
    </Box>
  );
};

const TrainingExerciseSheetContent: FC<ContentProps> = ({
  row,
  duration,
  startElapsedMs,
  isTimerActive,
  isExpanded,
  sections,
  rest,
  infoExercise,
  onExpandedChange,
  onRestStart,
  onSubmitReps,
  onComplete,
  onPause,
  onResume,
  onNext,
  onDismiss,
  onTimerStop,
  ...controlsProps
}) => {
  const pause = useExerciseSheetPause({
    onPause,
    onResume,
    isHeld: isExpanded,
  });
  const steps = useExerciseSheetSteps({
    row,
    rest,
    onSubmitReps,
    onComplete,
    onNext,
    onDismiss,
    onRestStart: () => onRestStart(rest?.plan.nextSet?.exerciseId),
  });

  const timer = useExerciseSheetTimer({
    exerciseId: row.exerciseId,
    duration,
    isActive: isTimerActive && !steps.runningRest && !pause.isPaused,
    initialElapsedMs: startElapsedMs,
    onStop: (elapsedMs) => onTimerStop(row.index, elapsedMs),
  });

  return (
    <>
      <SheetControls
        row={row}
        duration={duration}
        isTimerActive={isTimerActive}
        isExpanded={isExpanded}
        timer={timer}
        pause={pause}
        steps={steps}
        onLayout={sections.onControlsLayout}
        onExpandedChange={onExpandedChange}
        onNext={onNext}
        {...controlsProps}
      />
      <SheetDetails
        exercise={infoExercise}
        isExpanded={isExpanded}
        style={sections.detailsStyle}
      />
    </>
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
 * A strength test shows the reps input instead. The info button, or a drag up
 * on iOS, expands the sheet to the exercise information and holds the timer.
 * During a rest, the button next to the upcoming exercise shows its information.
 */
export const TrainingExerciseSheet: FC<TrainingExerciseSheetProps> = ({
  row,
  isPresented,
  sessionKey,
  isScreenFocused,
  ...contentProps
}) => {
  const info = useExerciseSheetInfo(sessionKey, row?.exerciseId);

  return (
    <ExerciseBottomSheet
      isPresented={isPresented}
      isExpandable={info.isExpandable}
      isExpanded={info.isExpanded}
      onExpandedChange={info.setExpanded}
      onDismiss={contentProps.onDismiss}
    >
      {(sections) =>
        row && (
          <TrainingExerciseSheetContent
            key={sessionKey}
            row={row}
            isTimerActive={isPresented && isScreenFocused}
            isExpanded={info.isExpanded}
            sections={sections}
            infoExercise={info.exercise}
            isExpandable={info.isExpandable}
            onExpandedChange={info.setExpanded}
            onRestStart={info.showRestInfo}
            {...contentProps}
          />
        )
      }
    </ExerciseBottomSheet>
  );
};
