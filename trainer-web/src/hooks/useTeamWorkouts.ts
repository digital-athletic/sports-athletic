import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "../services/supabase";
import { transformWorkout } from "../utils/evaluations";
import type { TeamMember } from "../types/team";
import type {
  Athlete,
  UserCompletedWorkout,
  WorkoutData,
} from "../types/evaluations";
import { useLoad } from "./useLoad";

interface TeamWorkoutsData {
  athletes: Athlete[];
  athleteWorkouts: Record<string, { workouts: WorkoutData[] }>;
}

const toErrorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : "Failed to load workouts";

export function useTeamWorkouts(members: TeamMember[]) {
  const { t } = useTranslation();
  const [data, setData] = useState<TeamWorkoutsData>({
    athletes: [],
    athleteWorkouts: {},
  });

  const loadWorkouts = useCallback(async () => {
    // Owners and co-owners manage the group, they are not athletes in it.
    const athleteMembers = members.filter((m) => m.role === "member");

    if (athleteMembers.length === 0) {
      setData({ athletes: [], athleteWorkouts: {} });
      return;
    }

    const athletes: Athlete[] = athleteMembers.map((member) => ({
      id: member.user_id,
      displayName: member.display_name ?? t("evaluations.athletes.anonymous"),
    }));

    const userIds = athleteMembers.map((m) => m.user_id);
    const { data: workouts, error: workoutsError } = await supabase
      .from("user_completed_workouts")
      .select("*")
      .in("user_id", userIds)
      .order("workout_date", { ascending: false });

    if (workoutsError) {
      throw workoutsError;
    }

    // Group workouts by user_id
    const athleteWorkouts: Record<string, { workouts: WorkoutData[] }> = {};

    for (const athlete of athletes) {
      const userWorkouts = (workouts ?? [])
        .filter((w: UserCompletedWorkout) => w.user_id === athlete.id)
        .map(transformWorkout);
      athleteWorkouts[athlete.id] = { workouts: userWorkouts };
    }

    setData({ athletes, athleteWorkouts });
  }, [members, t]);

  const { loading, error, reload } = useLoad(loadWorkouts, toErrorMessage);

  return {
    ...data,
    loading,
    error,
    refresh: reload,
  };
}
