import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { useIsLargeText } from "@/theme/useIsLargeText";
import { type FC, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions } from "react-native";

// Seven days at large text leave no room for a label, so the row wraps after four.
const LARGE_TEXT_COLUMNS = 4;

type WeekdayToggleProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  width: number;
};

/** One day of the week row. */
export const WeekdayToggle: FC<WeekdayToggleProps> = ({
  label,
  active,
  onPress,
  width,
}) => {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.day,
        {
          width,
          backgroundColor: active
            ? colors.primary
            : colors.surfaceContainerLowest,
          borderColor: active ? colors.primary : colors.outlineVariant,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      // react-native-web 0.21 maps only the aria props, not accessibilityState.
      aria-selected={active}
    >
      <Text
        variant="body"
        fontWeight={active ? "700" : "500"}
        color={active ? "onPrimary" : "onSurface"}
      >
        {label}
      </Text>
    </Pressable>
  );
};

type WeekdayRowProps = {
  days: Omit<WeekdayToggleProps, "width">[];
};

/**
 * The days of the week side by side, all equally wide. At large text the row
 * wraps, and the days of the second row keep the width of the first.
 */
export const WeekdayRow: FC<WeekdayRowProps> = ({ days }) => {
  const { spacing } = useTheme();
  const window = useWindowDimensions();
  const isLargeText = useIsLargeText();
  const [rowWidth, setRowWidth] = useState(window.width - 2 * spacing.l);

  const columns = isLargeText ? LARGE_TEXT_COLUMNS : days.length;
  const dayWidth = Math.floor(
    (rowWidth - spacing.xs * (columns - 1)) / columns,
  );

  return (
    <Box
      flexDirection="row"
      flexWrap="wrap"
      gap="xs"
      onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
      testID="weekday-row"
    >
      {days.map((day) => (
        <WeekdayToggle key={day.label} {...day} width={dayWidth} />
      ))}
    </Box>
  );
};

const styles = StyleSheet.create({
  day: {
    minHeight: 56,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1.5,
  },
});
