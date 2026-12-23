import { SECTION_ACTION_HEIGHT } from "@/common/SectionActionButton";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { type FC, type PropsWithChildren } from "react";

/** Title row of "Recent workouts" and "Your test results", with "+ Add" at its end. */
export const StatisticsListHeader: FC<PropsWithChildren<{ title: string }>> = ({
  title,
  children,
}) => (
  <Box
    flexDirection="row"
    alignItems="center"
    justifyContent="space-between"
    minHeight={SECTION_ACTION_HEIGHT}
  >
    <Text variant="sectionLabel" accessibilityRole="header" flexShrink={1}>
      {title}
    </Text>
    {children}
  </Box>
);
