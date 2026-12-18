import { Alert } from "@/common/Alert";
import { useUserProfileStore } from "@/store/userProfileStore";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";

/**
 * What "Start Strength Test" and "Enter Strength Test Results" do, for the big buttons
 * and the "+ Add" menu. Before the profile questionnaire is done, both show an alert instead.
 */
export const useStrengthTestActions = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const anamnesisCompleted = useUserProfileStore(
    (state) => state.anamnesisCompleted,
  );

  const runWithAnamnesis = (action: () => void) => () => {
    if (anamnesisCompleted) return action();
    Alert.alert(
      t("statistics.powerTest.testNotPossible"),
      t("statistics.powerTest.anamnesisNeeded"),
      [
        { text: t("common.ok"), onPress: () => {} },
        {
          text: t("statistics.powerTest.startNow"),
          onPress: () => router.replace("/anamnesis"),
        },
      ],
    );
  };

  return {
    startTest: runWithAnamnesis(() =>
      router.push({
        pathname: "/training/muscle-soreness",
        params: { type: "TEST_WORKOUT" },
      }),
    ),
    enterResults: runWithAnamnesis(() =>
      router.push("/training/manual-strength-test"),
    ),
  };
};
