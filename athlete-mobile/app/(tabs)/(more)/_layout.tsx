import {
  ProfileSidebar,
  useShowsProfileSidebar,
} from "@/features/more/ProfileSidebar";
import { Box } from "@/theme/Box";
import { Stack, useNavigationContainerRef } from "expo-router";
import {
  CommonActions,
  type NavigationState,
} from "expo-router/react-navigation";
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
  const navigationRef = useNavigationContainerRef();
  const [stackState, setStackState] = useState<NavigationState>();

  const openDetailScreen = (
    screenName: string,
    params: Record<string, string>,
  ) => {
    const menuRoute = stackState?.routes[0];
    if (!stackState || !menuRoute) return;
    navigationRef.dispatch({
      ...CommonActions.reset({
        ...stackState,
        index: 1,
        routes: [menuRoute, { name: screenName, params }],
      }),
      target: stackState.key,
    });
  };

  return (
    <Box flex={1} flexDirection="row">
      {showsSidebar && (
        <ProfileSidebar
          detailScreenName={stackState?.routes.at(1)?.name}
          openDetailScreen={openDetailScreen}
        />
      )}
      <Box flex={1}>
        <Stack
          screenOptions={({ route, navigation }) => {
            const isDetailRoot =
              showsSidebar &&
              navigation.getState().routes.at(1)?.key === route.key;
            return {
              headerShown: true,
              headerBackButtonDisplayMode: "minimal",
              headerBackVisible: isDetailRoot ? false : undefined,
              headerLeft: isDetailRoot ? () => null : undefined,
              gestureEnabled: !isDetailRoot,
              animation: showsSidebar ? "none" : "default",
            };
          }}
          screenListeners={{
            state: (event) => setStackState(event.data.state),
          }}
        />
      </Box>
    </Box>
  );
}
