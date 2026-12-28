import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { MirrorConfig } from "./exercises.ts";
import type { ManifestEntry, ManifestFile } from "./manifest.ts";
import {
  buildTutorialMetadata,
  checkTutorialRecords,
  linkToExercise,
  parseTutorials,
  type Tutorial,
} from "./tutorials.ts";

// Two representative tutorials: Kniebeuge from the tutorial list (its
// files match exercises 25, 30 and 1022) and ErklaerungMaxKraft from a
// section page (its picture is the same file as exercise 30's).
const tutorialsJson = [
  {
    ordering: 6,
    title: { default: "Kniebeuge", en: "Squat" },
    picture: "tutorialPictures/Kniebeuge.jpg",
    video: "tutorialVideos/Kniebeuge.mp4",
  },
  {
    ordering: 0,
    title: { default: "Liegestütz", en: "Push Up" },
    picture: "tutorialPictures/Liegestuetz.jpg",
    video: "tutorialVideos/Liegestuetz.mp4",
  },
];
const sectionsJson = {
  SECTIONS: [],
  SECTIONS_VIDEOS: {
    MAX: {
      picture: "tutorialPictures/ErklaerungMaxKraft.jpg",
      video: "tutorialVideos/ErklaerungMaxKraft.mp4",
      title: "INFO_FOR_MAX_FORCE",
    },
  },
};

const file = (bucket: string, name: string, md5: string): ManifestFile => ({
  bucket,
  name,
  size: 1,
  md5,
  sha256: `sha-${md5}`,
});

const exercise30: ManifestEntry = {
  depositionId: 25223598,
  state: "published",
  conceptRecId: "25223597",
  doi: "10.5281/zenodo.25223598",
  conceptDoi: "10.5281/zenodo.25223597",
  recordUrl: "https://zenodo.org/record/25223598",
  publishedAt: "2026-12-15T10:00:00.000Z",
  files: [
    file("exercise_videos", "30-video.mp4", "squat-video"),
    file("exercise_pictures", "30-picture.jpg", "squat-picture"),
  ],
};

const kniebeuge = [
  file("tutorial_videos", "Kniebeuge.mp4", "squat-video"),
  file("tutorial_pictures", "Kniebeuge.jpg", "squat-picture"),
];

describe("parseTutorials", () => {
  it("reads the tutorial list and the section videos, sorted by stem", () => {
    assert.deepEqual(parseTutorials(tutorialsJson, sectionsJson), [
      {
        stem: "ErklaerungMaxKraft",
        title: null,
        video: "ErklaerungMaxKraft.mp4",
        picture: "ErklaerungMaxKraft.jpg",
      },
      {
        stem: "Kniebeuge",
        title: "Kniebeuge",
        video: "Kniebeuge.mp4",
        picture: "Kniebeuge.jpg",
      },
      {
        stem: "Liegestuetz",
        title: "Liegestütz",
        video: "Liegestuetz.mp4",
        picture: "Liegestuetz.jpg",
      },
    ]);
  });

  it("rejects a tutorial without a video", () => {
    assert.throws(
      () => parseTutorials([{ title: { default: "x" } }], sectionsJson),
      /Invalid tutorial entry/,
    );
  });
});

describe("checkTutorialRecords", () => {
  const tutorials = parseTutorials(tutorialsJson, sectionsJson);
  const records = {
    Kniebeuge: "30",
    ErklaerungMaxKraft: "613",
    Liegestuetz: null,
  };

  it("accepts a table that names exactly the app's tutorials", () => {
    checkTutorialRecords(tutorials, records);
  });

  it("names the tutorials missing on either side", () => {
    const { Liegestuetz: _own, ...withoutLiegestuetz } = records;
    assert.throws(
      () =>
        checkTutorialRecords(tutorials, {
          ...withoutLiegestuetz,
          Beinachse: null,
        }),
      /Not in the table: Liegestuetz\. Not in the app: Beinachse\./,
    );
  });

  it("matches the real app data", () => {
    const read = (name: string): unknown =>
      JSON.parse(
        readFileSync(
          new URL(
            `../../../athlete-mobile/assets/data/${name}`,
            import.meta.url,
          ),
          "utf8",
        ),
      );
    const all = parseTutorials(read("tutorials.json"), read("sections.json"));
    assert.equal(all.length, 14);
    checkTutorialRecords(all);
  });
});

describe("linkToExercise", () => {
  it("returns the exercise's Zenodo record with the tutorial's files", () => {
    const { files: _files, ...record } = exercise30;
    assert.deepEqual(linkToExercise("Kniebeuge", "30", exercise30, kniebeuge), {
      ...record,
      files: kniebeuge,
    });
  });

  it("compares by kind, so a picture shared across kinds does not match a video", () => {
    const maxKraft = [
      file("tutorial_videos", "ErklaerungMaxKraft.mp4", "squat-picture"),
    ];
    assert.throws(
      () => linkToExercise("ErklaerungMaxKraft", "30", exercise30, maxKraft),
      /ErklaerungMaxKraft.mp4 differs from the video of exercise 30/,
    );
  });

  it("stops when the picture differs", () => {
    const files = [
      kniebeuge[0],
      file("tutorial_pictures", "Kniebeuge.jpg", "other"),
    ];
    assert.throws(
      () => linkToExercise("Kniebeuge", "30", exercise30, files),
      /Kniebeuge.jpg differs from the picture of exercise 30/,
    );
  });

  it("stops when the exercise is not published on Zenodo", () => {
    assert.throws(
      () =>
        linkToExercise(
          "Kniebeuge",
          "30",
          { ...exercise30, state: "draft" },
          kniebeuge,
        ),
      /exercise 30 is not published/,
    );
    assert.throws(
      () => linkToExercise("ErklaerungMaxKraft", "613", undefined, kniebeuge),
      /exercise 613 is not published/,
    );
  });
});

describe("buildTutorialMetadata", () => {
  const config: MirrorConfig = {
    creators: [{ name: "Doe, Jane" }],
    license: "cc-by-sa-4.0",
    language: "deu",
    descriptionFooter: "<p>footer</p>",
  };
  const liegestuetz: Tutorial = {
    stem: "Liegestuetz",
    title: "Liegestütz",
    video: "Liegestuetz.mp4",
    picture: "Liegestuetz.jpg",
  };

  it("uses the German title and the tutorial keyword", () => {
    const metadata = buildTutorialMetadata(liegestuetz, config);
    assert.equal(metadata.title, "Liegestütz (Sports Athletic tutorial)");
    assert.deepEqual(metadata.keywords, ["Sports Athletic", "tutorial video"]);
    assert.match(
      metadata.description,
      /Tutorial video and picture "Liegestütz"/,
    );
    assert.match(metadata.description, /<p>footer<\/p>$/);
  });
});
