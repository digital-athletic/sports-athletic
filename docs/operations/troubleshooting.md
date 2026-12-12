# Troubleshooting

Problems of the local development setup are covered in the [root README](../../README.md).

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Sign-in code never arrives | SMTP not configured, mail rejected, or the hourly email rate limit is reached | Check the Auth logs in Supabase and the log of your SMTP provider. Raise the rate limit, see [Deployment](deployment.md#configure-email-delivery). |
| Mail contains a link instead of a code | Default Supabase mail templates are active | Install the templates from `supabase/templates`, see [Deployment](deployment.md#configure-sign-in). |
| "Too many requests" during sign-in | Auth rate limit reached | Wait, or raise the limits in the Auth settings. |
| Athlete app stops at startup with a configuration error | `EXPO_PUBLIC_SUPABASE_URL` or `EXPO_PUBLIC_SUPABASE_ANON_KEY` missing in the EAS environment of that build | Set both and rebuild. |
| Exercise pictures or videos do not load | Bucket missing, bucket not public, or file name differs | See [Create the storage buckets](deployment.md#create-the-storage-buckets). Open the object URL in a browser to see the storage error. |
| Trainer web shows a blank page or 404 after a reload | Host does not route unknown paths to `index.html` | Configure the fallback, or use `server.js`. See [Trainer web](deployment.md#2-trainer-web). |
| Trainer web cannot reach the backend | Wrong `VITE_SUPABASE_URL`, or a build made with old values | Values are inlined at build time. Correct them and rebuild. |
| Signed-in trainer sees no teams and cannot create one | Account has no trainer access | An admin grants it on the admin page, see [Administration](administration.md#admins-and-trainers). |
| No "Admin" button for the operator | Account is not an admin | Assign it in the Supabase dashboard, see [Administration](administration.md#admins-and-trainers). |
| "permission denied for table" from the API | Migrations were applied partially or by another role than `postgres` | Run `supabase db push` again and then the [database tests](../../supabase/tests/README.md). |
| OTA update does not reach devices | Update published to another channel than the build's, or the app version changed | See [Publishing OTA updates](../../athlete-mobile/docs/publishing-ota-updates-eas.md). |
| Training data missing in the dashboard | Sync disabled or in activity-only mode, or the athlete has been offline | Check the sync variables in [Configuration](configuration.md#athlete-app). |
