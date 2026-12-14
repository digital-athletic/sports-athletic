# Administration

## Admins and trainers

Roles and what they allow are specified in [Trainer access and admin](../../trainer-web/docs/specs/access/trainer-access-and-admin.md). For operators, two things matter.

**The first admin is assigned in the Supabase dashboard.** The apps offer no way to do it. The person signs in once so that the account exists. Then:

1. Under Authentication, find the user by email and copy the user ID.
2. In the Table Editor, open `user_profiles` and find the row with that `user_id`. When the account has no row yet, insert one with that `user_id`.
3. Set `admin_granted_at` to the current time and save.

The same works as one SQL statement, in the SQL editor or with `psql`:

```sql
INSERT INTO public.user_profiles (user_id, admin_granted_at)
SELECT id, now() FROM auth.users WHERE email = '<email>'
ON CONFLICT (user_id) DO UPDATE SET admin_granted_at = now();
```

To revoke, set `admin_granted_at` to `NULL`. Keep the number of admins small. An admin can grant trainer access to any account, and trainers read training data of their athletes.

**Everything else happens in the trainer web app.** Admins grant and revoke trainer access on the admin page.

## Personal data requests

- **Deletion:** users delete their own account in the athlete app. The deletion is immediate and removes the account with all its data. To delete on behalf of a user, delete the user in the Supabase dashboard under Authentication. All tables cascade from there.
- **Access:** there is no export function. Answer access requests with a database query over the tables that reference the user's ID.

Data deleted this way still exists in older backups until they expire. Cover that in your privacy policy.

## Backup and restore

This repository contains no backup tooling. Two things need a backup:

| What | Contains | How |
| --- | --- | --- |
| Database | Accounts, profiles, teams, synced training data | Hosted: automatic daily backups, point-in-time recovery as an add-on, see [Supabase backups](https://supabase.com/docs/guides/platform/backups). Self-hosted: your own `pg_dump` schedule or a physical backup tool. |
| Storage buckets | Exercise and tutorial media | Not covered by database backups. Keep the original files, so that you can upload them again. |

The schema itself is reproducible from the migrations. Training plans and unsynced sessions live on the athletes' devices and are not part of any server backup.

Test a restore into a separate instance before you rely on the backups, and decide on a retention period that matches your privacy policy.

## Monitoring

The project ships no monitoring or error tracking. As a minimum, watch:

- **Availability** of the Supabase API and the trainer web URL with an external uptime check.
- **Mail delivery** at your SMTP provider. Bounces and rate limits there are the most common reason why users cannot sign in.
- **Auth and API logs** in Supabase (hosted: dashboard under Logs, self-hosted: container logs).
- **Database size and connections**, see Scaling.

## Scaling

The apps hold no server-side state outside Supabase, so scaling means scaling Supabase.

- **Database:** load is light. The athlete app computes on the device and syncs results. On hosted Supabase, raise the compute size when CPU or connection limits are reached.
- **Storage and bandwidth:** videos dominate. Traffic grows with the number of athletes who stream exercise videos, so check the bandwidth quota of your plan or host first.
- **Email:** the sign-in rate limit and the quota of your SMTP provider cap how many users can sign in per hour.
- **Trainer web:** static files, no scaling concern.

## Maintenance

- **Dependency updates:** Dependabot opens weekly pull requests per app. Security findings follow the rules in [AGENTS.md](../../AGENTS.md#dependency-security-pnpm-audit).
- **Shipping fixes:** see [Releasing a new version](deployment.md#releasing-a-new-version). Fixes in JavaScript reach athletes as an OTA update without store review.
- **Supabase upgrades:** hosted projects are upgraded from the dashboard. Self-hosted stacks follow the [Supabase self-hosting guide](https://supabase.com/docs/guides/self-hosting/docker). Take a backup first.
- **Expiring credentials:** the Apple distribution certificate is valid for one year and is renewed through EAS. Also note the expiry of SMTP credentials and store API keys.
- **Key rotation:** rotating the Supabase anon key or JWT secret invalidates every installed app until it is rebuilt with the new key. Plan it together with an app release.
