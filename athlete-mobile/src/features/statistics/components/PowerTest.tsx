import { ActionMenu } from "@/common/ActionMenu";
import { SectionActionLabel } from "@/common/SectionActionButton";
import { featureFlags } from "@/config/featureFlags";
import { useAgeGroup } from "@/features/anamnesis/useAgeGroup";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { canTakeStrengthTest } from "@/features/training/utils/strengthTestUtils";
import { Box } from "@/theme/Box";
import { Button } from "@/theme/Button";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import IconPlus from "@tabler/icons-react-native/IconPlus";
import { useRouter } from "expo-router";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { usePowerTestData } from "../hooks/usePowerTestData";
import { useStrengthTestActions } from "../hooks/useStrengthTestActions";
import { StatisticsListHeader } from "./StatisticsListHeader";
import { PowerTestChartCard } from "./PowerTestChartCard";
import { PowerTestResultCard } from "./PowerTestResultCard";

interface PowerTestProps {
  isSuccessScreen?: boolean;
  /** Undefined shows the whole history. */
  scale?: ScaleType;
}

/** Big "Start Strength Test" and "Enter Strength Test Results" buttons below "Your test results", before the first result. */
const PowerTestActions: FC = () => {
  const { t } = useTranslation();
  const { startTest, enterResults } = useStrengthTestActions();

  return (
    <Box gap="s">
      <Button
        variant="cta"
        onPress={startTest}
        accessibilityLabel={t("statistics.powerTest.startNewTest")}
        testID="power-test-start-button"
      >
        {t("statistics.powerTest.startNewTest")}
      </Button>
      <Button
        variant="ctaOutline"
        onPress={enterResults}
        accessibilityLabel={t("statistics.powerTest.enterManually")}
        testID="power-test-manual-input-button"
      >
        {t("statistics.powerTest.enterManually")}
      </Button>
    </Box>
  );
};

/** "+ Add" next to "Your test results" once a result exists; opens a menu with the same two actions. */
const AddStrengthTestMenu: FC = () => {
  const { t } = useTranslation();
  const { startTest, enterResults } = useStrengthTestActions();

  return (
    <ActionMenu
      accessibilityLabel={t("statistics.powerTest.addTest")}
      testID="power-test-add-menu"
      actions={[
        {
          id: "start",
          label: t("statistics.powerTest.startNewTest"),
          onSelect: startTest,
        },
        {
          id: "enter",
          label: t("statistics.powerTest.enterManually"),
          onSelect: enterResults,
        },
      ]}
    >
      <SectionActionLabel icon={IconPlus} label={t("statistics.add")} />
    </ActionMenu>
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

/** Power test view, top part: the chart and "Show performance tests". */
export const PowerTestOverview: FC<
  PowerTestProps & { fillHeight?: boolean }
> = ({ isSuccessScreen = false, scale, fillHeight }) => {
  const { hasChartData } = usePowerTestData({ scale });

  return (
    <Box flexGrow={1} gap="m">
      <PowerTestChartCard
        hasChartData={hasChartData}
        scale={scale}
        fillHeight={fillHeight}
      />
      {!isSuccessScreen && featureFlags.performanceTestsEnabled && (
        <PerformanceTestsLink />
      )}
    </Box>
  );
};

/**
 * Power test view, bottom part: "Your test results" and one expandable card per result.
 * Before the first result the big buttons follow the list, afterwards "+ Add" in the title row.
 */
export const PowerTestResults: FC<PowerTestProps> = ({
  isSuccessScreen = false,
  scale,
}) => {
  const { t } = useTranslation();
  const showsStrengthTestActions =
    canTakeStrengthTest(useAgeGroup()) && !isSuccessScreen;
  const {
    sortedHistory,
    hasStoredResults,
    isEntryExpanded,
    toggleHistoryEntry,
  } = usePowerTestData({ expandFirstEntry: isSuccessScreen, scale });

  return (
    <Box gap="s" testID="power-test-results-container">
      <StatisticsListHeader title={t("statistics.powerTest.yourResults")}>
        {showsStrengthTestActions && hasStoredResults && (
          <AddStrengthTestMenu />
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
      {showsStrengthTestActions && !hasStoredResults && <PowerTestActions />}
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
