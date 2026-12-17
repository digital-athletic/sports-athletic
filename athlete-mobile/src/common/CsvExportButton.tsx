import IconDownload from "@tabler/icons-react-native/IconDownload";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { AppIcon } from "@/common/AppIcon";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { TouchableBox } from "@/theme/TouchableBox";

type CsvExportButtonProps = {
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
  testID: string;
};

/**
 * Download icon with the text "CSV", grey while disabled, with the size and tap area of
 * the header icon buttons. Shown in the Performance tests header and after the Statistics range chips.
 */
export const CsvExportButton: FC<CsvExportButtonProps> = ({
  onPress,
  disabled,
  accessibilityLabel,
  testID,
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const color = disabled ? "outline" : "primary";

  return (
    <TouchableBox
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      testID={testID}
      flexDirection="row"
      alignItems="center"
      minHeight={36}
      hitSlop={4}
      paddingHorizontal="s"
    >
      <AppIcon icon={IconDownload} size={16} color={colors[color]} />
      <Text variant="small" fontWeight="700" color={color} marginLeft="xs">
        {t("common.csv")}
      </Text>
    </TouchableBox>
  );
};
