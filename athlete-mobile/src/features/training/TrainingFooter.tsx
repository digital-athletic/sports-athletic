import { AppIcon } from "@/common/AppIcon";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { TouchableBox } from "@/theme/TouchableBox";
import { FC } from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import IconPlayerTrackNextFilled from "@tabler/icons-react-native/IconPlayerTrackNextFilled";

export const FOOTER_HEIGHT = 80;

type Props = {
  isSkipHidden?: boolean;
  nextExerciseName: string | undefined;
  onSkipPress: () => void;
  onHeightChange?: (height: number) => void;
};

export const TrainingFooter: FC<Props> = ({
  isSkipHidden = false,
  nextExerciseName,
  onSkipPress,
  onHeightChange,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const nextDisplayName = t("training.active.nextExercise", {
    exerciseName: nextExerciseName ?? t("training.active.finished"),
  });

  return (
    <Box
      position="absolute"
      bottom={0}
      left={0}
      right={0}
      backgroundColor="surfaceContainerLow"
      borderTopWidth={1}
      borderTopColor="outlineVariant"
      onLayout={(event) => onHeightChange?.(event.nativeEvent.layout.height)}
    >
      <Box style={{ paddingBottom: insets.bottom }} padding="m">
        {!isSkipHidden ? (
          <TouchableBox
            justifyContent="center"
            alignItems="center"
            onPress={onSkipPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={t("training.list.skipExercise")}
          >
            <AppIcon
              icon={IconPlayerTrackNextFilled}
              size={24}
              color={colors.brandContainer}
              decorative
            />
          </TouchableBox>
        ) : (
          <Box height={24} />
        )}
        <Text marginBottom="xs" fontWeight="bold" marginTop="m">
          {nextDisplayName}
        </Text>
      </Box>
    </Box>
  );
};
