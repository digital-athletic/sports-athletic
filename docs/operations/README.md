# Operator Handbook

For people who run Sports Athletic in production. Developers who want a local setup start with the [root README](../../README.md).

## What you operate

| Part | What runs | Where |
| --- | --- | --- |
| Backend | Supabase: Postgres 17, Auth, Storage, REST API | Hosted Supabase project or a self-hosted Supabase stack |
| Trainer web | Static single-page app | Any static host or Node host |
| Athlete app | iOS and Android app | App stores, built and updated through Expo Application Services (EAS) |

Both apps talk to Supabase directly with the public anon key. There is no application server in between. Access control is enforced in the database through row level security and `SECURITY DEFINER` functions, so the database is the only place that holds business logic on the server side.

The athlete app generates plans and workouts on the device. The backend stores synced results, teams and profiles, and serves the exercise media. An outage of the backend blocks sign-in, the trainer dashboard and media loading. Signed-in athletes can keep training, and their results sync once the backend is back.

## Contents

- [Deployment](deployment.md): setting up the backend, the trainer web app and the athlete app, in the cloud or self-hosted
- [Configuration](configuration.md): environment variables and where to set them
- [Administration](administration.md): admins and trainers, backup, monitoring, scaling, maintenance
- [Troubleshooting](troubleshooting.md)
