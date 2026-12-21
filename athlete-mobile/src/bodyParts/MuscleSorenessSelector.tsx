import { SegmentedControl } from "@/form/SegmentedControl";
import { useUserProfileStore } from "@/store/userProfileStore";
import { Box } from "@/theme/Box";
import { Card } from "@/theme/Card";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { type TFunction } from "i18next";
import { type FC, type ReactElement, type ReactNode, useState } from "react";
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
const FIGURE_GAP = "xl";
const CHIPS_MIN_WIDTH = 200;
// The chips sit beside the card only with at least this share of its width,
// which keeps them below the card on tall windows.
const CHIPS_SHARE_OF_CARD = 0.8;
// Alone on its line the card spans the full width, next to the chips it takes
// a quarter of the free width.
const CARD_GROW = 1;
const CHIPS_GROW = 3;

// react-native-svg drops accessibilityState on iOS and Android, so the label
// announces the selection there. On web, aria-checked announces it.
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

const toggleTag = (tags: MuscleType[], tag: MuscleType): MuscleType[] =>
  tags.includes(tag) ? tags.filter((entry) => entry !== tag) : [...tags, tag];

type SelectorLayoutProps = {
  sideToggle: ReactElement | null;
  bodySides: ReactNode;
  chips: ReactNode;
  chipsBasis: number;
  onLayout: (event: LayoutChangeEvent) => void;
};

/**
 * The chips wrap below when the row is too narrow. At large text the chips
 * basis can be wider than the row, so the chips shrink to it.
 */
const SelectorLayout: FC<SelectorLayoutProps> = ({
  sideToggle,
  bodySides,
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
    {sideToggle !== null && <Box width="100%">{sideToggle}</Box>}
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
          {bodySides}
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

/** Large text grows the silhouettes for bigger touch zones, up to the card width. */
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
  const silhouetteHeight = Math.min(
    scaledHeight,
    Math.floor(rowWidth / widestRatio),
  );
  const silhouetteWidth = (side: Side) =>
    Math.round(silhouetteHeight * widthToHeight(gender, side));
  const figureWidth =
    silhouetteWidth("FRONT") + spacing[FIGURE_GAP] + silhouetteWidth("BACK");
  const fitsSideBySide = figureWidth <= rowWidth;
  const cardWidth = figureWidth + 2 * cardInset;
  const chipsBasis = Math.max(
    CHIPS_MIN_WIDTH * textScale,
    Math.round(CHIPS_SHARE_OF_CARD * cardWidth),
  );
  const onSelectorLayout = (event: LayoutChangeEvent) => {
    const { width: measured } = event.nativeEvent.layout;
    // Web reports 0 for a hidden stack screen, which would size the silhouettes negative.
    if (measured > 0) setSelectorWidth(measured);
  };

  return {
    silhouetteHeight,
    silhouetteWidth,
    fitsSideBySide,
    chipsBasis,
    onSelectorLayout,
  };
}

type BodySideProps = {
  side: Side;
  gender: SilhouetteGender;
  tags: MuscleType[];
  width: number;
  height: number;
  showLabel: boolean;
  onRegionPress: (region: SilhouetteRegionId) => void;
};

const BodySide: FC<BodySideProps> = ({
  side,
  gender,
  tags,
  width,
  height,
  showLabel,
  onRegionPress,
}) => {
  const { t } = useTranslation();
  const sideId = side.toLowerCase();

  return (
    <Box alignItems="center" gap="xs">
      {showLabel && (
        <Text variant="label" accessibilityRole="header">
          {t(SIDE_LABEL_KEYS[side])}
        </Text>
      )}
      <BodySilhouette
        gender={gender}
        side={side}
        highlights={[
          {
            regions: tags.flatMap((tag) => regionsForTag(tag, side)),
            color: "brandContainer",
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

type SideToggleProps = {
  value: Side;
  onChange: (side: Side) => void;
};

const SideToggle: FC<SideToggleProps> = ({ value, onChange }) => {
  const { t } = useTranslation();

  return (
    <SegmentedControl<Side>
      accessibilityLabel={t("common.bodyParts.side")}
      value={value}
      onChange={onChange}
      options={SIDES.map((side) => ({
        value: side,
        label: t(SIDE_LABEL_KEYS[side]),
      }))}
    />
  );
};

/**
 * Soreness selection on touchable, gender-aware front and back body
 * silhouettes, side by side, or behind a front/back toggle when the row is too
 * narrow for both. Emits lateralized MuscleType values (left biceps stays
 * left); tags outside the silhouette vocabulary (legacy persisted values) pass
 * through untouched.
 */
export const MuscleSorenessSelector: FC<MuscleSorenessSelectorProps> = ({
  tags,
  onChange,
}) => {
  const { personalData } = useUserProfileStore();
  const [toggledSide, setToggledSide] = useState<Side>("FRONT");
  const {
    silhouetteHeight,
    silhouetteWidth,
    fitsSideBySide,
    chipsBasis,
    onSelectorLayout,
  } = useSelectorSize(personalData.gender);
  const shownSides = fitsSideBySide ? SIDES : [toggledSide];

  const sideToggle = fitsSideBySide ? null : (
    <SideToggle value={toggledSide} onChange={setToggledSide} />
  );
  const bodySides = shownSides.map((side) => (
    <BodySide
      key={side}
      side={side}
      gender={personalData.gender}
      tags={tags}
      width={silhouetteWidth(side)}
      height={silhouetteHeight}
      showLabel={fitsSideBySide}
      onRegionPress={(region) =>
        onChange?.(toggleTag(tags, toMuscleTag(region, side)))
      }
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
      sideToggle={sideToggle}
      bodySides={bodySides}
      chips={chips}
      chipsBasis={chipsBasis}
      onLayout={onSelectorLayout}
    />
  );
};
