import { useUserProfileStore } from "@/store/userProfileStore";
import { Text } from "@/theme/Text";
import { renderRouter, screen } from "expo-router/testing-library";
import TrainingLayout from "../../../app/training/_layout";
import { RootProvider } from "../../utils/testUtils";

const openMuscleSoreness = () =>
  renderRouter(
    {
      "training/_layout": TrainingLayout,
      "training/muscle-soreness": () => <Text>Muscle soreness route</Text>,
      anamnesis: () => <Text>Questionnaire route</Text>,
    },
    { initialUrl: "/training/muscle-soreness", wrapper: RootProvider },
  );

describe("TrainingLayout: required profile", () => {
  beforeEach(() => {
    useUserProfileStore.getState().resetProfile();
    useUserProfileStore.getState().setHasHydrated(true);
  });

  it("opens the questionnaire instead of a training until the profile is complete", async () => {
    await openMuscleSoreness();

    expect(screen.getByText("Questionnaire route")).toBeOnTheScreen();
  });

  it("opens the training once the profile is complete", async () => {
    useUserProfileStore.getState().setAnamnesisCompleted(true);

    await openMuscleSoreness();

    expect(screen.getByText("Muscle soreness route")).toBeOnTheScreen();
  });

  it("stays on the training while the stored profile still loads", async () => {
    useUserProfileStore.getState().setHasHydrated(false);

    await openMuscleSoreness();

    expect(screen.getByText("Muscle soreness route")).toBeOnTheScreen();
  });
});
