import i18n from "@/i18n";
import { type Block, type Template } from "@/schemas/aiwl.schema";

export const TRAINING_TIMES = [15, 30, 45, 60] as const;
export type TrainingTime = (typeof TRAINING_TIMES)[number];

export const GENERATED_TRAINING_FOCUSES = [
  "hypertrophy",
  "explosive",
  "mobility",
  "cardio",
] as const;
export type GeneratedTrainingFocus =
  (typeof GENERATED_TRAINING_FOCUSES)[number];
export type GeneratedTrainingRegion =
  | "upperBody"
  | "lowerBody"
  | "core"
  | "fullBody";

export type GeneratedTrainingInput = {
  minutes: TrainingTime;
  focus: GeneratedTrainingFocus;
  /** Regions the focus offers; ignored for cardio. The full body stands alone. */
  regions: GeneratedTrainingRegion[];
};

const WARM_UP_SKILL = "WU";
const COOL_DOWN_SKILL = "CD";
const WARM_UP_SHARE = 0.15;
const COOL_DOWN_SHARE = 0.08;
const SECONDS_PER_MINUTE = 60;

// The explosive power skill tree has no core exercises.
const FOCUS_SKILLS: Record<
  GeneratedTrainingFocus,
  { skill: string; regions: GeneratedTrainingRegion[] }
> = {
  hypertrophy: {
    skill: "SWR1",
    regions: ["upperBody", "lowerBody", "core", "fullBody"],
  },
  explosive: { skill: "SK", regions: ["upperBody", "lowerBody", "fullBody"] },
  mobility: {
    skill: "MOB",
    regions: ["upperBody", "lowerBody", "core", "fullBody"],
  },
  cardio: { skill: "CARDIO_2", regions: [] },
};

/** Regions the form offers for a focus, in display order. */
export const listRegionsForFocus = (
  focus: GeneratedTrainingFocus,
): GeneratedTrainingRegion[] => FOCUS_SKILLS[focus].regions;

const buildName = ({
  focus,
  minutes,
}: GeneratedTrainingInput): Template["name"] => {
  const nameIn = (language: string) =>
    i18n.getFixedT(language)("screens.home.generateTraining.trainingName", {
      focus: i18n.getFixedT(language)(
        `screens.home.generateTraining.focuses.${focus}`,
      ),
      minutes,
    });
  return { en: nameIn("en"), de: nameIn("de") };
};

// The generator sizes each non-cardio duration block on its first draw, when the
// training place is known.
const buildMainBlock = (
  { focus, regions }: GeneratedTrainingInput,
  duration: number,
): Block => {
  const block: Block = {
    kind: "duration",
    skill: FOCUS_SKILLS[focus].skill,
    duration,
  };
  const bodyRegions = regions.filter((region) => region !== "fullBody");
  if (focus === "cardio" || bodyRegions.length === 0) return block;
  return { ...block, bodyParts: { regions: bodyRegions } };
};

/**
 * Builds the AIWL template of a generated training: duration blocks for a
 * warm-up, the main section of the focus and a cool-down that sum to the
 * training time. The main section trains the chosen regions; the full body
 * alone means no restriction.
 *
 * buildGeneratedTemplate({ minutes: 45, focus: "hypertrophy", regions: ["upperBody"] }, "GENERATED_1").blocks
 * → [{ kind: "duration", skill: "WU", duration: 405 },
 *    { kind: "duration", skill: "SWR1", duration: 2079, bodyParts: { regions: ["upperBody"] } },
 *    { kind: "duration", skill: "CD", duration: 216 }]
 */
export const buildGeneratedTemplate = (
  input: GeneratedTrainingInput,
  id: string,
): Template => {
  const totalSeconds = input.minutes * SECONDS_PER_MINUTE;
  const warmUp = Math.round(totalSeconds * WARM_UP_SHARE);
  const coolDown = Math.round(totalSeconds * COOL_DOWN_SHARE);
  return {
    aiwl: 1,
    id,
    name: buildName(input),
    blocks: [
      { kind: "duration", skill: WARM_UP_SKILL, duration: warmUp },
      buildMainBlock(input, totalSeconds - warmUp - coolDown),
      { kind: "duration", skill: COOL_DOWN_SKILL, duration: coolDown },
    ],
  };
};
