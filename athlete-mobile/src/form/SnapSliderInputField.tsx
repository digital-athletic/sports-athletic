import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { Slider } from "@expo/ui/community/slider";
import { type FC, useState } from "react";
import { Pressable } from "react-native";

type Option = { value: number; label: string };

type Props = {
  accessibilityLabel?: string;
  descriptionText?: string | null;
  onChange: (value: number) => void;
  sliderOptions: Option[];
  startItem: number;
  step?: number;
};

const LABEL_HIT_SLOP = 12;
const DOT_SIZE = 6;

/**
 * The label of the selected option, or a dot for every other option, so the
 * row fits at any text size.
 */
const OptionMark: FC<{ label: string; selected: boolean }> = ({
  label,
  selected,
}) =>
  selected ? (
    <Text variant="small" color="primary">
      {label}
    </Text>
  ) : (
    <Box
      width={DOT_SIZE}
      height={DOT_SIZE}
      borderRadius="round"
      backgroundColor="outlineVariant"
    />
  );

export const SnapSliderInputField: FC<Props> = ({
  accessibilityLabel,
  descriptionText,
  onChange,
  sliderOptions,
  startItem,
  step = 1,
}) => {
  const { colors } = useTheme();

  const [selectedIndex, setSelectedIndex] = useState<number>(startItem ?? 0);

  const selectIndex = (index: number) => {
    if (index === selectedIndex) {
      return;
    }
    setSelectedIndex(index);
    onChange(sliderOptions[index].value);
  };

  // onValueChange fires on every drag frame, so only a new index counts.
  const handleValueChange = (value: number) => {
    selectIndex(Math.round(value));
  };

  return (
    <Box>
      {descriptionText ? <Text variant="body">{descriptionText}</Text> : null}
      <Box marginTop="s" paddingHorizontal="m">
        {/* @expo/ui has no scheme prop for the slider, so native details such as the thumb shadow follow the device. */}
        <Slider
          accessibilityLabel={accessibilityLabel}
          maximumTrackTintColor={colors.surfaceContainerHigh}
          maximumValue={Math.max(0, sliderOptions.length - 1)}
          minimumTrackTintColor={colors.brandContainer}
          minimumValue={0}
          onValueChange={handleValueChange}
          step={step}
          thumbTintColor={colors.brandContainer}
          value={selectedIndex}
        />
        <Box
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          marginTop="s"
        >
          {sliderOptions.map((opt, idx) => {
            const selected = idx === selectedIndex;
            return (
              <Pressable
                key={opt.label + idx}
                accessibilityRole="button"
                accessibilityLabel={opt.label}
                accessibilityState={{ selected }}
                hitSlop={LABEL_HIT_SLOP}
                onPress={() => selectIndex(idx)}
              >
                <OptionMark label={opt.label} selected={selected} />
              </Pressable>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
};
