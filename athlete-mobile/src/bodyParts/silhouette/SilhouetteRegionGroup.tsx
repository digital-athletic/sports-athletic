import { type FC, type PropsWithChildren } from "react";
import { G } from "react-native-svg";

export type SilhouetteRegionGroupProps = {
  label: string;
  checked: boolean;
  testID: string;
  onPress: () => void;
};

/**
 * A muscle region that takes touches on iOS and Android. Screen readers use the
 * RegionButtons on top instead, so the label and checked state stay unused here.
 */
export const SilhouetteRegionGroup: FC<
  PropsWithChildren<SilhouetteRegionGroupProps>
> = ({ testID, onPress, children }) => (
  <G testID={testID} onPress={onPress}>
    {children}
  </G>
);
