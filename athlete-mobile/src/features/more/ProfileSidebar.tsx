import {
  ProfileSidebarContext,
  type ProfileSidebarState,
} from "@/features/more/ListItem";
import { ProfileMenuList } from "@/features/more/ProfileMenuList";
import { Box } from "@/theme/Box";
import { Text } from "@/theme/Text";
import { useTheme } from "@/theme/theme";
import { useWindowClass } from "@/theme/useWindowClass";
import { type FC } from "react";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SIDEBAR_WIDTH = 360;

export const useShowsProfileSidebar = (): boolean =>
  useWindowClass() === "tallLandscape";

export const ProfileSidebar: FC<ProfileSidebarState> = ({
  detailScreenName,
  openDetailScreen,
}) => {
  const { t } = useTranslation();
  const { spacing } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Box
      testID="profile-sidebar"
      width={SIDEBAR_WIDTH}
      backgroundColor="surface"
      borderRightWidth={1}
      borderColor="outlineVariant"
      style={{ paddingLeft: insets.left }}
    >
      <Box
        paddingHorizontal="l"
        paddingBottom="s"
        style={{ paddingTop: insets.top + spacing.l }}
      >
        <Text variant="title" accessibilityRole="header">
          {t("screens.more.title")}
        </Text>
      </Box>
      <ProfileSidebarContext value={{ detailScreenName, openDetailScreen }}>
        <ProfileMenuList />
      </ProfileSidebarContext>
    </Box>
  );
};
