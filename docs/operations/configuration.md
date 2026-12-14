# Configuration

Both apps are configured through environment variables that are read **at build time** and inlined into the shipped bundle. Two consequences:

- Changing a value needs a new build of the trainer web app, or a new build or OTA update of the athlete app.
- Every value is readable by users. Never put a secret there. The Supabase anon key is public by design. The Supabase service role key and the database password belong to neither app.

## Trainer web

Set these in the environment that runs `pnpm build`.

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Yes | Public URL of the Supabase API |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase anon key |
| `VITE_LINK_A11Y_STATEMENT` | No | URL of the accessibility statement, shown in the footer |
| `VITE_LINK_A11Y_FEEDBACK` | No | URL for accessibility feedback, shown in the footer |
| `VITE_FEATURE_FLAG_DEBUG_SETTINGS_TAB_ENABLED` | No | Leave unset in production. `true` shows debug tooling that generates example data. |

## Athlete app

Set these as environment variables of the EAS environment (`preview`, `production`) that the build profile in [`eas.json`](../../athlete-mobile/eas.json) names.

[`athlete-mobile/.env.example`](../../athlete-mobile/.env.example) describes the required variables, the sync and consent switches, the legal links and the profile menu links. Read it first. It is the reference for those.

The following variables exist in the code but are missing from that file:

| Variable | Default | Purpose |
| --- | --- | --- |
| `EXPO_PUBLIC_SUPPORT_EMAIL` | empty | Support address. The contact entry shows only when this is set **and** `EXPO_PUBLIC_CONTACT_ENABLED` is `true`. |
| `EXPO_PUBLIC_LINK_A11Y_STATEMENT` | empty | URL of the accessibility statement. Empty hides the entry. |
| `EXPO_PUBLIC_LINK_A11Y_FEEDBACK` | empty | URL for accessibility feedback. Empty hides the entry. |
| `EXPO_PUBLIC_TRAINING_LIST_VIEW_ENABLED` | on | `false` removes the checklist view of a training session. |
| `EXPO_PUBLIC_PERFORMANCE_TESTS_ENABLED` | on | `false` hides the performance tests. |
| `EXPO_PUBLIC_PLAN_GENERATOR_ENABLED` | off | `true` switches plan creation to the new plan generator. |

### Decisions to take before going live

- **What leaves the device.** `EXPO_PUBLIC_SERVER_SYNC_ENABLED` and `EXPO_PUBLIC_SERVER_SYNC_ACTIVITY_ONLY_ENABLED` decide whether training data is synced and whether trainers see weights and repetitions or activity counts only. Align this with your privacy policy.
- **Consent.** An empty `EXPO_PUBLIC_LINK_PRIVACY` switches off the privacy consent step. Set it in production.
- **Store review login.** `EXPO_PUBLIC_REVIEW_EMAIL` and `EXPO_PUBLIC_REVIEW_OTP` let app store reviewers enter the app without receiving an email. The login never reaches the backend and sees no real data, but the code is readable in the bundle. Use an address you control and remove both values when no review is pending.

## Backend

Supabase has no project-specific environment variables. Its settings are described in [Deployment](deployment.md#1-backend). Keep the service role key, the JWT secret and the database password out of the repository and out of both apps.
