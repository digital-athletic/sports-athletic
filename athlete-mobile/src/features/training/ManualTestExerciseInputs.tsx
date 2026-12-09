import { TextInputField } from "@/form/TextInputField";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import IconDialpad from "@tabler/icons-react-native/IconDialpad";
import IconScaleOutline from "@tabler/icons-react-native/IconScaleOutline";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

/** The values typed for one exercise, kept as text until the test is saved. */
export type ManualTestInput = {
  weight: string;
  reps: string;
};

type Props = {
  exerciseKey: string;
  label: string;
  /** Color of the exercise's line in the power test chart. */
  color: string;
  input: ManualTestInput;
  onChange: (field: keyof ManualTestInput, value: string) => void;
};

/** Weight and reps fields for one exercise of the manual strength test. */
export const ManualTestExerciseInputs: FC<Props> = ({
  exerciseKey,
  label,
  color,
  input,
  onChange,
}) => {
  const { t } = useTranslation();

  return (
    <Box marginBottom="l" testID={`manual-test-${exerciseKey}`}>
      <Box flexDirection="row" alignItems="center" marginBottom="s" gap="s">
        <Box
          width={12}
          height={12}
          borderRadius="round"
          style={{ backgroundColor: color }}
        />
        <Text variant="subtitle" color="onSurface">
          {label}
        </Text>
      </Box>

      <Box flexDirection="row" gap="s">
        <Box flex={1}>
          <TextInputField
            value={input.weight}
            placeholder={t("training.manualStrengthTest.weightPlaceholder")}
            accessibilityLabel={t("training.manualStrengthTest.weightLabel", {
              exercise: label,
            })}
            icon={IconScaleOutline}
            onChange={(value) => onChange("weight", value)}
            keyboardType="numeric"
          />
        </Box>
        <Box flex={1}>
          <TextInputField
            value={input.reps}
            placeholder={t("training.manualStrengthTest.repsPlaceholder")}
            accessibilityLabel={t("training.manualStrengthTest.repsLabel", {
              exercise: label,
            })}
            icon={IconDialpad}
            onChange={(value) => onChange("reps", value)}
            keyboardType="number-pad"
          />
        </Box>
      </Box>
    </Box>
  );
};
