import { Stack } from "expo-router";

/**
 * Statistics Stack Layout
 *
 * Statistics and progress tracking screens.
 * Legacy: StatisticsStack (Stack Navigator)
 */
export const unstable_settings = {
  anchor: "index",
};

export default function StatisticsStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
    </Stack>
  );
}
