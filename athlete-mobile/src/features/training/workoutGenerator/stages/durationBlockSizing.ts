import { hasWeights } from "@/features/training/utils/equipmentUtils";
import type { Block } from "@/schemas/aiwl.schema";
import {
  countExercisesForDuration,
  type DurationContext,
  readDurationAthlete,
  readDurationBlockAsPicks,
} from "../durationEstimate";
import type { GenerationInput } from "../generationInput/generationInput";
import type { InterpretedWorkout } from "./blockWalk";
import { isCardioDurationBlock } from "./templateBlockCheck";

const sizeDurationBlock = (block: Block, context: DurationContext): Block => {
  if (block.kind !== "duration") return block;
  if (isCardioDurationBlock(block)) return block;
  return readDurationBlockAsPicks(
    block,
    countExercisesForDuration(block, context),
  );
};

/**
 * Turns each duration block of a skill other than a cardio zone into a picks
 * block of the same skill, sized by the time estimate for the athlete and
 * the place of the input. Every other block stays the same object.
 *
 * sizeDurationBlocks({ id: "t", blocks: [{ kind: "duration", skill: "MOB", duration: 280 }] }, input)
 * → { id: "t", blocks: [{ kind: "picks", skill: "MOB", picks: [{ tags: [], count: 4 }] }] }
 */
export const sizeDurationBlocks = (
  workout: InterpretedWorkout,
  input: GenerationInput,
): InterpretedWorkout => {
  const context: DurationContext = {
    athlete: readDurationAthlete(input.athlete),
    hasWeights: hasWeights(input.equipment),
  };
  return {
    ...workout,
    blocks: workout.blocks.map((block) => sizeDurationBlock(block, context)),
  };
};
