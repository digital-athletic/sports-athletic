import { ColumnScrollBox } from "@/common/ColumnScrollBox";
import { ColorSchemeSettingItem } from "@/features/more/ColorSchemeSettingItem";
import { NotificationSettingsSection } from "@/features/more/NotificationSettingsSection";
import { Box } from "@/theme/Box";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

/**
 * App settings: color scheme and notification preferences.
 * Legacy: views/more/pages/Notifications
 */
export default function SettingsScreen() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Screen options={{ title: t("more.appSettings") }} />
      <ColumnScrollBox
        flex={1}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <ColorSchemeSettingItem />
        <Box height={10} backgroundColor="surfaceContainerHigh" />
        <NotificationSettingsSection />
      </ColumnScrollBox>
    </>
  );
}
