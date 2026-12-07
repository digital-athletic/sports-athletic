import { getAllSkillTrees } from "@/data/skillTreeRegistry";
import {
  buildGeneratedTemplate,
  GENERATED_TRAINING_FOCUSES,
  type GeneratedTrainingFocus,
  type GeneratedTrainingRegion,
  listRegionsForFocus,
  TRAINING_TIMES,
} from "./buildGeneratedTemplate";
import { validateCustomWorkoutValue } from "./validateCustomWorkout";

describe("buildGeneratedTemplate: structure", () => {
  it.each([
    ["hypertrophy", "SWR1"],
    ["explosive", "SK"],
    ["mobility", "MOB"],
    ["cardio", "CARDIO_2"],
  ] as const)("trains the focus %s with the skill %s", (focus, skill) => {
    const template = buildGeneratedTemplate(
      { minutes: 30, focus, regions: ["upperBody"] },
      "GENERATED_1",
    );

    expect(template.blocks[1].skill).toBe(skill);
  });

  it("uses the given id and the AIWL version 1", () => {
    const template = buildGeneratedTemplate(
      { minutes: 30, focus: "mobility", regions: ["core"] },
      "GENERATED_42",
    );

    expect(template).toMatchObject({ aiwl: 1, id: "GENERATED_42" });
  });

  it("names the training after its focus and time in English and German", () => {
    const template = buildGeneratedTemplate(
      { minutes: 45, focus: "hypertrophy", regions: ["upperBody"] },
      "GENERATED_1",
    );

    expect(template.name).toEqual({
      en: "Hypertrophy 45 min",
      de: "Muskelaufbau 45 Min.",
    });
  });
});

describe("buildGeneratedTemplate: block shapes", () => {
  it("writes duration blocks for the warm-up, the main section and the cool-down in this order", () => {
    // 45 min = 2700 s. Warm-up round(2700 x 0.15) = 405 s,
    // cool-down round(2700 x 0.08) = 216 s, main 2700 - 405 - 216 = 2079 s.
    const template = buildGeneratedTemplate(
      { minutes: 45, focus: "hypertrophy", regions: ["upperBody"] },
      "GENERATED_1",
    );

    expect(template.blocks).toStrictEqual([
      { kind: "duration", skill: "WU", duration: 405 },
      {
        kind: "duration",
        skill: "SWR1",
        duration: 2079,
        bodyParts: { regions: ["upperBody"] },
      },
      { kind: "duration", skill: "CD", duration: 216 },
    ]);
  });

  it.each([
    // 15 min = 900 s: 135 s + 72 s, main 693 s
    [15, 135, 693, 72],
    // 30 min = 1800 s: 270 s + 144 s, main 1386 s
    [30, 270, 1386, 144],
    // 60 min = 3600 s: 540 s + 288 s, main 2772 s
    [60, 540, 2772, 288],
  ] as const)(
    "splits %i minutes into %i, %i and %i seconds",
    (minutes, warmUp, main, coolDown) => {
      const template = buildGeneratedTemplate(
        { minutes, focus: "mobility", regions: ["fullBody"] },
        "GENERATED_1",
      );

      expect(
        template.blocks.map((block) =>
          block.kind === "duration" ? block.duration : 0,
        ),
      ).toEqual([warmUp, main, coolDown]);
    },
  );
});

describe("buildGeneratedTemplate: regions", () => {
  it("restricts the main section to the chosen region", () => {
    const template = buildGeneratedTemplate(
      { minutes: 30, focus: "hypertrophy", regions: ["lowerBody"] },
      "GENERATED_1",
    );

    expect(template.blocks[1]).toMatchObject({
      bodyParts: { regions: ["lowerBody"] },
    });
  });

  it("keeps all chosen regions in the order of the choice", () => {
    const template = buildGeneratedTemplate(
      { minutes: 60, focus: "hypertrophy", regions: ["upperBody", "core"] },
      "GENERATED_1",
    );

    expect(template.blocks[1]).toMatchObject({
      bodyParts: { regions: ["upperBody", "core"] },
    });
  });

  it("writes no body parts for the full body alone", () => {
    const template = buildGeneratedTemplate(
      { minutes: 30, focus: "hypertrophy", regions: ["fullBody"] },
      "GENERATED_1",
    );

    expect(template.blocks[1]).not.toHaveProperty("bodyParts");
  });

  it("writes a cardio main section without body parts and ignores the regions", () => {
    // 30 min = 1800 s. Warm-up 270 s, cool-down 144 s, main 1386 s.
    const template = buildGeneratedTemplate(
      { minutes: 30, focus: "cardio", regions: ["upperBody"] },
      "GENERATED_1",
    );

    expect(template.blocks[1]).toStrictEqual({
      kind: "duration",
      skill: "CARDIO_2",
      duration: 1386,
    });
  });
});

/** Every single region of a focus plus all its body regions together. */
const listRegionChoices = (
  focus: GeneratedTrainingFocus,
): GeneratedTrainingRegion[][] => {
  const regions = listRegionsForFocus(focus);
  if (regions.length === 0) return [[]];
  return [
    ...regions.map((region) => [region]),
    regions.filter((region) => region !== "fullBody"),
  ];
};

describe("buildGeneratedTemplate: every time, focus and region", () => {
  const cases = TRAINING_TIMES.flatMap((minutes) =>
    GENERATED_TRAINING_FOCUSES.flatMap((focus) =>
      listRegionChoices(focus).map(
        (regions) => [minutes, focus, regions] as const,
      ),
    ),
  );

  it.each(cases)(
    "plans %i minutes of %s for %j with integer durations above 0 that sum to the time",
    (minutes, focus, regions) => {
      const template = buildGeneratedTemplate(
        { minutes, focus, regions },
        "GENERATED_1",
      );
      const durations = template.blocks.map((block) =>
        block.kind === "duration" ? block.duration : 0,
      );

      expect(durations.every((seconds) => Number.isInteger(seconds))).toBe(
        true,
      );
      expect(durations.every((seconds) => seconds > 0)).toBe(true);
      expect(durations.reduce((sum, seconds) => sum + seconds, 0)).toBe(
        minutes * 60,
      );
    },
  );

  it.each(cases)(
    "passes the import validation for %i minutes of %s for %j",
    (minutes, focus, regions) => {
      const template = buildGeneratedTemplate(
        { minutes, focus, regions },
        "GENERATED_1",
      );

      expect(validateCustomWorkoutValue(template, getAllSkillTrees())).toEqual({
        success: true,
        template,
      });
    },
  );
});
