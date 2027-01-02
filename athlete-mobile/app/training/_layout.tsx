import { featureFlags } from "@/config/featureFlags";
import { useUserProfileStore } from "@/store/userProfileStore";
import { useTheme } from "@/theme/theme";
import { Redirect, Stack } from "expo-router";

/**
 * Training Stack Layout
 *
 * Active training session flow; gestures disabled on key screens.
 * Protected by Stack.Protected in the root layout; training-list is also
 * gated here on the checklist flag. Until the profile is complete, every
 * training opens the questionnaire, because the age decides the exercises.
 */
export default function TrainingLayout() {
  const { colors } = useTheme();
  const needsAnamnesis = useUserProfileStore(
    (state) => state._hasHydrated && !state.anamnesisCompleted,
  );

  if (needsAnamnesis) return <Redirect href="/anamnesis" />;

  return (
    <Stack
      screenOptions={{
        // Without it, iOS 26 shows the glass system bar.
        headerStyle: { backgroundColor: colors.surfaceContainerLow },
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="new" />
      <Stack.Screen name="training-overview" />
      {/* Phones stay in portrait: in landscape the video would push the timer,
          set and exercise name out of view. Android 16 ignores this lock on
          tablets, so there the video moves next to the content. */}
      <Stack.Screen
        name="training-active"
        options={{ orientation: "portrait" }}
      />
      <Stack.Screen name="training-success" />
      {/* Same video height problem as training-active. */}
      <Stack.Screen
        name="exercise-information"
        options={{ orientation: "portrait" }}
      />
      <Stack.Screen name="manual-strength-test" />
      <Stack.Screen name="muscle-soreness" />
      <Stack.Protected guard={featureFlags.trainingListViewEnabled}>
        <Stack.Screen name="training-list" />
      </Stack.Protected>
    </Stack>
  );
}
