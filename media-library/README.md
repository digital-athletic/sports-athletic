# Sports Athletic media library

The media library is the collection of exercise and tutorial videos and
pictures of Sports Athletic, published as open media assets under CC BY-SA 4.0.

This folder is the `media-library` pnpm package. It contains no app code
and no code library: it holds the scripts that publish the media files
and the manifest that tracks where each file is published.

| File                               | Purpose                                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/`                             | The mirror from Supabase Storage to Zenodo (`pnpm mirror:supabase-to-zenodo`).                                                                                            |
| `manifest.zenodo.org.json`         | Which Zenodo record on zenodo.org holds which exercise's and tutorial's files, with DOI, MD5 and SHA-256. Created by the first run against zenodo.org.                   |
| `manifest.sandbox.zenodo.org.json` | The same for the Zenodo sandbox (sandbox.zenodo.org). Git-ignored.                                                                                                        |
| `zenodo.config.json`               | Creators, license, language and the description footer for every Zenodo record.                                                                                           |
| `.env.default`                     | Template for one env file per Zenodo instance (`.env.sandbox.zenodo.org`, `.env.zenodo.org`, both git-ignored).                                                           |
| `Dockerfile`                       | Runtime for the script (`node:24`, the latest Node 24 release).                                                                                                           |

## Where the files live: transition from Supabase to Zenodo

The media files are published on [Zenodo](https://zenodo.org), one Zenodo
record per exercise, as a public, citable archive.

Today all exercise videos and pictures live in Supabase Storage, and the
app loads them from there. The move to Zenodo happens in two phases:

1. **Now: Supabase is the source of truth, Zenodo gets a copy.** The mirror
   in this folder _duplicates_ the files from Supabase Storage to Zenodo. It
   only reads from Supabase and never moves, changes or deletes anything
   there. The app keeps loading everything from Supabase.
2. **Later (not built yet): Zenodo becomes the source of truth.** New or
   changed videos are added to Zenodo first. A second mirror in the other
   direction then checks Zenodo for new Zenodo records and copies those
   files into Supabase Storage, from where the app keeps loading them.

Everything below describes phase 1.

## How the mirror works

`pnpm mirror:supabase-to-zenodo` reads the exercises with a video from
`athlete-mobile/assets/data/generator/Exercises.json` and copies each one
that the manifest does not list as published on Zenodo yet. It is a
one-time copy: exercises already published on Zenodo are skipped, even if
their files in Supabase change later.

| Situation                                | Action                                                                                                                                                         |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Exercise not in the manifest             | Download video and picture from the Supabase buckets, create a Zenodo draft record (unpublished, visible only to its owner), upload them, publish it on Zenodo |
| Manifest points to a Zenodo draft record | Upload the files still missing in that Zenodo draft record and publish it on Zenodo                                                                            |
| Zenodo record published                  | Nothing                                                                                                                                                        |

The script saves the manifest right after creating a Zenodo draft record
and after publishing it, so you can stop it (Ctrl+C) or let it fail and
simply run it again. Only a stop in the moment between creating a Zenodo
draft record and saving the manifest leaves an empty Zenodo draft record
behind; delete it on the Zenodo website (it is not public). The same holds
when Zenodo answers the create request with a server error: the script
does not retry it, because Zenodo may have created the draft anyway, and
it tells you to check. Files in the Supabase buckets that no exercise
references are not copied. A Supabase file only counts as missing when
Supabase answers 400 or 404; any other error, such as a rate limit, stops
the run.

An exercise whose video is missing in Supabase is skipped and stays
unpublished, so every run checks it again. It does not count toward
`--limit`, which counts only the exercises published on Zenodo. Each run
ends with a summary, e.g. `published 10, skipped 2 (video missing in
Supabase): 412, 987`. Once every exercise with a video is published, that
list is what is left: upload the video to Supabase or remove it from
`Exercises.json`, and the next run publishes the exercise.

### Zenodo community

A Zenodo community is a collection page on Zenodo that groups Zenodo
records, here `sports-athletic`: https://zenodo.org/communities/sports-athletic
(in the Zenodo sandbox:
https://sandbox.zenodo.org/communities/sports-athletic). It has nothing to do with the open source community around
this repo.

If the env file sets `ZENODO_COMMUNITY`, publishing gives the Zenodo
draft record a request to join that Zenodo community, submits the request and accepts it, which publishes the Zenodo
record into the Zenodo community. So the Zenodo token must belong to an
owner or curator of the Zenodo community.

## Running it

The script runs in the `media-library` container
(`media-library/Dockerfile`), which uses the latest Node 24 release
(`node:24`). Node type stripping runs the TypeScript directly. The
service has the `tools` profile, so `docker compose up` does not start it:

```bash
docker compose build media-library
docker compose run --rm media-library pnpm install --frozen-lockfile  # once
docker compose run --rm media-library pnpm test
docker compose run --rm media-library pnpm type-check
docker compose run --rm media-library pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --dry-run
```

The repo is mounted at `/workspace` and the container starts in
`/workspace/media-library`, so the env files and the manifest are read and
written in your working copy. The commands below are shown without the
`docker compose run --rm media-library` prefix. A full run takes 2–3
hours; start it in `tmux` or `screen`, or simply run it again after an
interruption.

### Env files

The script needs no Supabase key: it downloads the files through the
public Supabase bucket URLs, like the app. A dry run only checks with HEAD
requests that the files exist. Everything else comes from an env file in this folder
(`--env`, default `.env`); variables already set in the shell win:

| Variable           | Meaning                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `SUPABASE_URL`     | Supabase project whose buckets are copied. Not secret.                                     |
| `ZENODO_URL`       | Zenodo instance to write to: `https://sandbox.zenodo.org` or `https://zenodo.org`.         |
| `ZENODO_TOKEN`     | Personal access token of that Zenodo instance (scopes `deposit:write`, `deposit:actions`). |
| `ZENODO_COMMUNITY` | Optional slug of the Zenodo community, e.g. `sports-athletic`.                             |

Keep one env file per Zenodo instance, named after its host. The Zenodo
URL and its token then always come together, and the manifest is picked
by the same host (`manifest.<host>.json`). Copy the template and fill it
in:

```bash
cp .env.default .env.sandbox.zenodo.org   # Zenodo sandbox
cp .env.default .env.zenodo.org           # Zenodo production
```

Writing to a Zenodo instance that is not a sandbox needs `--yes`.

The container runs as the `node` user, so the files must be readable for
it (`chmod 640` is enough when your user shares its group).

### 1. Zenodo sandbox (sandbox.zenodo.org)

Create an account and a Zenodo token on https://sandbox.zenodo.org
(separate from zenodo.org). Sandbox DOIs are not real and the data is
wiped from time to time.

```bash
pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --dry-run    # plan only
pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --only 1     # one Zenodo record, check it on the website
pnpm mirror:supabase-to-zenodo --env .env.sandbox.zenodo.org --limit 10   # a few more
```

### 2. Zenodo production (zenodo.org)

Published Zenodo records cannot be deleted, only withdrawn with a public
tombstone page. Start small and check the Zenodo records before running
everything.

```bash
pnpm mirror:supabase-to-zenodo --env .env.zenodo.org --dry-run
pnpm mirror:supabase-to-zenodo --env .env.zenodo.org --yes --limit 1
pnpm mirror:supabase-to-zenodo --env .env.zenodo.org --yes --limit 5
pnpm mirror:supabase-to-zenodo --env .env.zenodo.org --yes            # the rest, 2–3 hours
```

Commit `manifest.zenodo.org.json` after each run.

## Tutorials

The app shows 14 tutorial videos with a picture each, from the
`tutorial_videos` and `tutorial_pictures` buckets: 10 in the tutorial list
(`athlete-mobile/assets/data/tutorials.json`) and 4 on the section pages
(`SECTIONS_VIDEOS` in `athlete-mobile/assets/data/sections.json`). The
manifest lists them in its `tutorials` section, keyed by the file name
without extension (e.g. `Kniebeuge`), with the same entry shape as an
exercise.

Most tutorials have the same video and picture as an exercise already on
Zenodo, under another file name. `TUTORIAL_RECORDS` in
`src/lib/tutorials.ts` names that exercise for each tutorial, or `null`
for a tutorial that gets its own Zenodo record. Several exercises can have
the same files (Kniebeuge also matches exercises 25 and 1022), so the
table names the technique or info exercise.

| Tutorial                               | Action                                                                                                                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Linked to an exercise                  | Download video and picture, compare their MD5 with the exercise's files, record the exercise's Zenodo record (id, DOI, link) with the tutorial's files |
| Own Zenodo record (`null` in the table) | Published like an exercise, with the German title and the keyword `tutorial video`                                                                     |
| Already in the manifest                | Nothing                                                                                                                                                  |

A linked tutorial's exercise record also gets the keyword `tutorial video`
next to `exercise video`, so the keyword lists all tutorials in the Zenodo
community. This edits the metadata only: Zenodo keeps the version, the DOI
and the files. Every run checks the keyword on all linked tutorials and
adds it where it is missing.

The run handles tutorials after the exercises. It checks every linked
tutorial before it records any of them: if one file differs from the
exercise's, or the exercise is not published on Zenodo, the run stops
without changing the `tutorials` section. The script also stops when the
app's tutorials and `TUTORIAL_RECORDS` do not name the same tutorials.
`--only` takes tutorial names as well as exercise ids, e.g.
`--only 30,Kniebeuge`.

## Limits

- Zenodo allows 100 requests per minute and 5,000 per hour; the script
  keeps to about 80 per minute.
- Changes after publishing on Zenodo (new files in Supabase, new exercise
  text) are not copied. Phase 2 handles changes the other way round,
  from Zenodo to Supabase.
