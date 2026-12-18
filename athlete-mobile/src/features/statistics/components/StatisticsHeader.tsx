import { StatisticsExportButton } from "@/features/statistics/components/StatisticsExportButton";
import { StatisticsExportMenu } from "@/features/statistics/components/StatisticsExportMenu";
import type { ExportKind } from "@/features/statistics/models/statisticsCsv";
import type { ScaleType } from "@/features/statistics/models/WorkoutsData";
import { ChoiceChips } from "@/form/ChoiceChips";
import { SegmentedControl } from "@/form/SegmentedControl";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import type { FC } from "react";
import { useTranslation } from "react-i18next";

const SCALES: ScaleType[] = ["week", "month", "year", "total"];

interface StatisticsHeaderProps {
  kind: ExportKind;
  onKindChange: (kind: ExportKind) => void;
  scale: ScaleType;
  setScale: (scale: ScaleType) => void;
  sideBySide: boolean;
}

const isScale = (value: string): value is ScaleType =>
  SCALES.some((scale) => scale === value);

interface KindToggleProps {
  value: ExportKind;
  onChange: (kind: ExportKind) => void;
}

const KindToggle: FC<KindToggleProps> = ({ value, onChange }) => {
  const { t } = useTranslation();

  return (
    <SegmentedControl<ExportKind>
      accessibilityLabel={t("statistics.tabs.label")}
      value={value}
      onChange={onChange}
      options={[
        {
          value: "workouts",
          label: t("statistics.tabs.workouts"),
          testID: "statistics-tab-workouts",
        },
        {
          value: "strength-tests",
          label: t("statistics.tabs.powerTest"),
          testID: "statistics-tab-tests",
        },
      ]}
    />
  );
};

/**
 * Headline, Training / Power test toggle, range chips and "CSV".
 * Side by side, both views show: the toggle hides and "CSV" offers both views.
 */
export const StatisticsHeader: FC<StatisticsHeaderProps> = ({
  kind,
  onKindChange,
  scale,
  setScale,
  sideBySide,
}) => {
  const { t } = useTranslation();

  return (
    <Box
      paddingHorizontal="m"
      paddingTop="l"
      paddingBottom="s"
      gap="m"
      testID="statistics-header"
    >
      <Text variant="display" accessibilityRole="header">
        {t("statistics.screenTitle")}
      </Text>
      {!sideBySide && <KindToggle value={kind} onChange={onKindChange} />}
      <Box flexDirection="row" alignItems="center" gap="s">
        <Box flex={1}>
          <ChoiceChips
            size="compact"
            accessibilityLabel={t("statistics.workouts.scalesLabel")}
            value={scale}
            onChange={(value) => {
              if (isScale(value)) setScale(value);
            }}
            options={SCALES.map((option) => ({
              value: option,
              label: t(`statistics.workouts.scalesShort.${option}`),
              accessibilityLabel: t(`statistics.workouts.scales.${option}`),
            }))}
          />
        </Box>
        {sideBySide ? (
          <StatisticsExportMenu scale={scale} />
        ) : (
          <StatisticsExportButton kind={kind} scale={scale} />
        )}
      </Box>
    </Box>
  );
};
