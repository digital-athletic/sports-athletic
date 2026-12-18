import { useAgeGroup } from "@/features/anamnesis/useAgeGroup";
import { canTakeStrengthTest } from "@/features/training/utils/strengthTestUtils";
import { useUserProfileStore } from "@/store/userProfileStore";

/**
 * Athletes under 16 take no strength test. Until the profile is complete, the
 * stored birthday is the day it was created, so the age only counts afterwards.
 */
export const useOffersStrengthTest = (): boolean => {
  const ageGroup = useAgeGroup();
  const anamnesisCompleted = useUserProfileStore(
    (state) => state.anamnesisCompleted,
  );

  return !anamnesisCompleted || canTakeStrengthTest(ageGroup);
};
