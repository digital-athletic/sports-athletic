import { type useExerciseSheetSteps } from "@/features/training/hooks/useExerciseSheetSteps";
import { type ListRow } from "@/features/training/hooks/useTrainingListRows";
import { type DifficultyFeedbackType } from "@/schemas/generator.schema";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { FeedbackIconButton } from "./FeedbackIconButton";
import { TrainingRepetitionInput } from "./TrainingRepetitionInput";

const FEEDBACK_ICON_SIZE = 56;

// Left to right, matching the arrows: down to the left, up to the right.
const FEEDBACK_CHOICES = [
  {
    feedback: "TOO_HARD",
    labelKey: "training.list.feedback.tooHard",
    testId: "training-list-sheet-too-hard",
  },
  {
    feedback: "SUCCEEDED",
    labelKey: "training.list.feedback.succeeded",
    testId: "training-list-sheet-checkmark",
  },
  {
    feedback: "TOO_EASY",
    labelKey: "training.list.feedback.tooEasy",
    testId: "training-list-sheet-too-easy",
  },
] as const;

const TrainingExerciseFeedbackChoice: FC<{
  onSelect: (feedback: DifficultyFeedbackType) => void;
}> = ({ onSelect }) => {
  const { t } = useTranslation();

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      justifyContent="center"
      gap="m"
    >
      {FEEDBACK_CHOICES.map(({ feedback, labelKey, testId }) => (
        // Equal columns keep the icons evenly spaced whatever the label length
        <Box key={feedback} flex={1} alignItems="center">
          <FeedbackIconButton
            feedback={feedback}
            onPress={() => onSelect(feedback)}
            label={t(labelKey)}
            size={FEEDBACK_ICON_SIZE}
            testId={testId}
          />
        </Box>
      ))}
    </Box>
  );
};

const TrainingExerciseTimerActions: FC<{
  isCountingDown: boolean;
  onNext: () => void;
  onSkip: () => void;
}> = ({ isCountingDown, onNext, onSkip }) => {
  const { t } = useTranslation();

  return (
    <>
      <Button
        variant="primary"
        onPress={onNext}
        disabled={isCountingDown}
        style={{ opacity: isCountingDown ? 0.5 : 1 }}
        testID="training-list-sheet-next"
      >
        {t("training.list.nextSet")}
      </Button>
      <Button
        variant="secondary"
        onPress={onSkip}
        accessibilityLabel={t("training.list.skipExercise")}
        testID="training-list-sheet-skip"
      >
        {t("training.list.skipExercise")}
      </Button>
    </>
  );
};

export const SheetSetActions: FC<{
  row: ListRow;
  repsValue: number;
  isCountingDown: boolean;
  steps: ReturnType<typeof useExerciseSheetSteps>;
  onChangeReps: (value: string) => void;
  onSkip: () => void;
  onNext: () => void;
}> = ({
  row,
  repsValue,
  isCountingDown,
  steps,
  onChangeReps,
  onSkip,
  onNext,
}) => {
  if (row.isTest) {
    return (
      <TrainingRepetitionInput
        compact
        exerciseName={row.displayName}
        repsValue={repsValue}
        changeReps={onChangeReps}
        saveRepsInput={steps.handleSaveReps}
        inputTestID="training-list-sheet-reps-input"
        saveTestID="training-list-sheet-reps-save"
      />
    );
  }
  if (steps.isChoosingFeedback) {
    return (
      <TrainingExerciseFeedbackChoice onSelect={steps.handleFeedbackSelect} />
    );
  }
  // A skipped set never starts its rest; the rest counts as completed at
  // finish. Like the step-by-step view, Skip moves on to the next set.
  const handleSkip = () => {
    onSkip();
    onNext();
  };

  return (
    <TrainingExerciseTimerActions
      isCountingDown={isCountingDown}
      onNext={steps.handleContinue}
      onSkip={handleSkip}
    />
  );
};
