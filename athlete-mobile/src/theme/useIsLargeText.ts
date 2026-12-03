import { useWindowDimensions } from "react-native";

// React Native reports 1.353 for the largest standard iOS text size and 1.786
// for the first accessibility size, so this value splits the two.
export const LARGE_TEXT_SCALE = 1.5;

/**
 * True at the iOS accessibility text sizes, where layouts that put labels or
 * tiles side by side run out of room.
 */
export const useIsLargeText = (): boolean =>
  useWindowDimensions().fontScale >= LARGE_TEXT_SCALE;
