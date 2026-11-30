import type { Block } from "@/schemas/aiwl.schema";
import {
  generateBranchesBlock,
  generatePicksBlock,
  generateShortTemplate,
} from "@test/factories/templateBlock";
import { catchThrownValue } from "@test/factories/thrownValue";
import {
  isCardioDurationBlock,
  requireSupportedTemplateBlocks,
} from "./templateBlockCheck";

describe("templateBlockCheck: requireSupportedTemplateBlocks", () => {
  it("accepts picks and branches blocks in any order", () => {
    const template = generateShortTemplate([
      generatePicksBlock("MOB"),
      generateBranchesBlock("GKS", ["510"]),
      generatePicksBlock("BAS"),
    ]);

    expect(() => requireSupportedTemplateBlocks(template)).not.toThrow();
  });

  it("accepts a duration block of a cardio zone", () => {
    const template = generateShortTemplate([
      generatePicksBlock("WU"),
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
    ]);

    expect(() => requireSupportedTemplateBlocks(template)).not.toThrow();
  });

  it.each<{ behaviour: string; block: Block }>([
    {
      behaviour: "a duration block of a skill other than a cardio zone",
      block: { kind: "duration", skill: "MOB", duration: 300 },
    },
    {
      behaviour: "body parts regions on a non cardio duration block",
      block: {
        kind: "duration",
        skill: "SWR1",
        duration: 1200,
        bodyParts: { regions: ["lowerBody"] },
      },
    },
  ])("accepts $behaviour", ({ block }) => {
    const template = generateShortTemplate([generatePicksBlock("BR"), block]);

    expect(() => requireSupportedTemplateBlocks(template)).not.toThrow();
  });

  it.each<{ behaviour: string; block: Block; what: string }>([
    {
      behaviour: "an exercises block",
      block: { kind: "exercises", skill: "TEST", exercises: ["25"] },
      what: "exercises",
    },
    {
      behaviour: "the field bodyParts on a picks block",
      block: generatePicksBlock("MOB", { bodyParts: { regions: ["core"] } }),
      what: "bodyParts",
    },
    {
      behaviour: "body parts muscles on a non cardio duration block",
      block: {
        kind: "duration",
        skill: "SWR1",
        duration: 1200,
        bodyParts: { regions: ["lowerBody"], muscles: ["MUSCLE_GLUTES"] },
      },
      what: "bodyParts",
    },
    {
      behaviour: "the field bodyParts on a cardio duration block",
      block: {
        kind: "duration",
        skill: "CARDIO_2",
        duration: 1200,
        bodyParts: { regions: ["core"] },
      },
      what: "bodyParts",
    },
  ])("throws BLOCK_KIND for $behaviour", ({ block, what }) => {
    const template = generateShortTemplate([generatePicksBlock("BR"), block]);

    expect(
      catchThrownValue(() => requireSupportedTemplateBlocks(template)),
    ).toStrictEqual({
      type: "OTHER",
      subtype: "BLOCK_KIND",
      params: ["short.blocks[1]", what],
    });
  });

  it.each<{ behaviour: string; block: Block }>([
    {
      behaviour: "a picks block",
      block: generatePicksBlock("MOB", { order: "asDrawn" }),
    },
    {
      behaviour: "a branches block",
      block: generateBranchesBlock("GKS", ["510"], { order: "muscleGroups" }),
    },
    {
      behaviour: "a cardio duration block",
      block: {
        kind: "duration",
        skill: "CARDIO_2",
        duration: 1200,
        order: "asDrawn",
      },
    },
  ])("accepts the field order on $behaviour", ({ block }) => {
    const template = generateShortTemplate([generatePicksBlock("BR"), block]);

    expect(() => requireSupportedTemplateBlocks(template)).not.toThrow();
  });

  it("throws for the first offending block in template order", () => {
    const template = generateShortTemplate([
      generatePicksBlock("MOB"),
      {
        kind: "duration",
        skill: "CARDIO_2",
        duration: 600,
        bodyParts: { regions: ["core"] },
      },
      { kind: "exercises", skill: "TEST", exercises: ["25"] },
    ]);

    expect(
      catchThrownValue(() => requireSupportedTemplateBlocks(template)),
    ).toStrictEqual({
      type: "OTHER",
      subtype: "BLOCK_KIND",
      params: ["short.blocks[1]", "bodyParts"],
    });
  });

  it("throws for an unsupported field after a valid branches block", () => {
    const template = generateShortTemplate([
      generateBranchesBlock("GKS", ["510"]),
      {
        kind: "duration",
        skill: "CARDIO_3",
        duration: 600,
        bodyParts: { regions: ["core"] },
      },
    ]);

    expect(
      catchThrownValue(() => requireSupportedTemplateBlocks(template)),
    ).toStrictEqual({
      type: "OTHER",
      subtype: "BLOCK_KIND",
      params: ["short.blocks[1]", "bodyParts"],
    });
  });

  it("names bodyParts on a cardio duration block that also sets order", () => {
    const template = generateShortTemplate([
      {
        kind: "duration",
        skill: "CARDIO_2",
        duration: 600,
        order: "asDrawn",
        bodyParts: { regions: ["core"] },
      },
    ]);

    expect(
      catchThrownValue(() => requireSupportedTemplateBlocks(template)),
    ).toStrictEqual({
      type: "OTHER",
      subtype: "BLOCK_KIND",
      params: ["short.blocks[0]", "bodyParts"],
    });
  });

  it("accepts a duration block of a non cardio skill that also sets order", () => {
    const template = generateShortTemplate([
      { kind: "duration", skill: "CD", duration: 300, order: "asDrawn" },
    ]);

    expect(() => requireSupportedTemplateBlocks(template)).not.toThrow();
  });
});

describe("templateBlockCheck: isCardioDurationBlock", () => {
  it.each<[string, Block, boolean]>([
    [
      "a duration block of a cardio zone",
      { kind: "duration", skill: "CARDIO_2", duration: 1200 },
      true,
    ],
    [
      "a duration block of a non cardio skill",
      { kind: "duration", skill: "MOB", duration: 600 },
      false,
    ],
    [
      "a branches block of a cardio zone",
      generateBranchesBlock("CARDIO_2", ["585"]),
      false,
    ],
    ["a picks block of a cardio zone", generatePicksBlock("CARDIO_2"), false],
  ])("reads %s", (_name, block, expected) => {
    expect(isCardioDurationBlock(block)).toBe(expected);
  });
});
