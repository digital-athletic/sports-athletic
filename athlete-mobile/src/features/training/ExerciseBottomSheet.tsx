import { useTheme } from "@/theme/theme";
import { BottomSheet, RNHostView } from "@expo/ui";
import { type FC, type ReactElement } from "react";
import {
  type LayoutChangeEvent,
  ScrollView,
  type StyleProp,
  useWindowDimensions,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** How the sheet content lays out its controls and the details below them. */
export type ExerciseSheetSections = {
  onControlsLayout?: (event: LayoutChangeEvent) => void;
  detailsStyle?: StyleProp<ViewStyle>;
};

export type ExerciseBottomSheetProps = {
  isPresented: boolean;
  /** Allows a drag up to expand the sheet. iOS only. */
  isExpandable: boolean;
  /** Shows the details below the controls at full height. */
  isExpanded: boolean;
  /** Called when a drag moves the sheet between both heights. iOS only. */
  onExpandedChange: (isExpanded: boolean) => void;
  onDismiss: () => void;
  children: (sections: ExerciseSheetSections) => ReactElement | null;
};

// Web caps a content sized sheet at 85% of the window, and the drag handle
// takes about 48 points of it.
const MAX_SHEET_FRACTION = 0.85;
const DRAG_HANDLE_HEIGHT = 48;
const HIDDEN = { display: "none" } as const;

/**
 * Sheet of the checklist set, sized to its content. Expanding adds the details
 * and scrolls once they reach the largest sheet, since switching to snap
 * points would remount the content. iOS uses its own file, where a drag also
 * expands the sheet.
 */
export const ExerciseBottomSheet: FC<ExerciseBottomSheetProps> = ({
  isPresented,
  isExpanded,
  onDismiss,
  children,
}) => {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const maxHeight =
    height * MAX_SHEET_FRACTION -
    insets.top -
    insets.bottom -
    DRAG_HANDLE_HEIGHT;

  const content = children({ detailsStyle: isExpanded ? undefined : HIDDEN });

  // @expo/ui has no scheme prop for the sheet, so it follows the device. The
  // sheet colors are set explicitly; scrim and drag handle still follow the device.
  return (
    <BottomSheet
      isPresented={isPresented}
      onDismiss={onDismiss}
      contentPadding={0}
      containerColor={colors.surface}
      contentColor={colors.onSurface}
      testID="training-list-sheet"
    >
      {content && (
        <RNHostView matchContents={{ vertical: true }}>
          <ScrollView style={{ maxHeight }}>{content}</ScrollView>
        </RNHostView>
      )}
    </BottomSheet>
  );
};
