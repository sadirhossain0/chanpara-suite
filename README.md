# Chanpara Suite

The invoicing and shop app for M/S Chanpara Timber & Saw Mill and M/S Chanpara Door & Furniture.

## What's here
| Folder | What it is |
|---|---|
| `src/` | The app's source: `suite.html` (the page), `css/`, `app/` (one file per part), `core.js` (the money maths and storage) |
| `build.js` | Joins everything into one file: `node build.js` makes `chanpara-suite.html` |
| `chanpara-suite.html` | The finished app. Open it in any browser, or install it with the APK |
| `android/` | The Android app (it shows `chanpara-suite.html`). Build with `./gradlew assembleRelease` |
| `supabase/` | The online database setup (`schema.sql`) and how to set it up |
| `server/` | The office backup program that keeps a "Chanpara Backup" folder up to date |
| `tests/` | Checks for screens, animations, accessibility, the database and the backup program |
| `version.json` | The version and build number shown in the app and used by Software update |

## Making a new version
1. Change files in `src/`.
2. Raise `build` (and `version` if needed) in `version.json`.
3. Run `node build.js`.
4. Run the checks: `node tests/motion.js`, `node tests/a11y.js`, `tests/db/run.sh`, `tests/server/live.sh`.
5. Build the APK in `android/`. The signing key is `android/chanpara.keystore`; keep it, because every future APK must be signed with it to install over the old one.
6. Publish the new `chanpara-suite.html` from the app: Settings → Software update.
