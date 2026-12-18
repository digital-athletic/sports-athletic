import { useTheme } from "@/theme/theme";
import { useAppColorScheme } from "@/theme/useAppColorScheme";
import { BottomSheet, Group, Host, RNHostView } from "@expo/ui/swift-ui";
import {
  frame,
  presentationBackground,
  presentationDetents,
  presentationDragIndicator,
  type PresentationDetent,
} from "@expo/ui/swift-ui/modifiers";
import {
  type FC,
  type PropsWithChildren,
  useEffect,
  useRef,
  useState,
} from "react";
import { ScrollView, type ScrollViewInstance } from "react-native";
import { type ExerciseBottomSheetProps } from "./ExerciseBottomSheet";

const EXPANDED_DETENT: PresentationDetent = "large";

const SheetScroll: FC<PropsWithChildren<{ isExpanded: boolean }>> = ({
  isExpanded,
  children,
}) => {
  const scrollRef = useRef<ScrollViewInstance>(null);

  // The collapsed sheet only has room for the controls at the top.
  useEffect(() => {
    if (!isExpanded) scrollRef.current?.scrollTo({ y: 0 });
  }, [isExpanded]);

  return (
    <RNHostView>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        scrollEnabled={isExpanded}
      >
        {children}
      </ScrollView>
    </RNHostView>
  );
};

/**
 * Rests at the height of the controls, and a drag up reveals the details
 * below them. Toggling fitToContents or matchContents instead would remount
 * the content and restart the set.
 */
export const ExerciseBottomSheet: FC<ExerciseBottomSheetProps> = ({
  isPresented,
  isExpandable,
  isExpanded,
  onExpandedChange,
  onDismiss,
  children,
}) => {
  const { colors } = useTheme();
  const colorScheme = useAppColorScheme();
  const [controlsHeight, setControlsHeight] = useState<number>();
  const collapsedDetent: PresentationDetent = controlsHeight
    ? { height: controlsHeight }
    : "medium";

  const content = children({
    onControlsLayout: (event) =>
      setControlsHeight(event.nativeEvent.layout.height),
  });

  return (
    <Host
      style={{ position: "absolute" }}
      colorScheme={colorScheme}
      pointerEvents="none"
    >
      <BottomSheet
        isPresented={isPresented}
        onIsPresentedChange={(presented) => {
          if (!presented) onDismiss();
        }}
        testID="training-list-sheet"
      >
        <Group
          modifiers={[
            frame({ maxWidth: Infinity, alignment: "topLeading" }),
            presentationDragIndicator("visible"),
            presentationBackground(colors.surface),
            presentationDetents(
              isExpandable
                ? [collapsedDetent, EXPANDED_DETENT]
                : [collapsedDetent],
              {
                selection: isExpanded ? EXPANDED_DETENT : collapsedDetent,
                onSelectionChange: (detent) =>
                  onExpandedChange(detent === EXPANDED_DETENT),
              },
            ),
          ]}
        >
          {content && (
            <SheetScroll isExpanded={isExpanded}>{content}</SheetScroll>
          )}
        </Group>
      </BottomSheet>
    </Host>
  );
};
