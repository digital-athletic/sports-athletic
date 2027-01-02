import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { TouchableBox } from "@/theme/TouchableBox";
import { FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCountdown } from "./hooks/useCountdown";
import { useVoiceCoach } from "./hooks/useVoiceCoach";
import { isPauseExercise } from "./models/IdTypes";

export type TrainingCountdownEvent = "advance" | "complete" | "pause" | "play";

type Props = {
  autoAdvance: boolean;
  duration: number;
  exerciseId: string;
  isActive: boolean;
  isFirstDurationInTraining: boolean;
  nextExerciseId: string | undefined;
  onEvent: (event: TrainingCountdownEvent) => void;
};

export const TrainingCountdown: FC<Props> = ({
  autoAdvance,
  duration,
  exerciseId,
  isActive,
  isFirstDurationInTraining,
  nextExerciseId,
  onEvent,
}) => {
  const { t } = useTranslation();

  const [isPausedState, setIsPausedState] = useState(false);

  // Reset the manual pause whenever a new exercise starts.
  const [prevExerciseId, setPrevExerciseId] = useState(exerciseId);
  if (prevExerciseId !== exerciseId) {
    setPrevExerciseId(exerciseId);
    setIsPausedState(false);
  }

  const isPause = isPauseExercise(exerciseId);
  const isCountdownActive = isActive && !isPausedState;

  const countdown = useCountdown({
    exerciseId,
    duration,
    isActive: isCountdownActive,
    autoAdvance,
    onEvent,
  });

  const hasNextExercise = typeof nextExerciseId === "string";
  const isNextExercisePause = nextExerciseId
    ? isPauseExercise(nextExerciseId)
    : false;

  useVoiceCoach({
    countdown,
    exerciseId,
    isActive: hasNextExercise && isCountdownActive,
    isPauseNext: isNextExercisePause,
  });

  const handleTogglePause = () => {
    if (!isPause) {
      onEvent?.(isPausedState ? "play" : "pause");
    }
    setIsPausedState(!isPausedState);
  };

  const remainingInt =
    typeof countdown === "number" ? Math.floor(countdown) : -1;
  const elapsed = Math.max(duration - remainingInt, 0);
  const min = Math.floor(remainingInt / 60);
  const sec = remainingInt - min * 60;
  const minText = remainingInt < 0 ? "--" : ("0" + min).slice(-2);
  const secText = remainingInt < 0 ? "--" : ("0" + sec).slice(-2);
  const timeText = `${minText}:${secText}`;
  // Buckets of 10 seconds keep the screen reader from announcing every tick.
  const spokenSeconds = isPausedState
    ? remainingInt
    : Math.ceil(remainingInt / 10) * 10;
  const spokenText = t("training.active.pause.secondsLeft", {
    seconds: Math.max(spokenSeconds, 0),
  });

  let countdownColorKey: "primary" | "onBrandContainer" = "primary";
  let labelText = "";
  let backgroundColor: "surface" | "brandContainer" = "surface";

  if (isPause) {
    // Pause exercise
    backgroundColor = "brandContainer";
    countdownColorKey = "onBrandContainer";
    labelText = t("training.active.pause.label");
  } else if (isPausedState) {
    // Manual pause
    backgroundColor = "brandContainer";
    countdownColorKey = "onBrandContainer";
    labelText = t("training.active.pause.goOn");
  } else if (isFirstDurationInTraining && elapsed < 4) {
    labelText = t("training.active.controls.clickToPause");
  }

  return (
    <TouchableBox
      flex={1}
      flexDirection="row"
      onPress={handleTogglePause}
      accessibilityRole="button"
      accessibilityLabel={
        isPausedState
          ? t("training.active.pause.resumeAction")
          : t("training.active.pause.pauseAction")
      }
      accessibilityValue={{ text: spokenText }}
    >
      <Box flex={elapsed} backgroundColor="outline" zIndex={2} />
      <Box flex={remainingInt} backgroundColor={backgroundColor} zIndex={2} />
      <Box
        position="absolute"
        top={0}
        left={0}
        right={0}
        bottom={0}
        padding="l"
        justifyContent="center"
        alignItems="center"
        zIndex={99}
        style={{ backgroundColor: "transparent" }}
      >
        <Box
          backgroundColor={backgroundColor}
          borderRadius="l"
          paddingHorizontal="l"
          paddingVertical="s"
          alignItems="center"
        >
          {labelText.length > 0 && (
            <Text color={countdownColorKey} variant="body" marginBottom="s">
              {labelText}
            </Text>
          )}
          <Text
            color={countdownColorKey}
            fontSize={32}
            fontWeight="300"
            textAlign="center"
          >
            {timeText}
          </Text>
        </Box>
      </Box>
    </TouchableBox>
  );
};
