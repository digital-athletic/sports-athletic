import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { TouchableBox } from "@/theme/TouchableBox";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";
import { type TrainingSectionType } from "./models/TrainingSection";
import { SectionWeekBars } from "./SectionWeekBars";
import { getPassedWeeksSinceDate } from "./utils/timeUtils";
import { getIntensityForSection } from "./utils/trainingSectionUtils";

export const SECTION_TILE_WIDTH = 132;
// The bars and the label split the tile height, so the tile needs its own.
const SECTION_TILE_HEIGHT = 140;

/**
 * Returns the tile size for the system text size. The tile grows with the
 * font scale, so the week numbers and the focus label keep their room at large text.
 */
export const useSectionTileSize = () => {
  const { fontScale } = useWindowDimensions();
  // Small text keeps the default size, so the bars stay large enough to read.
  const scale = Math.max(1, fontScale);

  return {
    width: SECTION_TILE_WIDTH * scale,
    height: SECTION_TILE_HEIGHT * scale,
  };
};

interface TrainingSectionTileProps {
  section: TrainingSectionType;
  sectionIndex: number;
  weekCount: number;
  isActive: boolean;
  onPress: () => void;
}

export const TrainingSectionTile: FC<TrainingSectionTileProps> = ({
  section,
  sectionIndex,
  weekCount,
  isActive,
  onPress,
}) => {
  const { t } = useTranslation();
  const weeksPassed = getPassedWeeksSinceDate(section.start);
  const intensity = getIntensityForSection(section.type);
  const { width, height } = useSectionTileSize();
  const sectionName = t(`training.sections.${section.type}`);
  const weeks = Array.from(
    { length: section.numOfWeeks },
    (_, i) => weekCount + i,
  ).join(", ");

  return (
    <TouchableBox
      testID="training-section-tile"
      accessibilityRole="button"
      accessibilityLabel={t("training.status.sectionA11yLabel", {
        weeks,
        section: sectionName,
      })}
      width={width}
      height={height}
      justifyContent="center"
      alignItems="center"
      paddingHorizontal="m"
      paddingTop="m"
      paddingBottom="xs"
      marginRight="m"
      onPress={onPress}
      backgroundColor={isActive ? "primaryContainer" : "surfaceContainerLowest"}
      borderRadius="l"
    >
      <Box flex={3} justifyContent="center" alignSelf="stretch">
        <SectionWeekBars
          sectionWeeksCount={section.numOfWeeks}
          startWeek={weekCount}
          sectionIndex={sectionIndex}
          activeWeek={weeksPassed}
          intensity={intensity}
        />
      </Box>
      <Box flex={1} justifyContent="center" alignSelf="stretch" paddingTop="xs">
        <Text
          variant="xSmall"
          textAlign="center"
          fontWeight={isActive ? "700" : "400"}
          color={isActive ? "primary" : "onSurface"}
        >
          {sectionName}
        </Text>
      </Box>
    </TouchableBox>
  );
};
