import { Box } from "@/theme/Box";
import { type ComponentProps, type FC } from "react";
import { StyleSheet } from "react-native";

// Android and Material name no number, so forms stay about as wide as on a large phone.
export const CONTENT_MAX_WIDTH = 640;

const styles = StyleSheet.create({
  column: { width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" },
});

/**
 * Centers content and caps its width. A window narrower than the cap, like a
 * phone in portrait, keeps the full width. For a list's contentContainerStyle,
 * where a wrapping ContentColumn does not fit.
 */
export const contentColumnStyle = styles.column;

/** Box that centers its content and caps its width, see contentColumnStyle. */
export const ContentColumn: FC<ComponentProps<typeof Box>> = ({
  style,
  ...props
}) => <Box style={[contentColumnStyle, style]} {...props} />;
