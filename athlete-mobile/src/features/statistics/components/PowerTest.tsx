import { featureFlags } from "@/config/featureFlags";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { useRouter } from "expo-router";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { useOffersStrengthTest } from "../hooks/useOffersStrengthTest";
import { usePowerTestData } from "../hooks/usePowerTestData";
import { useStrengthTestActions } from "../hooks/useStrengthTestActions";
import { PowerTestChartCard } from "./PowerTestChartCard";
import { PowerTestResultCard } from "./PowerTestResultCard";
import { StatisticsExportButton } from "./StatisticsExportButton";
import { StatisticsListHeader } from "./StatisticsListHeader";

interface PowerTestProps {
  isSuccessScreen?: boolean;
  /** Undefined shows the whole history. */
  scale?: ScaleType;
}

/** "Start test" and "Enter results" side by side, below "Show performance tests". */
const StrengthTestButtons: FC = () => {
  const { t } = useTranslation();
  const { startTest, enterResults } = useStrengthTestActions();
  const rounded = { borderRadius: useTheme().borderRadii.xl };

  return (
    <Box flexDirection="row" gap="s">
      <Box flex={1}>
        <Button
          variant="secondary"
          onPress={startTest}
          style={rounded}
          testID="power-test-start-button"
        >
          {t("statistics.powerTest.startTest")}
        </Button>
      </Box>
      <Box flex={1}>
        <Button
          variant="secondary"
          onPress={enterResults}
          style={rounded}
          testID="power-test-manual-input-button"
        >
          {t("statistics.powerTest.enterResults")}
        </Button>
      </Box>
    </Box>
  );
};

/** Opens the performance tests, which athletes of every age group can record. */
const PerformanceTestsLink: FC = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const { borderRadii } = useTheme();

  return (
    <Button
      variant="secondary"
      onPress={() => router.push("/(tabs)/statistics/performance-tests")}
      style={{ borderRadius: borderRadii.xl }}
      testID="power-test-performance-tests-link"
    >
      {t("statistics.powerTest.showPerformanceTests")}
    </Button>
  );
};

/** Power test view, top part: the chart, then "Show performance tests" with the strength test actions. */
export const PowerTestOverview: FC<
  PowerTestProps & { fillHeight?: boolean }
> = ({ isSuccessScreen = false, scale, fillHeight }) => {
  const offersStrengthTest = useOffersStrengthTest();

  return (
    <Box flexGrow={1} gap="m">
      <PowerTestChartCard scale={scale} fillHeight={fillHeight} />
      {!isSuccessScreen && (
        <Box gap="s">
          {featureFlags.performanceTestsEnabled && <PerformanceTestsLink />}
          {offersStrengthTest && <StrengthTestButtons />}
        </Box>
      )}
    </Box>
  );
};

/** Power test view, bottom part: "Your test results" with "CSV", and one expandable card per result. */
export const PowerTestResults: FC<PowerTestProps> = ({
  isSuccessScreen = false,
  scale,
}) => {
  const { t } = useTranslation();
  const {
    sortedHistory,
    hasStoredResults,
    isEntryExpanded,
    toggleHistoryEntry,
  } = usePowerTestData({ expandFirstEntry: isSuccessScreen, scale });

  return (
    <Box gap="s" testID="power-test-results-container">
      <StatisticsListHeader title={t("statistics.powerTest.yourResults")}>
        {!isSuccessScreen && scale && (
          <StatisticsExportButton kind="strength-tests" scale={scale} />
        )}
      </StatisticsListHeader>
      {sortedHistory.length === 0 ? (
        <Box alignItems="center" testID="power-test-no-results">
          <Text variant="subtitle" textAlign="center" color="onSurfaceVariant">
            {hasStoredResults
              ? t("statistics.powerTest.noTestInRange")
              : t("statistics.powerTest.noTestYet")}
          </Text>
        </Box>
      ) : (
        <Box gap="s" testID="power-test-results-list">
          {sortedHistory.map((item, index) => (
            <PowerTestResultCard
              key={`${item.testAt}-${index}`}
              result={item}
              expanded={isEntryExpanded(index)}
              onToggle={() => toggleHistoryEntry(index)}
              testID={`power-test-entry-${index}`}
            />
          ))}
        </Box>
      )}
    </Box>
  );
};

/**
 * Power Test Statistics Component
 *
 * Displays power test history with chart visualization and results list.
 */
export const PowerTest: FC<PowerTestProps> = (props) => (
  <Box
    gap="m"
    paddingHorizontal="m"
    paddingTop="s"
    paddingBottom="l"
    testID="power-test-container"
  >
    <PowerTestOverview {...props} />
    <PowerTestResults {...props} />
  </Box>
);
