# Deployment

Set up the parts in this order: backend, trainer web, athlete app. Both apps need the backend URL and anon key at build time.

## 1. Backend

### Choose a scenario

| Scenario | Fits when | You maintain |
| --- | --- | --- |
| Hosted Supabase | You want the least operational work | Configuration only |
| Self-hosted Supabase | Data must stay on your own infrastructure | The full Supabase stack, backups, TLS, upgrades |

The steps below are the same for both unless noted.

### Create the instance

- **Hosted:** create a project at [supabase.com](https://supabase.com/dashboard). Pick Postgres 17 and a region that meets your data protection requirements.
- **Self-hosted:** follow the official [Supabase Docker Compose guide](https://supabase.com/docs/guides/self-hosting/docker). This repository ships no own compose file for production. The `docker-compose.yml` in the repository root is a development environment and must not be used for production.

### Apply the database schema

The schema lives in [`supabase/migrations`](../../supabase/migrations). Apply it with the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
# Hosted
supabase link --project-ref <project-ref>
supabase db push
```

```bash
# Self-hosted, or any Postgres reachable by URL. DB_URL is the connection string of the instance.
supabase db push --db-url "$DB_URL"
```

Run the same command after every release that adds migrations. It applies only the ones that are still missing.

To verify the access rules on a fresh instance, run the database tests against it. They roll back and leave no data behind. See the [database tests README](../../supabase/tests/README.md).

### Configure sign-in

Sign-in uses a six-digit code sent by email. There are no passwords. [`supabase/config.toml`](../../supabase/config.toml) holds the values used locally. Carry these over to production (hosted: dashboard under Authentication, self-hosted: the `.env` of the Supabase stack):

| Setting | Value |
| --- | --- |
| Email sign-up | Enabled, with email confirmation |
| OTP length | 6 |
| OTP expiry | 3600 seconds |
| Site URL | URL of the trainer web app |
| Additional redirect URL | `digitalathletic://auth/callback` |
| Email templates | [`confirmation.html`](../../supabase/templates/confirmation.html) for "Confirm signup", [`magic_link.html`](../../supabase/templates/magic_link.html) for "Magic Link" |

The templates must print `{{ .Token }}`. The default Supabase templates send a link instead of a code, and the apps cannot use a link.

### Configure email delivery

Set up your own SMTP server. On hosted Supabase the built-in mail service is limited to a few mails per hour and is meant for testing only. A self-hosted stack sends no mail at all without SMTP.

After that, raise the rate limit for sent emails. `config.toml` sets it to 2 per hour, which is a local value. Every sign-in sends one mail, so size the limit for your peak, for example the evening a whole club registers.

### Create the storage buckets

Migrations create the read policies but not the buckets themselves. Create them once:

| Bucket | Content | Used by |
| --- | --- | --- |
| `exercise_videos` | MP4 | Athlete app |
| `exercise_pictures` | PNG, JPEG | Athlete app |
| `tutorial_videos` | MP4 | Athlete app |
| `tutorial_pictures`, `images`, `videos` | | Not read by the current apps |

The athlete app loads media through public object URLs, so the three buckets it uses must be marked **public**. `config.toml` declares them as private, which applies to the local stack only.

The media files are not part of this repository. Upload them through the Supabase dashboard or the Storage API. The app looks up files by file name at the bucket root.

## 2. Trainer web

The trainer web app is a static build. Set the variables from [Configuration](configuration.md#trainer-web) in the build environment, then:

```bash
cd trainer-web
pnpm install --frozen-lockfile
pnpm build
```

Serve the resulting `dist/` folder in one of two ways:

- **Static host or reverse proxy:** route every unknown path to `index.html`, because the app uses client-side routing.
- **Node host:** run `pnpm start`. [`server.js`](../../trainer-web/server.js) serves `dist/` with that fallback and listens on `PORT` (default 3000). This fits platforms that build and run a Node app, such as Scalingo or Heroku.

Serve the app over HTTPS, and add its URL as Site URL in the backend (see above).

## 3. Athlete app

The app is built and distributed with EAS. You need an Expo account, an Apple Developer account and a Google Play Console account.

If you operate your own instance, change these before the first build, since they point to the original publisher's accounts:

- [`app.config.ts`](../../athlete-mobile/app.config.ts): app name, bundle identifier, Android package, EAS project ID and update URL
- [`eas.json`](../../athlete-mobile/eas.json): `ascAppId` and `appleTeamId`

Set the variables from [Configuration](configuration.md#athlete-app) in the EAS environment `production`. Then follow the existing guides:

- [Creating a release build with EAS](../../athlete-mobile/docs/creating-release-build-eas.md)
- [Publishing OTA updates with EAS](../../athlete-mobile/docs/publishing-ota-updates-eas.md)

## Releasing a new version

1. Apply new migrations with `supabase db push`.
2. Deploy the trainer web app.
3. Publish the athlete app, as an OTA update or as a new store build.

Backend first, because the apps expect the new schema. Athletes update their app at different times, so old app versions keep talking to the new schema for weeks. Migrations must therefore stay compatible with app versions still in use.

There are no down migrations. To undo a schema change, write a new migration that reverts it, or restore a backup (see [Administration](administration.md#backup-and-restore)).
