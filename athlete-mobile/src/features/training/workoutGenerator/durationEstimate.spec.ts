import {
  countExercisesForDuration,
  readDurationAthlete,
  readDurationBlockAsPicks,
} from "./durationEstimate";
import { generateAthlete } from "@test/factories/athlete";
import { generateDurationContext } from "@test/factories/durationContext";
import { generateDurationBlock } from "@test/factories/templateBlock";

describe("durationEstimate: countExercisesForDuration", () => {
  it("picks the count whose estimate lies nearest to the duration", () => {
    // MOB: 3 exercises take 231 s, 4 exercises 308 s. 280 s lies nearer to 308 s.
    expect(
      countExercisesForDuration(
        generateDurationBlock("MOB", 280),
        generateDurationContext(),
      ),
    ).toBe(4);
  });

  it("searches past a count that adds little time", () => {
    // SK with weights: 1 to 4 exercises take 528 s, 528 s, 1056 s and 1056 s.
    // 1050 s lies 6 s from 3 exercises and 522 s from 2.
    expect(
      countExercisesForDuration(
        generateDurationBlock("SK", 1050),
        generateDurationContext(),
      ),
    ).toBe(3);
  });

  it("gives a tie to the smaller count", () => {
    // SK with weights: 3 and 4 exercises both take 1056 s.
    expect(
      countExercisesForDuration(
        generateDurationBlock("SK", 1056),
        generateDurationContext(),
      ),
    ).toBe(3);
  });

  it("returns at least one exercise", () => {
    expect(
      countExercisesForDuration(
        generateDurationBlock("SK", 10),
        generateDurationContext(),
      ),
    ).toBe(1);
  });

  it("returns at most 50 exercises", () => {
    // MOB: 50 exercises take 25 pairs x 154 s = 3850 s, far below 100000 s.
    expect(
      countExercisesForDuration(
        generateDurationBlock("MOB", 100000),
        generateDurationContext(),
      ),
    ).toBe(50);
  });
});

describe("durationEstimate: countExercisesForDuration by place", () => {
  it("counts 6 exercises of explosive power at a place without weights", () => {
    // Without the warm up set: single 280 s, pair 320 s, x 1.1.
    // 1 to 7 exercises: 308, 352, 660, 704, 1012, 1056, 1364 s. 1050 s: 6.
    // With weights 1050 s gives 3, see "searches past a count that adds little time".
    expect(
      countExercisesForDuration(
        generateDurationBlock("SK", 1050),
        generateDurationContext({ hasWeights: false }),
      ),
    ).toBe(6);
  });

  it.each([
    // SWR1 with the warm up set: single 360 s, pair 450 s, x 1.1.
    // 4 and 5 exercises: 990 s and 1386 s. 1200 s lies 210 s and 186 s away.
    [true, 5],
    // Without it: single 230 s, pair 310 s, x 1.1.
    // 6 and 7 exercises: 1023 s and 1276 s. 1200 s lies 177 s and 76 s away.
    [false, 7],
  ])(
    "counts exercises of hypertrophy with hasWeights %s to %i",
    (hasWeights, count) => {
      expect(
        countExercisesForDuration(
          generateDurationBlock("SWR1", 1200),
          generateDurationContext({ hasWeights }),
        ),
      ).toBe(count);
    },
  );
});

describe("durationEstimate: countExercisesForDuration block timing", () => {
  it("takes the set duration of the block over the intensity start", () => {
    // MOB with setDuration 30: single 44 s, pair 88 s. 5 exercises take 220 s.
    // Without it 220 s lies nearest to 3 exercises (231 s).
    expect(
      countExercisesForDuration(
        generateDurationBlock("MOB", 220, { setDuration: 30 }),
        generateDurationContext(),
      ),
    ).toBe(5);
  });

  it("takes the sets of the block over the catalog", () => {
    // MOB with sets 2: pair = (2 x 130 s + 10 s + 10 s) x 1.1 = 308 s, so 2 exercises.
    // Without it 308 s takes 4 exercises (2 pairs of 154 s).
    expect(
      countExercisesForDuration(
        generateDurationBlock("MOB", 308, { sets: 2 }),
        generateDurationContext(),
      ),
    ).toBe(2);
  });

  it("takes the superset of the block over the catalog", () => {
    // SWR1KG, no warm up set. superset none: single 230 s x 1.1 = 253 s, so 2 take 506 s.
    // The catalog superset muscles: 2 take 341 s, 3 take 594 s. 506 s lies nearer to 3.
    expect(
      countExercisesForDuration(
        generateDurationBlock("SWR1KG", 506, { superset: "none" }),
        generateDurationContext(),
      ),
    ).toBe(2);
  });

  it("counts the pairs of a block with countBy pairs", () => {
    // PREV, setDuration 30: 1 pair takes 297 s. 2 pairs take 594 s.
    expect(
      countExercisesForDuration(
        generateDurationBlock("PREV", 594, {
          countBy: "pairs",
          setDuration: 30,
        }),
        generateDurationContext(),
      ),
    ).toBe(2);
  });

  it("counts every exercise of a block with countBy exercises over a catalog with pairs", () => {
    // PREV, setDuration 30: 4 exercises are 2 pairs of 297 s = 594 s.
    expect(
      countExercisesForDuration(
        generateDurationBlock("PREV", 594, {
          countBy: "exercises",
          setDuration: 30,
        }),
        generateDurationContext(),
      ),
    ).toBe(4);
  });

  it("reads countBy pairs from the catalog when the block sets none", () => {
    // PREV has countBy pairs: 3 pairs take 3 x 297 s = 891 s. Counted by exercises it would be 6.
    expect(
      countExercisesForDuration(
        generateDurationBlock("PREV", 891, { setDuration: 30 }),
        generateDurationContext(),
      ),
    ).toBe(3);
  });
});

describe("durationEstimate: countExercisesForDuration by athlete", () => {
  it.each([
    // 1 exercise 1034 s, 2 take 2068 s, 3 take 3102 s. 3036 s lies 66 s from 3.
    ["BEGINNER", 3],
    ["ADVANCED", 3],
    // 4 working sets and the longer rest: 1 exercise 1518 s, 2 take 3036 s.
    ["PROFESSIONAL", 2],
  ] as const)(
    "counts max strength exercises of a %s athlete to %i",
    (level, count) => {
      expect(
        countExercisesForDuration(
          generateDurationBlock("MAX_STRENGTH", 3036),
          generateDurationContext({ level }),
        ),
      ).toBe(count);
    },
  );
});

describe("durationEstimate: readDurationBlockAsPicks", () => {
  it("draws the count without tags when the block names no region", () => {
    expect(
      readDurationBlockAsPicks(generateDurationBlock("MOB", 280), 4),
    ).toStrictEqual({
      kind: "picks",
      skill: "MOB",
      picks: [{ tags: [], count: 4 }],
    });
  });

  it.each([
    ["upperBody", "REGION_UPPER_BODY"],
    ["lowerBody", "REGION_LOWER_BODY"],
    ["core", "REGION_CORE"],
    ["fullBody", "REGION_FULL_BODY"],
  ] as const)("reads the region %s as the tag %s", (region, tag) => {
    expect(
      readDurationBlockAsPicks(
        generateDurationBlock("MOB", 280, { bodyParts: { regions: [region] } }),
        4,
      ).picks,
    ).toStrictEqual([{ tags: [tag], count: 4 }]);
  });

  it("splits the count evenly over the regions and gives the leftover to the first", () => {
    expect(
      readDurationBlockAsPicks(
        generateDurationBlock("MOB", 280, {
          bodyParts: { regions: ["upperBody", "lowerBody", "core"] },
        }),
        5,
      ).picks,
    ).toStrictEqual([
      { tags: ["REGION_UPPER_BODY"], count: 2 },
      { tags: ["REGION_LOWER_BODY"], count: 2 },
      { tags: ["REGION_CORE"], count: 1 },
    ]);
  });

  it("drops the regions beyond the count", () => {
    expect(
      readDurationBlockAsPicks(
        generateDurationBlock("MOB", 280, {
          bodyParts: { regions: ["upperBody", "lowerBody", "core"] },
        }),
        2,
      ).picks,
    ).toStrictEqual([
      { tags: ["REGION_UPPER_BODY"], count: 1 },
      { tags: ["REGION_LOWER_BODY"], count: 1 },
    ]);
  });
});

describe("durationEstimate: readDurationAthlete", () => {
  it.each([
    ["BEGINNER", "BEGINNER"],
    ["ADVANCED", "ADVANCED"],
    ["PROFESSIONAL", "PROFESSIONAL"],
  ] as const)("maps the level tag %s to the level %s", (tag, level) => {
    expect(readDurationAthlete(generateAthlete({ level: tag })).level).toBe(
      level,
    );
  });

  it("falls back to the level BEGINNER without workout data", () => {
    expect(
      readDurationAthlete(generateAthlete({ withoutWorkoutData: true })).level,
    ).toBe("BEGINNER");
  });

  it("falls back to the level BEGINNER for an unknown stored level tag", () => {
    const athlete = generateAthlete({ level: "ADVANCED" });
    const workoutData = {
      ...athlete.workoutData,
      tags: { LEVEL: ["EXPERT"], PAIN: [] },
    };
    expect(readDurationAthlete({ ...athlete, workoutData }).level).toBe(
      "BEGINNER",
    );
  });

  it("maps an adult man to the gender m", () => {
    expect(
      readDurationAthlete(
        generateAthlete({ gender: "MALE", birthday: "1990-06-15" }),
      ).gender,
    ).toBe("m");
  });

  it("maps an adult woman to the gender w", () => {
    expect(
      readDurationAthlete(
        generateAthlete({ gender: "FEMALE", birthday: "1990-06-15" }),
      ).gender,
    ).toBe("w");
  });

  it("maps a child to the gender k", () => {
    // Born 2020 = 6 years old on 2026-11-30
    expect(
      readDurationAthlete(
        generateAthlete({ gender: "FEMALE", birthday: "2020-01-01" }),
      ).gender,
    ).toBe("k");
  });
});
