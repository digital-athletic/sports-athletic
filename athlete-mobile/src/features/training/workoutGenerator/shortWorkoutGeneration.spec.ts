import { loadExercises } from "@/data/loadExercises";
import { loadTemplates } from "@/data/loadTemplates";
import { getAllSkillTrees } from "@/data/skillTreeRegistry";
import { isPauseExercise } from "@/features/training/models/IdTypes";
import type { Block } from "@/schemas/aiwl.schema";
import { generateGenerationInput } from "@test/factories/generationInput";
import { generateRuleFamilyInput } from "@test/factories/ruleFamilyInput";
import { generateSeededRandom } from "@test/factories/seededRandom";
import {
  describeSetListEntries,
  listTrainedExercises,
  listTrainedSkills,
} from "@test/factories/setListDescription";
import {
  generateBreathingTrees,
  generateMixedSkillTrees,
  generateTreeBranch,
} from "@test/factories/skillTree";
import {
  generatePicksBlock,
  generateShortTemplate,
  generateShortTemplateWithBreathing,
  generateTemplate,
  generateUntimedBranchesBlock,
} from "@test/factories/templateBlock";
import { catchThrownValue } from "@test/factories/thrownValue";
import { generateMixedExerciseCatalog } from "@test/factories/valueExercise";
import { lookUpStoredBranchInCatalog } from "./blockHandlers/branches/storedBranchLookup";
import * as picksHandler from "./blockHandlers/picks/picksHandler";
import { generateSetListFromWorkout } from "./workoutGeneration";

describe("shortWorkoutGeneration: generateSetListFromWorkout of a short workout template", () => {
  afterEach(jest.restoreAllMocks);

  it("draws the blocks in template order from the given skill trees and drops the last pause", () => {
    const handlePicksBlock = jest.spyOn(picksHandler, "handlePicksBlock");
    const template = generateShortTemplateWithBreathing([
      generatePicksBlock("BR"),
    ]);

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({ exerciseCatalog: loadExercises() }),
      { skillTrees: generateBreathingTrees([]) },
    ).setList;

    expect(handlePicksBlock).toHaveBeenCalledTimes(2);
    expect([...new Set(setList.map((entry) => entry.branchId))]).toEqual(
      expect.arrayContaining(["990001", "990002"]),
    );
    expect(isPauseExercise(setList[setList.length - 1].exerciseId)).toBe(false);
  });

  // Pins the bundled templates, exercises and skill trees: a data change
  // fails these cases without a logic regression.
  it.each<[string, string[]]>([
    [
      "WU",
      [
        "407 1/1",
        "pause 10",
        "135 1/1",
        "pause 10",
        "401 1/1",
        "pause 10",
        "1112 1/1",
        "pause 10",
        "399 1/1",
        "pause 10",
        "402 1/1",
        "pause 10",
        "387 1/1",
        "pause 10",
        "432 1/1",
        "pause 10",
        "392 1/1",
        "pause 10",
        "421 1/1",
      ],
    ],
    [
      "BAS",
      [
        "1082 1/2",
        "pause 30",
        "1083 1/2",
        "pause 30",
        "1082 2/2",
        "pause 30",
        "1083 2/2",
        "pause 30",
        "530 1/2",
        "pause 30",
        "533 1/2",
        "pause 30",
        "530 2/2",
        "pause 30",
        "533 2/2",
      ],
    ],
    [
      "GKS",
      [
        "242 1/2",
        "pause 45",
        "862 1/2",
        "pause 45",
        "242 2/2",
        "pause 45",
        "862 2/2",
        "pause 45",
        "357 1/2",
        "pause 45",
        "357 2/2",
      ],
    ],
    [
      "PREVKNEE",
      [
        "1131 1/1",
        "pause 10",
        "1132 1/1",
        "pause 10",
        "389 1/1",
        "pause 10",
        "425 1/1",
        "pause 30",
        "1001 1/2",
        "pause 30",
        "1192 1/2",
        "pause 30",
        "1001 2/2",
        "pause 30",
        "1192 2/2",
        "pause 60",
        "1149 1/2",
        "pause 30",
        "1150 1/2",
        "pause 30",
        "1149 2/2",
        "pause 30",
        "1150 2/2",
        "pause 60",
        "514 1/2",
        "pause 30",
        "1107 1/2",
        "pause 30",
        "514 2/2",
        "pause 30",
        "1107 2/2",
      ],
    ],
  ])(
    "keeps the exercises, sets and rests of the %s template",
    (templateId, expected) => {
      const setList = generateSetListFromWorkout(
        loadTemplates()[templateId],
        lookUpStoredBranchInCatalog,
        generateGenerationInput({
          exerciseCatalog: loadExercises(),
          random: generateSeededRandom(7),
        }),
        { skillTrees: getAllSkillTrees() },
      ).setList;

      expect(describeSetListEntries(setList)).toEqual(expected);
    },
  );

  it.each(["ATHLETIK_WARMUP_10_15", "ATHLETIK_WARMUP_20_25"])(
    "trains every block skill of the %s template in template order",
    (templateId) => {
      const setList = generateSetListFromWorkout(
        loadTemplates()[templateId],
        lookUpStoredBranchInCatalog,
        generateGenerationInput({
          exerciseCatalog: loadExercises(),
          random: generateSeededRandom(7),
        }),
        { skillTrees: getAllSkillTrees() },
      ).setList;

      expect([...new Set(listTrainedSkills(setList))]).toEqual([
        "MOB",
        "WU",
        "BAS",
        "WUSKSA",
        "PLYO_MEDIUM",
        "CARDIO_1_SHORT",
      ]);
    },
  );

  it("runs picks, branches and picks blocks and lists their skills in template order", () => {
    const template = generateShortTemplate([
      generatePicksBlock("MOB"),
      generateUntimedBranchesBlock("BR", { branches: ["3"] }),
      generatePicksBlock("CD"),
    ]);
    const skillTrees = generateMixedSkillTrees();

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: generateMixedExerciseCatalog(),
        skillTrees,
        random: () => 0,
      }),
      { skillTrees },
    ).setList;

    expect(listTrainedSkills(setList)).toEqual(["MOB", "BR", "CD"]);
  });

  it("throws the error of the first empty block when no block draws an exercise", () => {
    jest
      .spyOn(picksHandler, "handlePicksBlock")
      .mockImplementation((block) => ({
        status: "empty",
        block,
        reason: {
          type: "NO_EXERCISES",
          subtype: "SKILL_TREE",
          params: [block.skill],
        },
        usedBranchIds: [],
      }));
    const skillTrees = generateMixedSkillTrees();

    expect(
      catchThrownValue(
        () =>
          generateSetListFromWorkout(
            generateShortTemplate([
              generatePicksBlock("MOB"),
              generatePicksBlock("CD"),
            ]),
            lookUpStoredBranchInCatalog,
            generateRuleFamilyInput({
              exerciseCatalog: generateMixedExerciseCatalog(),
              skillTrees,
            }),
            { skillTrees },
          ).setList,
      ),
    ).toStrictEqual({
      type: "NO_EXERCISES",
      subtype: "SKILL_TREE",
      params: ["MOB"],
    });
  });

  it("skips the branch a branches block trained when a later picks block draws", () => {
    const template = generateShortTemplate([
      generateUntimedBranchesBlock("MOB", { branches: ["1"] }),
      generatePicksBlock("MOB"),
    ]);
    const skillTrees = generateMixedSkillTrees();

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: generateMixedExerciseCatalog(),
        skillTrees,
        random: () => 0,
      }),
      { skillTrees },
    ).setList;

    expect(listTrainedExercises(setList)).toEqual(["e1", "e2"]);
  });

  it("skips the exercise a branches block of another skill trained when a later picks block draws", () => {
    const template = generateShortTemplate([
      generateUntimedBranchesBlock("BR", { branches: ["3"] }),
      generatePicksBlock("MOB"),
    ]);
    const skillTrees = {
      MOB: {
        "1": generateTreeBranch(["e1"]),
        "2": generateTreeBranch(["e2"]),
      },
      BR: { "3": generateTreeBranch(["e1"]) },
    };

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: generateMixedExerciseCatalog(),
        skillTrees,
        random: () => 0,
      }),
      { skillTrees },
    ).setList;

    expect(listTrainedExercises(setList)).toEqual(["e1", "e2"]);
  });

  it("drops a listed branch of a branches block that the athlete's pain blocks", () => {
    const template = generateShortTemplate([
      generateUntimedBranchesBlock("MOB", { branches: ["1", "2"] }),
    ]);
    const skillTrees = {
      MOB: {
        "1": generateTreeBranch(["e1"], ["BLOCK_KNEE"]),
        "2": generateTreeBranch(["e2"]),
      },
    };

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: generateMixedExerciseCatalog(),
        skillTrees,
        pains: ["KNEE_LEFT"],
        random: () => 0,
      }),
      { skillTrees },
    ).setList;

    expect(listTrainedExercises(setList)).toEqual(["e2"]);
  });

  it("runs a cardio branches block that sets only its duration", () => {
    const template = generateShortTemplate([
      {
        kind: "branches",
        skill: "CARDIO_5",
        branches: ["576"],
        duration: 1200,
      },
    ]);

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({ exerciseCatalog: loadExercises() }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    expect([...new Set(listTrainedSkills(setList))]).toEqual(["CARDIO_5"]);
  });

  it("runs a cardio duration block on the one branch the place's equipment allows", () => {
    // Without equipment, only treadmill branch 582 stays: the treadmill counts as available everywhere
    const template = generateShortTemplate([
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
    ]);

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: loadExercises(),
        random: () => 0.99,
      }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    expect([...new Set(listTrainedSkills(setList))]).toEqual(["CARDIO_2"]);
    expect(listTrainedExercises(setList)).toContain("42");
  });

  it("never draws a cardio branch the athlete's pain blocks", () => {
    const template = generateShortTemplate([
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
    ]);

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: loadExercises(),
        equipment: ["AREA_5", "AREA_10", "AREA_20", "MARKERS", "TRACK_20"],
        pains: ["KNEE_LEFT"],
        random: () => 0.99,
      }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    expect(listTrainedExercises(setList)).toContain("763");
    expect(listTrainedExercises(setList)).not.toContain("764");
  });

  it("swaps a cardio duration block for the CARDIO_5 run with lower body soreness", () => {
    const template = generateShortTemplate([
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
    ]);

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: loadExercises(),
        soreMuscles: ["QUADRICEPS_LEFT"],
      }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    expect([...new Set(listTrainedSkills(setList))]).toEqual(["CARDIO_5"]);
  });

  it("fills the length of a cardio duration block", () => {
    const shortTemplate = generateShortTemplate([
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
    ]);
    const longTemplate = generateShortTemplate([
      { kind: "duration", skill: "CARDIO_2", duration: 2400 },
    ]);
    const generateInput = () =>
      generateRuleFamilyInput({
        exerciseCatalog: loadExercises(),
        equipment: ["TREADMILL"],
      });

    const shortSetList = generateSetListFromWorkout(
      shortTemplate,
      lookUpStoredBranchInCatalog,
      generateInput(),
      { skillTrees: getAllSkillTrees() },
    ).setList;
    const longSetList = generateSetListFromWorkout(
      longTemplate,
      lookUpStoredBranchInCatalog,
      generateInput(),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    const sumSeconds = (setList: typeof shortSetList): number =>
      setList.reduce((seconds, entry) => seconds + (entry.duration ?? 0), 0);
    expect(sumSeconds(longSetList)).toBeGreaterThan(sumSeconds(shortSetList));
  });

  it.each([
    "CARDIO_1_SHORT",
    "CARDIO_1_LAKTAT",
    "CARDIO_2",
    "CARDIO_3",
    "CARDIO_4",
    "CARDIO_5",
  ])("runs a %s duration block", (skill) => {
    const setList = generateSetListFromWorkout(
      generateShortTemplate([{ kind: "duration", skill, duration: 1200 }]),
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({ exerciseCatalog: loadExercises() }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    expect([...new Set(listTrainedSkills(setList))]).toEqual([skill]);
  });

  it("builds a max strength picks block with the max strength ladder", () => {
    const setList = generateSetListFromWorkout(
      generateShortTemplate([
        generatePicksBlock("MAX", { picks: [{ tags: [], count: 1 }] }),
      ]),
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: loadExercises(),
        equipment: ["BARBELL", "DUMBBELL", "RACK", "BENCH"],
        random: () => 0,
      }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    expect(setList.some((entry) => entry.repetitionMAX !== undefined)).toBe(
      true,
    );
  });

  // Pins the whole set list of a cardio duration block against the bundled
  // exercises and skill trees: a data change fails it without a logic regression.
  it("generates a 20 minute zone 2 interval workout from a cardio duration block", () => {
    const template = generateShortTemplate([
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
    ]);

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: loadExercises(),
        random: () => 0,
      }),
      { skillTrees: getAllSkillTrees() },
    ).setList;

    // Treadmill: 38 runs zone 4, 42 runs zone 2 fast, 39 runs zone 5 to recover
    expect(
      setList.map(
        ({ skill, exerciseId, duration }) =>
          `${skill} ${exerciseId} ${duration}`,
      ),
    ).toEqual([
      "CARDIO_2 38 300",
      "CARDIO_2 42 60",
      "CARDIO_2 39 60",
      "CARDIO_2 42 60",
      "CARDIO_2 39 60",
      "CARDIO_2 42 60",
      "CARDIO_2 39 60",
      "CARDIO_2 42 60",
      "CARDIO_2 39 60",
      "CARDIO_2 38 420",
    ]);
  });

  it("runs a template of branches blocks only in template order", () => {
    const template = generateShortTemplate([
      generateUntimedBranchesBlock("CD", { branches: ["4"] }),
      generateUntimedBranchesBlock("BR", { branches: ["3"] }),
    ]);
    const skillTrees = generateMixedSkillTrees();

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: generateMixedExerciseCatalog(),
        skillTrees,
        random: () => 0,
      }),
      { skillTrees },
    ).setList;

    expect(listTrainedExercises(setList)).toEqual(["e4", "e3"]);
  });

  it("keeps the listed branch of a branches block that an earlier picks block drew", () => {
    const template = generateShortTemplate([
      generatePicksBlock("MOB"),
      generateUntimedBranchesBlock("MOB", { branches: ["1"] }),
    ]);
    const skillTrees = { MOB: { "1": generateTreeBranch(["e1"]) } };

    const setList = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateRuleFamilyInput({
        exerciseCatalog: generateMixedExerciseCatalog(),
        skillTrees,
        random: () => 0,
      }),
      { skillTrees },
    ).setList;

    expect(listTrainedExercises(setList)).toEqual(["e1", "e1"]);
  });

  it.each<[string, string, Block]>([
    [
      "an exercises block without test sets",
      "exercises",
      { kind: "exercises", skill: "TEST", exercises: ["25"] },
    ],
    [
      "bodyParts on a cardio duration block",
      "bodyParts",
      {
        kind: "duration",
        skill: "CARDIO_2",
        duration: 600,
        bodyParts: { regions: ["core"] },
      },
    ],
  ])(
    "rejects %s before the picks workout rules run",
    (_label, unsupported, block) => {
      const template = generateShortTemplateWithBreathing([block]);

      expect(
        catchThrownValue(
          () =>
            generateSetListFromWorkout(
              template,
              lookUpStoredBranchInCatalog,
              generateRuleFamilyInput({ pains: ["KNEE_LEFT"] }),
              { skillTrees: generateBreathingTrees(["BLOCK_KNEE"]) },
            ).setList,
        ),
      ).toStrictEqual({
        type: "OTHER",
        subtype: "BLOCK_KIND",
        params: ["short.blocks[1]", unsupported],
      });
    },
  );

  it.each(["asDrawn", "muscleGroups"] as const)(
    "generates the same workout with order %s on a picks block as without it for the same seed",
    (order) => {
      const generate = (block: Block) =>
        generateSetListFromWorkout(
          generateShortTemplate([generatePicksBlock("BR"), block]),
          lookUpStoredBranchInCatalog,
          generateRuleFamilyInput({
            exerciseCatalog: loadExercises(),
            random: generateSeededRandom(7),
          }),
          { skillTrees: getAllSkillTrees() },
        ).setList;

      expect(generate(generatePicksBlock("BAS", { order }))).toEqual(
        generate(generatePicksBlock("BAS")),
      );
    },
  );

  it("generates the same workout with order on a branches block as without it for the same seed", () => {
    const skillTrees = generateMixedSkillTrees();
    const generate = (order?: "muscleGroups") =>
      generateSetListFromWorkout(
        generateShortTemplate([
          generateUntimedBranchesBlock("CD", { branches: ["4"], order }),
          generateUntimedBranchesBlock("BR", { branches: ["3"] }),
        ]),
        lookUpStoredBranchInCatalog,
        generateRuleFamilyInput({
          exerciseCatalog: generateMixedExerciseCatalog(),
          skillTrees,
          random: generateSeededRandom(7),
        }),
        { skillTrees },
      ).setList;

    expect(listTrainedExercises(generate("muscleGroups"))).toEqual([
      "e4",
      "e3",
    ]);
    expect(generate("muscleGroups")).toEqual(generate());
  });

  it("names the template id in the path of a rejected block", () => {
    const template = generateTemplate(
      [{ kind: "exercises", skill: "TEST", exercises: ["25"] }],
      { id: "own", name: { en: "Own" } },
    );

    expect(
      catchThrownValue(
        () =>
          generateSetListFromWorkout(
            template,
            lookUpStoredBranchInCatalog,
            generateRuleFamilyInput(),
            { skillTrees: getAllSkillTrees() },
          ).setList,
      ),
    ).toStrictEqual({
      type: "OTHER",
      subtype: "BLOCK_KIND",
      params: ["own.blocks[0]", "exercises"],
    });
  });

  it("throws the pain rule error with one region per blocked branch of the given skill trees", () => {
    expect(
      catchThrownValue(
        () =>
          generateSetListFromWorkout(
            generateShortTemplateWithBreathing([]),
            lookUpStoredBranchInCatalog,
            generateRuleFamilyInput({ pains: ["KNEE_LEFT"] }),
            { skillTrees: generateBreathingTrees(["BLOCK_KNEE"]) },
          ).setList,
      ),
    ).toStrictEqual({
      type: "NO_EXERCISES",
      subtype: "PAIN",
      params: ["KNEE", "KNEE"],
    });
  });
});
