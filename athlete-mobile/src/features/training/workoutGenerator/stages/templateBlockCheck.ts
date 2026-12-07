import type { GeneratorError } from "@/features/training/models/GeneratorError";
import { type Block, readSkillSetListKind } from "@/schemas/aiwl.schema";
import type { InterpretedWorkout } from "./blockWalk";

/**
 * Tells whether a block is a duration block of a cardio zone, which runs one
 * branch instead of a pool sized by the time estimate.
 *
 * isCardioDurationBlock({ kind: "duration", skill: "CARDIO_2", duration: 600 }) → true
 */
export const isCardioDurationBlock = (block: Block): boolean =>
  block.kind === "duration" && readSkillSetListKind(block.skill) === "cardio";

/**
 * Names the kind or field of a block the generator cannot run, or undefined.
 * An exercises block runs only as the lifts of a strength test. Of `bodyParts`
 * only the regions of a non-cardio duration block run, as region picks.
 *
 * findUnsupportedBlockPart({ kind: "duration", skill: "CARDIO_2", duration: 600, bodyParts: { regions: ["core"] } })
 * → "bodyParts"
 */
export const findUnsupportedBlockPart = (block: Block): string | undefined => {
  if (block.kind === "exercises") {
    return block.testSets === undefined ? block.kind : undefined;
  }
  if (block.kind === "branches" || block.bodyParts === undefined) {
    return undefined;
  }
  const runsRegions =
    block.kind === "duration" &&
    !isCardioDurationBlock(block) &&
    block.bodyParts.muscles === undefined;
  return runsRegions ? undefined : "bodyParts";
};

/**
 * Rejects a workout block the generator cannot run: an exercises block without
 * test sets, `bodyParts` on a picks or cardio duration block, or
 * `bodyParts.muscles`. The first offending block in workout order throws
 * OTHER/BLOCK_KIND. An `order` field passes; set list building ignores it.
 *
 * requireSupportedTemplateBlocks(exercisesTemplate)
 * → throws { type: "OTHER", subtype: "BLOCK_KIND", params: ["short.blocks[1]", "exercises"] }
 */
export const requireSupportedTemplateBlocks = (
  workout: InterpretedWorkout,
): void => {
  workout.blocks.forEach((block, index) => {
    const unsupported = findUnsupportedBlockPart(block);
    if (unsupported !== undefined) {
      throw {
        type: "OTHER",
        subtype: "BLOCK_KIND",
        params: [`${workout.id}.blocks[${index}]`, unsupported],
      } satisfies GeneratorError;
    }
  });
};
