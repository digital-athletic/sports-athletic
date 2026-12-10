import { useUserProfileStore } from "@/store/userProfileStore";
import { Box } from "@/theme/Box";
import { Card } from "@/theme/Card";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { type TFunction } from "i18next";
import { type FC, type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  type LayoutChangeEvent,
  Platform,
  useWindowDimensions,
} from "react-native";
import { BodyPartsTagChips } from "./BodyPartsTagChips";
import { BodySilhouette } from "./silhouette/BodySilhouette";
import { regionsForTag, toMuscleTag } from "./silhouette/regionMapping";
import { parseViewBox, SILHOUETTES } from "./silhouette/silhouetteData";
import {
  type SilhouetteGender,
  type SilhouetteRegionId,
} from "./silhouette/types";
import { type MuscleType, type Side } from "./types";

type MuscleSorenessSelectorProps = {
  tags: MuscleType[];
  onChange?: (tags: MuscleType[]) => void;
};

const SIDES: readonly Side[] = ["FRONT", "BACK"];

const SIDE_LABEL_KEYS = {
  FRONT: "common.bodyParts.front",
  BACK: "common.bodyParts.back",
} as const satisfies Record<Side, string>;

// Keeps the regions as large in landscape as in portrait.
const FIGURE_SHARE_OF_LONGER_SIDE = 0.5;
const CARD_PADDING = "l";
const GAP = "l";
// Wider than GAP so a tap near the edge of one figure does not hit the other.
const FIGURE_GAP = "xl";
const CHIPS_MIN_WIDTH = 200;
// The chips sit beside the card only with at least this share of its width,
// which keeps them below the card on tall windows.
const CHIPS_SHARE_OF_CARD = 0.8;
// Alone on its line the card spans the full width, next to the chips it takes
// a quarter of the free width.
const CARD_GROW = 1;
const CHIPS_GROW = 3;

// Web conveys the state via aria-checked; native react-native-svg drops
// accessibilityState, so screen readers get it via the label instead.
function regionLabel(
  t: TFunction,
  side: Side,
  region: SilhouetteRegionId,
  selected: boolean,
): string {
  const label = t(`muscles.${toMuscleTag(region, side)}`);
  return selected && Platform.OS !== "web"
    ? `${label}, ${t("common.bodyParts.selected")}`
    : label;
}

type SelectorLayoutProps = {
  figures: ReactNode;
  chips: ReactNode;
  chipsBasis: number;
  onLayout: (event: LayoutChangeEvent) => void;
};

/**
 * The chips and the back figure wrap below when the row is too narrow. At large
 * text the chips basis can be wider than the row, so the chips shrink to it.
 */
const SelectorLayout: FC<SelectorLayoutProps> = ({
  figures,
  chips,
  chipsBasis,
  onLayout,
}) => (
  <Box
    flexDirection="row"
    flexWrap="wrap"
    gap={GAP}
    onLayout={onLayout}
    testID="soreness-selector"
  >
    <Card
      variant="outlined"
      backgroundColor="surfaceContainerLow"
      overflow="hidden"
      flexGrow={CARD_GROW}
    >
      <Box padding={CARD_PADDING}>
        <Box
          flexDirection="row"
          flexWrap="wrap"
          justifyContent="center"
          gap={FIGURE_GAP}
          testID="soreness-figure"
        >
          {figures}
        </Box>
      </Box>
    </Card>
    <Box
      flexGrow={CHIPS_GROW}
      flexShrink={1}
      flexBasis={chipsBasis}
      testID="selected-muscles"
    >
      {chips}
    </Box>
  </Box>
);

const widthToHeight = (gender: SilhouetteGender, side: Side): number => {
  const viewBox = parseViewBox(SILHOUETTES[gender][side].viewBox);
  return viewBox.width / viewBox.height;
};

/** Large text grows the figures for bigger touch zones, up to the card width. */
function useSelectorSize(gender: SilhouetteGender) {
  const { spacing, cardVariants } = useTheme();
  const { width, height, fontScale } = useWindowDimensions();
  const [selectorWidth, setSelectorWidth] = useState(width);
  const textScale = Math.max(1, fontScale);
  const cardInset = spacing[CARD_PADDING] + cardVariants.outlined.borderWidth;
  const rowWidth = selectorWidth - 2 * cardInset;

  const scaledHeight =
    Math.round(
      Math.max(width, height) * FIGURE_SHARE_OF_LONGER_SIDE * textScale,
    ) -
    2 * spacing[CARD_PADDING];
  const widestRatio = Math.max(
    ...SIDES.map((side) => widthToHeight(gender, side)),
  );
  const figureHeight = Math.min(
    scaledHeight,
    Math.floor(rowWidth / widestRatio),
  );
  const figureWidths = SIDES.map((side) =>
    Math.round(figureHeight * widthToHeight(gender, side)),
  );
  const cardWidth =
    figureWidths[0] + spacing[FIGURE_GAP] + figureWidths[1] + 2 * cardInset;
  const chipsBasis = Math.max(
    CHIPS_MIN_WIDTH * textScale,
    Math.round(CHIPS_SHARE_OF_CARD * cardWidth),
  );
  const onSelectorLayout = (event: LayoutChangeEvent) => {
    const { width: measured } = event.nativeEvent.layout;
    // Web reports 0 for a hidden stack screen, which would size the figures negative.
    if (measured > 0) setSelectorWidth(measured);
  };

  return { figureHeight, figureWidths, chipsBasis, onSelectorLayout };
}

type SorenessFigureProps = {
  side: Side;
  gender: SilhouetteGender;
  tags: MuscleType[];
  width: number;
  height: number;
  onRegionPress: (region: SilhouetteRegionId) => void;
};

const SorenessFigure: FC<SorenessFigureProps> = ({
  side,
  gender,
  tags,
  width,
  height,
  onRegionPress,
}) => {
  const { t } = useTranslation();
  const sideId = side.toLowerCase();

  // The header lets screen reader users jump between the two figures.
  return (
    <Box alignItems="center" gap="xs">
      <Text variant="label" accessibilityRole="header">
        {t(SIDE_LABEL_KEYS[side])}
      </Text>
      <BodySilhouette
        gender={gender}
        side={side}
        highlights={[
          {
            regions: tags.flatMap((tag) => regionsForTag(tag, side)),
            color: "primary",
          },
        ]}
        width={width}
        height={height}
        testID={`muscle-silhouette-${sideId}`}
        regionTestIDPrefix={`silhouette-${sideId}-region-`}
        onRegionPress={onRegionPress}
        getRegionLabel={(region, selected) =>
          regionLabel(t, side, region, selected)
        }
      />
    </Box>
  );
};

/**
 * Soreness selection on touchable, gender-aware front and back body
 * silhouettes. Emits lateralized MuscleType values (left biceps stays left);
 * tags outside the silhouette vocabulary (legacy persisted values) pass through
 * untouched.
 */
export const MuscleSorenessSelector: FC<MuscleSorenessSelectorProps> = ({
  tags,
  onChange,
}) => {
  const { personalData } = useUserProfileStore();
  const { figureHeight, figureWidths, chipsBasis, onSelectorLayout } =
    useSelectorSize(personalData.gender);

  const toggleRegion = (side: Side, region: SilhouetteRegionId) => {
    const tag = toMuscleTag(region, side);
    const next = tags.includes(tag)
      ? tags.filter((entry) => entry !== tag)
      : [...tags, tag];
    onChange?.(next);
  };

  const figures = SIDES.map((side, index) => (
    <SorenessFigure
      key={side}
      side={side}
      gender={personalData.gender}
      tags={tags}
      width={figureWidths[index]}
      height={figureHeight}
      onRegionPress={(region) => toggleRegion(side, region)}
    />
  ));
  const chips = (
    <BodyPartsTagChips
      tags={tags}
      onClick={(tag) => onChange?.(tags.filter((entry) => entry !== tag))}
    />
  );

  return (
    <SelectorLayout
      figures={figures}
      chips={chips}
      chipsBasis={chipsBasis}
      onLayout={onSelectorLayout}
    />
  );
};
