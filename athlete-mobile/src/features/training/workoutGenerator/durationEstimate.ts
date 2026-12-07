import {
  isLevelTag,
  type LevelTag,
  WorkoutConstants,
} from "@/constants/workoutConstants";
import {
  loadSkillCatalog,
  loadSkillCatalogEntry,
} from "@/data/loadSkillCatalog";
import { getUserLevel } from "@/features/training/utils/workoutUtils";
import type {
  GenderTag,
  IntensityValueType,
} from "@/features/training/models/Intensity";
import {
  type Block,
  type BlockPicks,
  type PicksBlock,
  readSkillSetListKind,
} from "@/schemas/aiwl.schema";
import type { UserType } from "@/schemas/user.schema";
import { readGenderTag } from "./exerciseValues/exerciseStartValues";
import { readSkillIntensity } from "./exerciseValues/skillIntensity";
import { readGenderLevelValue } from "./exerciseValues/startAndTargetValues";
import {
  type ResolvedBlockTiming,
  resolveBlockTiming,
  type TimedBlock,
} from "./setListBuilders/blockTiming";
import {
  BEFORE_SUPPORT_REST_SECONDS,
  BETWEEN_SUPPORT_SETS_REST_SECONDS,
  LAST_WORKING_SET_REST_SECONDS,
  readWorkingSetRests,
  WARM_UP_REST_SECONDS,
  WARM_UP_WEIGHT_PERCENTAGES,
} from "./setListBuilders/maxStrengthSetListBuilder";
import { opensWeightedPairWithWarmUpSet } from "./setListBuilders/standardSetListBuilder";
import {
  SUPPORT_SET_REPETITIONS,
  SUPPORT_SET_SECONDS,
} from "./setListBuilders/supportExercisePick";
import { readTrainingDayTimingDefaults } from "./setListBuilders/trainingDayTiming";

/** The athlete data the estimate reads. */
export interface DurationAthlete {
  readonly level: LevelTag;
  readonly gender: GenderTag;
}

/**
 * Reads the level and the gender key of the start values from the profile.
 *
 * readDurationAthlete({ personalData: { gender: "FEMALE", ... }, workoutData: { tags: { LEVEL: ["ADVANCED"] }, ... } })
 * → { level: "ADVANCED", gender: "w" }
 */
export const readDurationAthlete = (athlete: UserType): DurationAthlete => {
  // An unknown stored level reads as BEGINNER, like a missing one.
  const level = getUserLevel(athlete);
  return {
    level: isLevelTag(level) ? level : WorkoutConstants.LEVELS.BEGINNER,
    gender: readGenderTag(athlete),
  };
};

/** The athlete and the training place an estimate reads. */
export interface DurationContext {
  readonly athlete: DurationAthlete;
  readonly hasWeights: boolean;
}

/** A cardio duration block runs its length; any other is sized to it. */
type DurationBlock = Extract<Block, { kind: "duration" }>;

/** What the standard estimate lays out its sets with. */
interface StandardLayout {
  timing: ResolvedBlockTiming;
  setSeconds: number;
  warmUpSets: number;
}

// Changing exercises and setting up equipment add about a tenth.
const TRANSITION_OVERHEAD = 1.1;
const MAX_EXERCISE_COUNT = 50;

// A support set takes its repetitions or its seconds, whichever is longer.
const SUPPORT_SET_ESTIMATE_SECONDS = Math.max(
  SUPPORT_SET_REPETITIONS * WorkoutConstants.REP_DURATION_IN_S,
  SUPPORT_SET_SECONDS,
);
// The rest between two working sets: two support sets with their rests.
const readSupportRestSeconds = (level: LevelTag): number =>
  BEFORE_SUPPORT_REST_SECONDS +
  SUPPORT_SET_ESTIMATE_SECONDS +
  BETWEEN_SUPPORT_SETS_REST_SECONDS +
  SUPPORT_SET_ESTIMATE_SECONDS +
  readWorkingSetRests(level).afterSupport;

// The start value for the gender and level of the athlete, keyed like the
// exercise start values read it.
const readAthleteStart = (
  values: IntensityValueType["repetition"],
  athlete: DurationAthlete,
): number =>
  readGenderLevelValue(values, athlete.gender, athlete.level.toLowerCase()) ??
  0;

// No exercise is drawn yet, so a set takes the start of the weighted
// intensity config of the skill at every place.
const readIntensitySetSeconds = (
  skill: string,
  athlete: DurationAthlete,
): number => {
  const { startValue } = readSkillIntensity(loadSkillCatalog(), skill);
  return Math.max(
    readAthleteStart(startValue.repetition, athlete) *
      WorkoutConstants.REP_DURATION_IN_S,
    readAthleteStart(startValue.duration, athlete),
  );
};

// The block values override the training day defaults of the skill.
const readBlockTiming = (block: TimedBlock): ResolvedBlockTiming =>
  resolveBlockTiming(
    block,
    readTrainingDayTimingDefaults(block.skill, loadSkillCatalog()),
  );

// The builder adds a warm-up set to weighted pairs at a place with weights.
const countWarmUpSets = (skill: string, hasWeights: boolean): number =>
  hasWeights && opensWeightedPairWithWarmUpSet(skill) && !skill.endsWith("KG")
    ? 1
    : 0;

const readStandardLayout = (
  block: TimedBlock,
  { athlete, hasWeights }: DurationContext,
): StandardLayout => {
  const timing = readBlockTiming(block);
  return {
    timing,
    setSeconds:
      timing.setDuration ?? readIntensitySetSeconds(block.skill, athlete),
    warmUpSets: countWarmUpSets(block.skill, hasWeights),
  };
};

// Like the standard builder, a superset pairs two exercises and an odd last
// one trains alone. The estimate ignores the second side of one sided
// exercises and the longer rest between two pairs of the same muscle.
const estimateStandardSeconds = (
  { timing, setSeconds, warmUpSets }: StandardLayout,
  exerciseCount: number,
): number => {
  const { sets, superset, rest } = timing;
  const rounds = Math.max(1, sets) + warmUpSets;
  const estimateUnit = (size: 1 | 2): number => {
    const roundRest = size === 2 ? rest.withinSuperset : rest.betweenSets;
    const roundWork = size * setSeconds + (size - 1) * rest.withinSuperset;
    return rounds * roundWork + (rounds - 1) * roundRest + rest.afterExercise;
  };
  const pairs = superset === "none" ? 0 : Math.floor(exerciseCount / 2);
  const singles = exerciseCount - 2 * pairs;
  const blockClosing =
    (rest.afterBlock ?? rest.afterExercise) - rest.afterExercise;
  const seconds =
    pairs * estimateUnit(2) + singles * estimateUnit(1) + blockClosing;
  return seconds * TRANSITION_OVERHEAD;
};

// Per exercise the warm-up sets, then the working sets of the athlete level
// with two support sets between two of them, like the max strength builder.
const estimateMaxStrengthSeconds = (
  setSeconds: number,
  exerciseCount: number,
  level: LevelTag,
): number => {
  const warmUpSets = WARM_UP_WEIGHT_PERCENTAGES.length;
  const workingSets =
    WorkoutConstants.MAX_STRENGTH_SETS_PER_USER_LEVEL[level].length;
  const exerciseSeconds =
    warmUpSets * (setSeconds + WARM_UP_REST_SECONDS) +
    workingSets * setSeconds +
    (workingSets - 1) * readSupportRestSeconds(level) +
    LAST_WORKING_SET_REST_SECONDS;
  return exerciseCount * exerciseSeconds * TRANSITION_OVERHEAD;
};

// A count of pairs draws two exercises per count. The estimate ignores the
// second side of one sided exercises.
const countDrawnExercises = (block: DurationBlock, count: number): number => {
  const countBy =
    block.countBy ?? loadSkillCatalogEntry(block.skill)?.countBy ?? "exercises";
  return countBy === "pairs" ? 2 * count : count;
};

// Estimates the seconds of a duration block that draws `count` exercises, the
// way its set list builder lays them out. The max strength builder reads no
// block timing, setDuration included.
const estimateSizedBlockSeconds = (
  block: DurationBlock,
  count: number,
  context: DurationContext,
): number => {
  const exerciseCount = countDrawnExercises(block, count);
  if (readSkillSetListKind(block.skill) === "maxStrength") {
    return estimateMaxStrengthSeconds(
      readIntensitySetSeconds(block.skill, context.athlete),
      exerciseCount,
      context.athlete.level,
    );
  }
  return estimateStandardSeconds(
    readStandardLayout(block, context),
    exerciseCount,
  );
};

type BodyRegion = NonNullable<
  NonNullable<DurationBlock["bodyParts"]>["regions"]
>[number];

const REGION_TAGS: Record<BodyRegion, string> = {
  upperBody: "REGION_UPPER_BODY",
  lowerBody: "REGION_LOWER_BODY",
  core: "REGION_CORE",
  fullBody: "REGION_FULL_BODY",
};

// One pick per region with the count split evenly in region order; the
// leftover goes to the first regions, the regions beyond the count drop.
const splitCountOverRegions = (
  regions: readonly BodyRegion[],
  count: number,
): BlockPicks => {
  if (regions.length === 0) return [{ tags: [], count }];
  const trained = regions.slice(0, count);
  const share = Math.floor(count / trained.length);
  const leftover = count % trained.length;
  return trained.map((region, index) => ({
    tags: [REGION_TAGS[region]],
    count: share + (index < leftover ? 1 : 0),
  }));
};

/**
 * Reads a duration block as a picks block of its skill that draws `count`
 * exercises: one pick per region of `bodyParts`, or one pick without tags.
 * Every field but the duration and the body parts carries over.
 *
 * readDurationBlockAsPicks({ kind: "duration", skill: "MOB", duration: 280, bodyParts: { regions: ["upperBody", "core"] } }, 3)
 * → { kind: "picks", skill: "MOB", picks: [{ tags: ["REGION_UPPER_BODY"], count: 2 }, { tags: ["REGION_CORE"], count: 1 }] }
 */
export const readDurationBlockAsPicks = (
  { kind: _kind, duration: _duration, bodyParts, ...fields }: DurationBlock,
  count: number,
): PicksBlock => ({
  ...fields,
  kind: "picks",
  picks: splitCountOverRegions(bodyParts?.regions ?? [], count),
});

/**
 * Returns the exercise count, 1 to 50, of the block read as a picks block
 * whose estimate lies nearest to the duration of the block. A tie goes to the
 * smaller count; with countBy pairs the count is the number of pairs.
 *
 * countExercisesForDuration({ kind: "duration", skill: "MOB", duration: 280 }, context) → 4
 */
export const countExercisesForDuration = (
  block: DurationBlock,
  context: DurationContext,
): number => {
  const estimate = (count: number) =>
    estimateSizedBlockSeconds(block, count, context);
  const distance = (count: number) =>
    Math.abs(estimate(count) - block.duration);
  let best = 1;
  for (
    let count = 2;
    count <= MAX_EXERCISE_COUNT && estimate(count - 1) < block.duration;
    count += 1
  ) {
    if (distance(count) < distance(best)) best = count;
  }
  return best;
};
