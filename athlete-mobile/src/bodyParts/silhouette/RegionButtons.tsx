import { type FC } from "react";
import { Pressable } from "react-native";
import { parseViewBox } from "./silhouetteData";
import {
  type SilhouetteData,
  type SilhouetteRegion,
  type SilhouetteRegionId,
} from "./types";

type RegionButtonsProps = {
  data: SilhouetteData;
  isChecked: (region: SilhouetteRegionId) => boolean;
  getRegionLabel: (region: SilhouetteRegionId) => string;
  onRegionPress: (region: SilhouetteRegionId) => void;
};

const area = ({ bounds: [, , width, height] }: SilhouetteRegion) =>
  width * height;

/**
 * Screen reader targets over the muscles on iOS and Android. "box-none" lets
 * touches through to the exact shapes; "none" would also stop TalkBack from
 * finding a muscle by touch. Smaller muscles come last, on top of larger ones.
 */
export const RegionButtons: FC<RegionButtonsProps> = ({
  data,
  isChecked,
  getRegionLabel,
  onRegionPress,
}) => {
  const viewBox = parseViewBox(data.viewBox);

  return [...data.regions]
    .sort((a, b) => area(b) - area(a))
    .map(({ id, bounds: [left, top, width, height] }) => (
      <Pressable
        key={id}
        role="checkbox"
        aria-label={getRegionLabel(id)}
        aria-checked={isChecked(id)}
        pointerEvents="box-none"
        onPress={() => onRegionPress(id)}
        // VoiceOver would otherwise tap the center, which can miss the muscle.
        onAccessibilityTap={() => onRegionPress(id)}
        style={{
          position: "absolute",
          left: `${((left - viewBox.minX) / viewBox.width) * 100}%`,
          top: `${((top - viewBox.minY) / viewBox.height) * 100}%`,
          width: `${(width / viewBox.width) * 100}%`,
          height: `${(height / viewBox.height) * 100}%`,
        }}
      />
    ));
};
