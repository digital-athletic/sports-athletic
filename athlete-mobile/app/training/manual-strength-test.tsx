import { WorkoutConstants } from "@/constants/workoutConstants";
import { TextInputField } from "@/form/TextInputField";
import { PowerTest } from "@/features/statistics/components/PowerTest";
import { type MaxValuesType } from "@/schemas/user.schema";
import {
  applyMaxValueToDirections,
  calculateAdjustedMaxValues,
  maxWeightByEpley,
} from "@/features/training/utils/workoutUtils";
import { useStoreStrengthTestResult } from "@/features/training/hooks/useStoreStrengthTestResult";
import { DEFAULT_MAX_VALUES } from "@/features/training/models/MaxValues";
import { Logger } from "@/services/Logger";
import { useUserWorkoutStore } from "@/store/userWorkoutStore";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { BackHeader } from "@/common/BackHeader";
import { ContentColumn, contentColumnStyle } from "@/common/ContentColumn";
import { Stack, useRouter } from "expo-router";
import { type FC, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert } from "@/common/Alert";
import { ScrollView } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IconDialpad from "@tabler/icons-react-native/IconDialpad";
import IconScaleOutline from "@tabler/icons-react-native/IconScaleOutline";

interface ExerciseInput {
  weight: string;
  reps: string;
}

interface ExerciseConfig {
  label: string;
  color: string;
  directions: string[];
}

interface FilledExercise {
  key: string;
  weight: number;
  reps: number;
  config: ExerciseConfig;
}

const createEmptyInput = (): ExerciseInput => ({
  weight: "",
  reps: "",
});

// Module level, so the React Compiler purity check accepts Date.now in the save handler.
const stampTestTime = (maxValues: MaxValuesType): MaxValuesType => ({
  ...maxValues,
  testAt: Date.now(),
});

/** Applies the 1RM of each filled exercise, estimated by Epley, to its movement directions. */
const applyFilledExercises = (
  maxValues: MaxValuesType,
  filledExercises: FilledExercise[],
): MaxValuesType =>
  filledExercises.reduce(
    (values, exercise) =>
      applyMaxValueToDirections(
        values,
        exercise.config.directions,
        calculateAdjustedMaxValues(
          maxWeightByEpley(exercise.weight, exercise.reps),
        ),
      ),
    maxValues,
  );

const ManualStrengthTestScreen: FC = () => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const storeStrengthTestResult = useStoreStrengthTestResult();
  const workoutMaxValues = useUserWorkoutStore(
    (state) => state.workoutData.maxValues,
  );

  const [showSuccess, setShowSuccess] = useState(false);
  const [inputs, setInputs] = useState<Record<string, ExerciseInput>>({
    squat: createEmptyInput(),
    deadlift: createEmptyInput(),
    benchPress: createEmptyInput(),
    rowing: createEmptyInput(),
    shoulderPress: createEmptyInput(),
  });

  const exercises: Record<string, ExerciseConfig> = {
    squat: {
      label: t("training.manualStrengthTest.squat"),
      color: colors.squad,
      directions: WorkoutConstants.STRENGTH_TEST_DIRECTIONS.squad,
    },
    deadlift: {
      label: t("training.manualStrengthTest.deadlift"),
      color: colors.deadlift,
      directions: WorkoutConstants.STRENGTH_TEST_DIRECTIONS.deadlift,
    },
    benchPress: {
      label: t("training.manualStrengthTest.benchPress"),
      color: colors.benchPress,
      directions: WorkoutConstants.STRENGTH_TEST_DIRECTIONS.bench_press,
    },
    rowing: {
      label: t("training.manualStrengthTest.rowing"),
      color: colors.rowing,
      directions: WorkoutConstants.STRENGTH_TEST_DIRECTIONS.rowing,
    },
    shoulderPress: {
      label: t("training.manualStrengthTest.shoulderPress"),
      color: colors.shoulderPress,
      directions: WorkoutConstants.STRENGTH_TEST_DIRECTIONS.shoulder_press,
    },
  };

  const updateInput = (
    exercise: string,
    field: keyof ExerciseInput,
    value: string,
  ) => {
    setInputs((prev) => ({
      ...prev,
      [exercise]: { ...prev[exercise], [field]: value },
    }));
  };

  const handleSave = () => {
    const filledExercises: FilledExercise[] = [];
    let hasIncomplete = false;

    for (const [key, input] of Object.entries(inputs)) {
      const hasWeight = input.weight.trim() !== "";
      const hasReps = input.reps.trim() !== "";

      if (hasWeight !== hasReps) {
        hasIncomplete = true;
        break;
      }

      if (hasWeight && hasReps) {
        const weight = Number.parseFloat(input.weight);
        const reps = Number.parseInt(input.reps, 10);

        if (
          !Number.isNaN(weight) &&
          !Number.isNaN(reps) &&
          weight > 0 &&
          reps > 0
        ) {
          filledExercises.push({
            key,
            weight,
            reps,
            config: exercises[key],
          });
        }
      }
    }

    if (hasIncomplete) {
      Alert.alert(t("training.manualStrengthTest.incompleteError"));
      return;
    }

    if (filledExercises.length === 0) {
      Alert.alert(t("training.manualStrengthTest.validationError"));
      return;
    }

    const updatedMaxValues = applyFilledExercises(
      stampTestTime(workoutMaxValues),
      filledExercises,
    );
    // Only the entered exercises, so the performance tests get no value from an older maximum.
    const enteredMaxValues = applyFilledExercises(
      stampTestTime(DEFAULT_MAX_VALUES),
      filledExercises,
    );

    try {
      storeStrengthTestResult(updatedMaxValues, enteredMaxValues);
      setShowSuccess(true);
    } catch (error) {
      Logger.logError(error as Error);
      Alert.alert(t("common.error"));
    }
  };

  const renderExerciseSection = (exerciseKey: string) => {
    const config = exercises[exerciseKey];
    const input = inputs[exerciseKey];

    return (
      <Box
        key={exerciseKey}
        marginBottom="l"
        testID={`manual-test-${exerciseKey}`}
      >
        <Box flexDirection="row" alignItems="center" marginBottom="s" gap="s">
          <Box
            width={12}
            height={12}
            borderRadius="round"
            style={{ backgroundColor: config.color }}
          />
          <Text variant="subtitle" color="onSurface">
            {config.label}
          </Text>
        </Box>

        <Box flexDirection="row" gap="s">
          <Box flex={1}>
            <TextInputField
              value={input.weight}
              placeholder={t("training.manualStrengthTest.weightPlaceholder")}
              accessibilityLabel={t("training.manualStrengthTest.weightLabel", {
                exercise: config.label,
              })}
              icon={IconScaleOutline}
              onChange={(value) => updateInput(exerciseKey, "weight", value)}
              keyboardType="numeric"
            />
          </Box>
          <Box flex={1}>
            <TextInputField
              value={input.reps}
              placeholder={t("training.manualStrengthTest.repsPlaceholder")}
              accessibilityLabel={t("training.manualStrengthTest.repsLabel", {
                exercise: config.label,
              })}
              icon={IconDialpad}
              onChange={(value) => updateInput(exerciseKey, "reps", value)}
              keyboardType="number-pad"
            />
          </Box>
        </Box>
      </Box>
    );
  };

  const handleGoOn = () => {
    router.back();
  };

  if (showSuccess) {
    return (
      <>
        <Stack.Screen
          options={{
            title: t("training.success.title"),
            headerLeft: () => null,
            headerBackVisible: false,
            gestureEnabled: false,
          }}
        />
        <Box flex={1} backgroundColor="surface">
          <ScrollView
            contentContainerStyle={[{ flexGrow: 1 }, contentColumnStyle]}
          >
            <Box flex={1} paddingVertical="m">
              <PowerTest isSuccessScreen={true} />
            </Box>
          </ScrollView>

          <Box padding="l">
            <ContentColumn>
              <Button
                variant="primary"
                onPress={handleGoOn}
                testID="manual-test-go-on-button"
                style={{ marginBottom: insets.bottom }}
              >
                {t("training.success.goOn")}
              </Button>
            </ContentColumn>
          </Box>
        </Box>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: t("training.manualStrengthTest.title"),
          headerLeft: () => <BackHeader />,
        }}
      />
      <Box flex={1} backgroundColor="surface">
        <KeyboardAwareScrollView
          contentContainerStyle={[
            { flexGrow: 1, padding: 16 },
            contentColumnStyle,
          ]}
        >
          <Text variant="body" color="onSurfaceVariant" marginBottom="s">
            {t("training.manualStrengthTest.description")}
          </Text>

          <Text
            variant="body"
            fontWeight="bold"
            color="primary"
            marginBottom="l"
          >
            {t("training.manualStrengthTest.barbellNote")}
          </Text>

          {Object.keys(exercises).map((key) => renderExerciseSection(key))}
        </KeyboardAwareScrollView>

        <Box padding="l">
          <ContentColumn>
            <Button
              variant="primary"
              onPress={handleSave}
              testID="manual-test-save-button"
              style={{ marginBottom: insets.bottom }}
            >
              {t("training.manualStrengthTest.save")}
            </Button>
          </ContentColumn>
        </Box>
      </Box>
    </>
  );
};

export default ManualStrengthTestScreen;
