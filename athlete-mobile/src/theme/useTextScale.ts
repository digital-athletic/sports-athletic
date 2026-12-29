import { useWindowDimensions } from "react-native";

/** How much larger than the default the user has set the text size, e.g. 2 for double, never below 1. */
export const useTextScale = (): number =>
  Math.max(1, useWindowDimensions().fontScale);
