import { AsyncStorageService } from "@/services/AsyncStorageService";
import { PushNotificationService } from "@/services/PushNotificationService";
import { useAuthStore } from "@/store/authStore";
import { useUserWorkoutStore } from "@/store/userWorkoutStore";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";

const asyncStorageService = new AsyncStorageService();
const pushNotificationService = new PushNotificationService();

/** Workout reminder preference of the user and whether the system allows notifications. */
export const useNotificationSettings = () => {
  const router = useRouter();
  const userId = useAuthStore((state) => state.auth?.userId);
  const trainingPlan = useUserWorkoutStore((state) => state.trainingPlan);

  const [allowedInApp, setAllowedInApp] = useState(true);
  const [allowedBySystem, setAllowedBySystem] = useState(true);

  useEffect(() => {
    if (!userId) return;
    void Promise.all([
      asyncStorageService.getAllowNotifications(userId),
      pushNotificationService.systemAllowsNotifications(),
    ]).then(([appAllowed, osAllowed]) => {
      setAllowedInApp(appAllowed);
      setAllowedBySystem(osAllowed);
    });
  }, [userId]);

  const toggleReminders = async (enabled: boolean) => {
    if (!userId) return;
    setAllowedInApp(enabled);
    await asyncStorageService.setAllowNotifications(enabled, userId);
    if (enabled && trainingPlan) {
      pushNotificationService.createWorkoutRemindersFromTrainingPlan(
        trainingPlan,
      );
    } else {
      pushNotificationService.cancelAllWorkoutReminderNotifications();
    }
  };

  const openSystemSettings = async () => {
    if (!userId) return;
    void pushNotificationService.openSystemNotificationSettings();
    await asyncStorageService.setAllowNotifications(true, userId);
    if (trainingPlan) {
      pushNotificationService.createWorkoutRemindersFromTrainingPlan(
        trainingPlan,
      );
    }
    router.back();
  };

  return { allowedInApp, allowedBySystem, toggleReminders, openSystemSettings };
};
