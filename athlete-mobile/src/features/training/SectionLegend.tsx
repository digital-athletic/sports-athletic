import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { type FC } from "react";
import { useTranslation } from "react-i18next";

export const SectionLegend: FC = () => {
  const { t } = useTranslation();

  return (
    <Box justifyContent="space-between" flexDirection="column">
      <Text variant="xSmall" textAlign="center" padding="s">
        {t("training.status.week")}
      </Text>
      <Box alignSelf="stretch" marginBottom="l">
        <Text variant="xSmall" textAlign="center" padding="s">
          {t("training.status.intensity")}
        </Text>
      </Box>
    </Box>
  );
};
