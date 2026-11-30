import type {
  DurationAthlete,
  DurationContext,
} from "@/features/training/workoutGenerator/durationEstimate";

/**
 * Builds the context the duration estimate reads: a BEGINNER man at a
 * training place with weights. The overrides set level, gender or place.
 *
 * generateDurationContext({ level: "PROFESSIONAL", hasWeights: false })
 * → { athlete: { level: "PROFESSIONAL", gender: "m" }, hasWeights: false }
 */
export const generateDurationContext = ({
  hasWeights = true,
  ...athleteOverrides
}: Partial<DurationAthlete> & {
  hasWeights?: boolean;
} = {}): DurationContext => ({
  athlete: { level: "BEGINNER", gender: "m", ...athleteOverrides },
  hasWeights,
});
