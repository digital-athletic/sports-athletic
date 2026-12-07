import { loadExercises } from "@/data/loadExercises";
import { getAllSkillTrees } from "@/data/skillTreeRegistry";
import { isPauseExercise } from "@/features/training/models/IdTypes";
import { lookUpStoredBranchInCatalog } from "@/features/training/workoutGenerator/blockHandlers/branches/storedBranchLookup";
import { generateSetListFromWorkout } from "@/features/training/workoutGenerator/workoutGeneration";
import { generateGenerationInput } from "@test/factories/generationInput";
import { generateSeededRandom } from "@test/factories/seededRandom";
import { buildGeneratedTemplate } from "./buildGeneratedTemplate";

const WEIGHTS = ["DUMBBELL"];

describe("generatedTrainingGeneration: a generated hypertrophy training of 45 minutes", () => {
  // 45 min = 2700 s: warm-up 405 s, cool-down 216 s, main 2079 s of SWR1.
  // SWR1 ADVANCED man: 8 reps x 5 s = 40 s per set, 2 sets, rests 30, 90, 60 s.
  // With weights, with the warm up set: single 396 s, pair 495 s.
  //   7 exercises 1881 s, 8 exercises 1980 s, 9 exercises 2376 s: 8 lies nearest to 2079 s.
  // Without weights: single 253 s, pair 341 s.
  //   11 exercises 1958 s, 12 exercises 2046 s, 13 exercises 2299 s: 12 lies nearest.
  it.each([
    ["with weights", WEIGHTS, 8],
    ["without weights", [], 12],
  ])(
    "draws the branch count of the main block that the time estimate gives %s",
    (_place, equipment, count) => {
      const template = buildGeneratedTemplate(
        { minutes: 45, focus: "hypertrophy", regions: ["fullBody"] },
        "GENERATED_1",
      );

      const { setList } = generateSetListFromWorkout(
        template,
        lookUpStoredBranchInCatalog,
        generateGenerationInput({
          equipment,
          exerciseCatalog: loadExercises(),
          random: generateSeededRandom(7),
        }),
        { skillTrees: getAllSkillTrees() },
      );

      // One drawn branch is one counted exercise; a branch can train a pair.
      const mainBranches = new Set(
        setList
          .filter(
            (entry) =>
              entry.skill === "SWR1" && !isPauseExercise(entry.exerciseId),
          )
          .map((entry) => entry.branchId),
      );
      expect(mainBranches.size).toBe(count);
    },
  );

  it("trains the warm-up, the main skill and the cool-down in template order", () => {
    const template = buildGeneratedTemplate(
      { minutes: 45, focus: "hypertrophy", regions: ["fullBody"] },
      "GENERATED_1",
    );

    const { setList } = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateGenerationInput({
        equipment: WEIGHTS,
        exerciseCatalog: loadExercises(),
        random: generateSeededRandom(7),
      }),
      { skillTrees: getAllSkillTrees() },
    );

    expect([
      ...new Set(
        setList
          .filter((entry) => !isPauseExercise(entry.exerciseId))
          .map((entry) => entry.skill),
      ),
    ]).toEqual(["WU", "SWR1", "CD"]);
  });

  it("draws only lower body branches and branches without a region from a lower body training", () => {
    const template = buildGeneratedTemplate(
      { minutes: 45, focus: "hypertrophy", regions: ["lowerBody"] },
      "GENERATED_1",
    );

    const { setList } = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateGenerationInput({
        equipment: WEIGHTS,
        exerciseCatalog: loadExercises(),
        random: generateSeededRandom(7),
      }),
      { skillTrees: getAllSkillTrees() },
    );

    const hypertrophyTree = getAllSkillTrees().SWR1;
    const regionTags = setList
      .filter(
        (entry) => entry.skill === "SWR1" && !isPauseExercise(entry.exerciseId),
      )
      .flatMap((entry) =>
        hypertrophyTree[entry.branchId].tags.filter((tag) =>
          tag.startsWith("REGION_"),
        ),
      );
    expect(regionTags.length).toBeGreaterThan(0);
    expect(regionTags).not.toContain("REGION_UPPER_BODY");
    expect(regionTags).not.toContain("REGION_CORE");
    expect(regionTags).not.toContain("REGION_FULL_BODY");
  });

  it("splits the 8 main exercises of an upper and lower body training evenly over both regions", () => {
    const template = buildGeneratedTemplate(
      {
        minutes: 45,
        focus: "hypertrophy",
        regions: ["upperBody", "lowerBody"],
      },
      "GENERATED_1",
    );

    const { setList } = generateSetListFromWorkout(
      template,
      lookUpStoredBranchInCatalog,
      generateGenerationInput({
        equipment: WEIGHTS,
        exerciseCatalog: loadExercises(),
        random: generateSeededRandom(7),
      }),
      { skillTrees: getAllSkillTrees() },
    );

    const hypertrophyTree = getAllSkillTrees().SWR1;
    const mainBranches = [
      ...new Set(
        setList
          .filter(
            (entry) =>
              entry.skill === "SWR1" && !isPauseExercise(entry.exerciseId),
          )
          .map((entry) => entry.branchId),
      ),
    ];
    const countTagged = (tag: string) =>
      mainBranches.filter((id) => hypertrophyTree[id].tags.includes(tag))
        .length;
    expect([
      countTagged("REGION_UPPER_BODY"),
      countTagged("REGION_LOWER_BODY"),
    ]).toEqual([4, 4]);
  });
});
