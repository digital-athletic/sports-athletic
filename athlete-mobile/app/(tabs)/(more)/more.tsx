/**
 * More/Profile Menu Screen
 *
 * Main menu and profile hub with navigation to settings, profile, and account management.
 * Legacy: views/more/More
 */

import { ProfileMenuList } from "@/features/more/ProfileMenuList";
import { useShowsProfileSidebar } from "@/features/more/ProfileSidebar";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

export default function MoreScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const showsSidebar = useShowsProfileSidebar();

  return (
    <>
      <Stack.Screen
        options={{
          title: showsSidebar ? "" : t("screens.more.title"),
          headerShadowVisible: false,
          headerStyle: { backgroundColor: colors.surface },
        }}
      />
      {showsSidebar ? (
        <Box
          flex={1}
          backgroundColor="surface"
          justifyContent="center"
          alignItems="center"
          padding="l"
        >
          <Text variant="body" color="onSurfaceVariant" textAlign="center">
            {t("screens.more.chooseEntryHint")}
          </Text>
        </Box>
      ) : (
        <ProfileMenuList />
      )}
    </>
  );
}
