import type { Block } from "@/schemas/aiwl.schema";
import { generateGenerationInput } from "@test/factories/generationInput";
import {
  generateBranchesBlock,
  generateDurationBlock,
  generatePicksBlock,
  generateTemplate,
} from "@test/factories/templateBlock";
import { sizeDurationBlocks } from "./durationBlockSizing";

const WEIGHTS = ["DUMBBELL"];

describe("durationBlockSizing: sizeDurationBlocks conversion", () => {
  it.each([
    // SWR1: 8 reps x 5 s = 40 s per set, 2 sets, the athlete trains with weights.
    // Warm up set: single (3 x 40 s + 2 x 90 s + 60 s) x 1.1 = 396 s,
    // pair (3 x 110 s + 2 x 30 s + 60 s) x 1.1 = 495 s.
    // 4 exercises take 990 s, 5 take 1386 s: 1200 s lies nearer to 5.
    ["with weights", WEIGHTS, 5],
    // No warm up set: single 253 s, pair 341 s. 6 exercises take 1023 s,
    // 7 take 1276 s: 1200 s lies nearer to 7.
    ["without weights", [], 7],
  ])(
    "turns a hypertrophy duration block into a picks block %s",
    (_place, equipment, count) => {
      const workout = generateTemplate([generateDurationBlock("SWR1", 1200)]);

      const sized = sizeDurationBlocks(
        workout,
        generateGenerationInput({ equipment }),
      );

      expect(sized.blocks).toStrictEqual([
        { kind: "picks", skill: "SWR1", picks: [{ tags: [], count }] },
      ]);
    },
  );

  it("keeps the id of the workout", () => {
    const workout = generateTemplate([generateDurationBlock("SWR1", 1200)], {
      id: "GENERATED_7",
    });

    const sized = sizeDurationBlocks(workout, generateGenerationInput());

    expect(sized.id).toBe("GENERATED_7");
  });

  it("sizes a block of a professional athlete with the longer max strength rests", () => {
    // MAX_STRENGTH, 3036 s. PROFESSIONAL: 1 exercise 1518 s, 2 take 3036 s.
    // ADVANCED: 1 exercise 1034 s, 2 take 2068 s, 3 take 3102 s.
    const workout = generateTemplate([
      generateDurationBlock("MAX_STRENGTH", 3036),
    ]);

    const professional = sizeDurationBlocks(
      workout,
      generateGenerationInput({ level: "PROFESSIONAL" }),
    );
    const advanced = sizeDurationBlocks(
      workout,
      generateGenerationInput({ level: "ADVANCED" }),
    );

    expect([professional.blocks, advanced.blocks]).toStrictEqual([
      [
        {
          kind: "picks",
          skill: "MAX_STRENGTH",
          picks: [{ tags: [], count: 2 }],
        },
      ],
      [
        {
          kind: "picks",
          skill: "MAX_STRENGTH",
          picks: [{ tags: [], count: 3 }],
        },
      ],
    ]);
  });
});

describe("durationBlockSizing: sizeDurationBlocks block fields", () => {
  it("copies the fields of the duration block and turns its region into a pick", () => {
    // SWR1 with weights: setDuration 45 s, 3 sets plus the warm up set = 4 sets,
    // superset none, betweenSets 20 s, afterExercise 60 s (catalog).
    // One exercise: (4 x 45 s + 3 x 20 s + 60 s) x 1.1 = 330 s. 5 take 1650 s.
    const workout = generateTemplate([
      generateDurationBlock("SWR1", 1650, {
        bodyParts: { regions: ["upperBody"] },
        sets: 3,
        setDuration: 45,
        values: "skill",
        rest: { betweenSets: 20 },
        superset: "none",
        countBy: "entries",
        fallbackToWholeTree: true,
        order: "asDrawn",
      }),
    ]);

    const sized = sizeDurationBlocks(
      workout,
      generateGenerationInput({ equipment: WEIGHTS }),
    );

    expect(sized.blocks).toStrictEqual([
      {
        kind: "picks",
        skill: "SWR1",
        picks: [{ tags: ["REGION_UPPER_BODY"], count: 5 }],
        sets: 3,
        setDuration: 45,
        values: "skill",
        rest: { betweenSets: 20 },
        superset: "none",
        countBy: "entries",
        fallbackToWholeTree: true,
        order: "asDrawn",
      },
    ]);
  });
});

describe("durationBlockSizing: sizeDurationBlocks other blocks", () => {
  it("passes a cardio duration block on as the same object", () => {
    const cardio = generateDurationBlock("CARDIO_2", 1200);
    const workout = generateTemplate([cardio]);

    const sized = sizeDurationBlocks(workout, generateGenerationInput());

    expect(sized.blocks[0]).toBe(cardio);
  });

  it("passes picks, branches and exercises blocks on as the same objects", () => {
    const picks = generatePicksBlock("MOB");
    const branches = generateBranchesBlock("GKS", ["510"]);
    const exercises: Block = {
      kind: "exercises",
      skill: "TEST",
      exercises: ["25"],
    };
    const workout = generateTemplate([picks, branches, exercises]);

    const sized = sizeDurationBlocks(workout, generateGenerationInput());

    expect(sized.blocks).toHaveLength(3);
    expect(sized.blocks[0]).toBe(picks);
    expect(sized.blocks[1]).toBe(branches);
    expect(sized.blocks[2]).toBe(exercises);
  });

  it("converts only the non cardio duration blocks of a mixed workout, in order", () => {
    // MOB, 280 s: 3 exercises take 231 s, 4 take 308 s, so 4.
    const picks = generatePicksBlock("BAS");
    const cardio = generateDurationBlock("CARDIO_2", 600);
    const workout = generateTemplate([
      picks,
      generateDurationBlock("MOB", 280),
      cardio,
    ]);

    const sized = sizeDurationBlocks(
      workout,
      generateGenerationInput({ equipment: WEIGHTS }),
    );

    expect(sized.blocks).toStrictEqual([
      picks,
      { kind: "picks", skill: "MOB", picks: [{ tags: [], count: 4 }] },
      cardio,
    ]);
    expect(sized.blocks[0]).toBe(picks);
    expect(sized.blocks[2]).toBe(cardio);
  });

  it("leaves the given workout unchanged", () => {
    const block = generateDurationBlock("MOB", 280);
    const workout = generateTemplate([block]);

    sizeDurationBlocks(workout, generateGenerationInput());

    expect(workout.blocks).toStrictEqual([
      { kind: "duration", skill: "MOB", duration: 280 },
    ]);
  });
});
