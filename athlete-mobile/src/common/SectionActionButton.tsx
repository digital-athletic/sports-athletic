import { type FC } from "react";
import { AppIcon, type AppIconSource } from "@/common/AppIcon";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { TouchableBox } from "@/theme/TouchableBox";

/** Height of a section action. A heading without one keeps the same height. */
export const SECTION_ACTION_HEIGHT = 36;

interface SectionActionLabelProps {
  icon: AppIconSource;
  label: string;
  disabled?: boolean;
}

/**
 * Section action: small icon and text at the end of a heading that acts on the whole
 * section or page, such as "+ Add" next to "Your test results" or "CSV" on Statistics.
 */
export const SectionActionLabel: FC<SectionActionLabelProps> = ({
  icon,
  label,
  disabled = false,
}) => {
  const { colors } = useTheme();
  const color = disabled ? "outline" : "primary";

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      minHeight={SECTION_ACTION_HEIGHT}
      paddingHorizontal="s"
    >
      <AppIcon icon={icon} size={16} color={colors[color]} decorative />
      <Text variant="small" fontWeight="700" color={color} marginLeft="xs">
        {label}
      </Text>
    </Box>
  );
};

type SectionActionButtonProps = SectionActionLabelProps & {
  onPress: () => void;
  accessibilityLabel: string;
  testID: string;
};

/** A pressable section action. As a menu trigger, use `SectionActionLabel` alone. */
export const SectionActionButton: FC<SectionActionButtonProps> = ({
  onPress,
  accessibilityLabel,
  testID,
  disabled = false,
  ...label
}) => (
  <TouchableBox
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled }}
    hitSlop={4}
    testID={testID}
  >
    <SectionActionLabel disabled={disabled} {...label} />
  </TouchableBox>
);
