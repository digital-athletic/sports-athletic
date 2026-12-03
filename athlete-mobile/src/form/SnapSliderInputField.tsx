import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { useIsLargeText } from "@/theme/useIsLargeText";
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

type OptionLabelsProps = {
  options: Option[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

/** One tappable label per option, spread under the slider steps. */
const OptionLabels: FC<OptionLabelsProps> = ({
  options,
  selectedIndex,
  onSelect,
}) => (
  <Box flexDirection="row" justifyContent="space-between" marginTop="s">
    {options.map((opt, idx) => {
      const selected = idx === selectedIndex;
      return (
        <Pressable
          key={opt.label + idx}
          accessibilityRole="button"
          accessibilityState={{ selected }}
          hitSlop={LABEL_HIT_SLOP}
          onPress={() => onSelect(idx)}
        >
          <Text variant="small" color={selected ? "primary" : undefined}>
            {opt.label}
          </Text>
        </Pressable>
      );
    })}
  </Box>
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
  // At large text the labels under the slider no longer fit in one row, so
  // only the selected one shows, above the slider.
  const isLargeText = useIsLargeText();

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
      {isLargeText && (
        <Text variant="body" fontWeight="700" color="primary" marginTop="s">
          {sliderOptions[selectedIndex].label}
        </Text>
      )}
      <Box marginTop="s" paddingHorizontal="m">
        <Slider
          accessibilityLabel={accessibilityLabel}
          maximumTrackTintColor={colors.surfaceContainerHigh}
          maximumValue={Math.max(0, sliderOptions.length - 1)}
          minimumTrackTintColor={colors.primary}
          minimumValue={0}
          onValueChange={handleValueChange}
          step={step}
          thumbTintColor={colors.primary}
          value={selectedIndex}
        />
        {!isLargeText && (
          <OptionLabels
            options={sliderOptions}
            selectedIndex={selectedIndex}
            onSelect={selectIndex}
          />
        )}
      </Box>
    </Box>
  );
};
