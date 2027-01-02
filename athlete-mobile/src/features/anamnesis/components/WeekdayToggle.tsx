import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { type FC, useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions } from "react-native";

// A day fits its two letter label, which grows with the text size, plus its
// border and some space around the label, which do not.
const DAY_LABEL_WIDTH = 24;
const DAY_FRAME_WIDTH = 10;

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
            ? colors.brandContainer
            : colors.surfaceContainerLowest,
          borderColor: active ? colors.brandContainer : colors.outlineVariant,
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
        color={active ? "onBrandContainer" : "onSurface"}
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
 * The days of the week side by side, all equally wide. When the days get too
 * narrow for their labels the row wraps, and the days of the next row keep
 * the width of the first.
 */
export const WeekdayRow: FC<WeekdayRowProps> = ({ days }) => {
  const { spacing } = useTheme();
  const window = useWindowDimensions();
  const [rowWidth, setRowWidth] = useState(window.width - 2 * spacing.l);

  const minDayWidth =
    DAY_LABEL_WIDTH * Math.max(1, window.fontScale) + DAY_FRAME_WIDTH;
  const fittingDays = Math.floor(
    (rowWidth + spacing.xs) / (minDayWidth + spacing.xs),
  );
  const columns = Math.min(days.length, Math.max(1, fittingDays));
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
