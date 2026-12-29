import { RADAR_CHART_SIZING } from "@/charts/radarChartConfig";
import { CONTENT_MAX_WIDTH, contentColumnStyle } from "@/common/ContentColumn";
import {
  PowerTest,
  PowerTestOverview,
  PowerTestResults,
} from "@/features/statistics/components/PowerTest";
import { StatisticsHeader } from "@/features/statistics/components/StatisticsHeader";
import {
  RecentWorkouts,
  Workouts,
  WorkoutsOverview,
} from "@/features/statistics/components/Workouts";
import { useOffersStrengthTest } from "@/features/statistics/hooks/useOffersStrengthTest";
import type { ExportKind } from "@/features/statistics/models/statisticsCsv";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { Box } from "@/theme/Box";
import { ScrollBox } from "@/theme/ScrollBox";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { useTextScale } from "@/theme/useTextScale";
import { type FC, type PropsWithChildren, useState } from "react";
import { useTranslation } from "react-i18next";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Training and Power test each need the radar chart card plus its padding, more with larger text. */
const useFitsSideBySide = (): boolean => {
  const { spacing, cardVariants } = useTheme();
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  const chartMinWidth = Math.max(
    RADAR_CHART_SIZING.containerWidth,
    RADAR_CHART_SIZING.contentWidth * useTextScale(),
  );
  const viewMinWidth =
    chartMinWidth + 2 * (spacing.m + cardVariants.outlined.borderWidth);

  return width - left - right >= 2 * viewMinWidth;
};

const SideBySideColumn: FC<PropsWithChildren> = ({ children }) => (
  <Box flex={1} paddingHorizontal="m" gap="s">
    {children}
  </Box>
);

/**
 * Training left, Power test right. The charts share the first row and the lists the second,
 * so "Recent workouts" and "Your test results" start at the same height.
 */
const SideBySide: FC<{ scale: ScaleType }> = ({ scale }) => {
  const { t } = useTranslation();

  return (
    <Box gap="m" paddingBottom="l">
      <Box flexDirection="row">
        <SideBySideColumn>
          <Text variant="sectionTitle" accessibilityRole="header">
            {t("statistics.tabs.workouts")}
          </Text>
          <WorkoutsOverview scale={scale} />
        </SideBySideColumn>
        <SideBySideColumn>
          <Text variant="sectionTitle" accessibilityRole="header">
            {t("statistics.tabs.powerTest")}
          </Text>
          <PowerTestOverview scale={scale} fillHeight />
        </SideBySideColumn>
      </Box>
      <Box flexDirection="row">
        <SideBySideColumn>
          <RecentWorkouts scale={scale} />
        </SideBySideColumn>
        <SideBySideColumn>
          <PowerTestResults scale={scale} />
        </SideBySideColumn>
      </Box>
    </Box>
  );
};

/**
 * Statistics tab. The range chips apply to Training and Power test. A wide window
 * shows both side by side, a narrow one shows one of them behind the toggle.
 * Athletes under 16 take no strength test, so they see Training only.
 */
export const StatisticsScreen: FC = () => {
  const [kind, setKind] = useState<ExportKind>("workouts");
  const [scale, setScale] = useState<ScaleType>("total");
  const { top, left, right } = useSafeAreaInsets();
  const sideInsets = { paddingLeft: left, paddingRight: right };
  // A camera island in landscape blocks both sides alike. On iOS an inset on one side
  // only marks the status icons beside the camera, which the header keeps clear of.
  // On Android it is a camera cutout or the navigation bar, along the whole side.
  const marksStatusIcons = Platform.OS === "ios" && (left === 0 || right === 0);
  const viewInsets = marksStatusIcons ? undefined : sideInsets;
  const showsPowerTest = useOffersStrengthTest();
  const sideBySide = useFitsSideBySide() && showsPowerTest;
  const singleView =
    showsPowerTest && kind === "strength-tests" ? (
      <PowerTest scale={scale} />
    ) : (
      <Workouts scale={scale} />
    );

  return (
    <ScrollBox
      flex={1}
      backgroundColor="surface"
      contentContainerStyle={[
        { paddingTop: top },
        contentColumnStyle,
        { maxWidth: 2 * CONTENT_MAX_WIDTH },
      ]}
    >
      {/* The folded iPhone Duo shows the time and network icons on the right, next to the camera. */}
      <Box style={sideInsets} testID="statistics-header-area">
        <StatisticsHeader
          kind={kind}
          onKindChange={setKind}
          scale={scale}
          setScale={setScale}
          showsToggle={showsPowerTest && !sideBySide}
        />
      </Box>
      <Box
        flex={4}
        flexDirection="column"
        justifyContent="center"
        alignItems="stretch"
        style={viewInsets}
        testID="statistics-views"
      >
        {sideBySide ? <SideBySide scale={scale} /> : singleView}
      </Box>
    </ScrollBox>
  );
};
