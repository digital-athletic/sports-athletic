import {
  ProfileSidebar,
  useShowsProfileSidebar,
} from "@/features/more/ProfileSidebar";
import { Box } from "@/theme/Box";
import { Stack } from "expo-router";
import { useState } from "react";

/**
 * Profile/More Stack Layout
 *
 * Profile hub with settings, exercises, tutorials, and more.
 * Legacy: MoreStack (Stack Navigator)
 */
export const unstable_settings = {
  anchor: "more",
};

export default function ProfileStackLayout() {
  const showsSidebar = useShowsProfileSidebar();
  const [detailScreenName, setDetailScreenName] = useState<string>();

  return (
    <Box flex={1} flexDirection="row">
      {showsSidebar && <ProfileSidebar detailScreenName={detailScreenName} />}
      <Box flex={1}>
        <Stack
          screenOptions={{
            headerShown: true,
            headerBackButtonDisplayMode: "minimal",
            animation: showsSidebar ? "none" : "default",
          }}
          screenListeners={{
            state: (event) =>
              setDetailScreenName(event.data.state.routes.at(1)?.name),
          }}
        />
      </Box>
    </Box>
  );
}
