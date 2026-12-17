import { useExerciseSheetTimer } from "@/features/training/hooks/useExerciseSheetTimer";
import { PAUSE_EXERCISE_ID } from "@/features/training/models/IdTypes";
import { type SheetRest } from "@/features/training/utils/checklistRest";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { Text } from "@/theme/Text";
import { type FC, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { TrainingSheetHeading } from "./TrainingSheetHeading";
import { type InfoControl, InfoToggle } from "./TrainingSheetInfoToggle";

type Props = {
  rest: SheetRest;
  isActive: boolean;
  onEnd: (skipped: boolean) => void;
  /** Info button next to the name of the upcoming exercise. */
  nextSetInfo?: InfoControl;
};

const NextSetPreview: FC<{
  nextSet: NonNullable<SheetRest["nextSet"]>;
  info: InfoControl | undefined;
}> = ({ nextSet, info }) => {
  const { t } = useTranslation();

  return (
    <Box alignItems="center" gap="xs" testID="training-list-sheet-next-set">
      <Text variant="body" color="onSurfaceVariant">
        {t("training.list.rest.nextSet")}
      </Text>
      <Box flexDirection="row" alignItems="center" gap="s" marginBottom="s">
        <Text
          variant="title"
          textAlign="center"
          flexShrink={1}
          marginBottom="none"
        >
          {nextSet.displayName}
        </Text>
        {info && <InfoToggle {...info} />}
      </Box>
      {nextSet.label && (
        <Text variant="body" textAlign="center">
          {nextSet.label}
        </Text>
      )}
    </Box>
  );
};

/**
 * Rest screen of the checklist sheet: the rest countdown in the same style as
 * the exercise countdown, a skip button, and the next set.
 */
export const TrainingRestStep: FC<Props> = ({
  rest,
  isActive,
  onEnd,
  nextSetInfo,
}) => {
  const { t } = useTranslation();
  const { displayedSeconds, isCountingDown } = useExerciseSheetTimer({
    exerciseId: PAUSE_EXERCISE_ID,
    duration: rest.duration,
    isActive,
  });

  useEffect(() => {
    if (!isCountingDown) onEnd(false);
  }, [isCountingDown, onEnd]);

  return (
    <Box gap="m" testID="training-list-sheet-rest">
      <TrainingSheetHeading
        title={t("training.active.pause.label")}
        seconds={displayedSeconds}
        isTimed
        timerTestID="training-list-sheet-rest-timer"
      />
      <Button
        variant="secondary"
        onPress={() => onEnd(true)}
        testID="training-list-sheet-rest-skip"
      >
        {t("training.list.rest.skip")}
      </Button>
      {rest.nextSet && (
        <NextSetPreview nextSet={rest.nextSet} info={nextSetInfo} />
      )}
    </Box>
  );
};
