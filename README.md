# Chanpara Suite

The invoicing and shop app for M/S Chanpara Timber & Saw Mill and M/S Chanpara Door & Furniture.

**Download:** see [Releases](../../releases) for Android (`.apk`), Mac (`.dmg`) and Linux (`.deb`).

## What's here
| Folder | What it is |
|---|---|
| `src/` | The app's source: `suite.html` (the page), `css/`, `app/` (one file per part), `core.js` (the money maths and storage) |
| `build.js` | Joins everything into one file: `node build.js` makes `chanpara-suite.html` |
| `chanpara-suite.html` | The finished app. Open it in any browser, or install it with the APK |
| `android/` | The Android app, in Kotlin. Build with `./gradlew assembleRelease` |
| `mac/` | The Mac app, in Swift. Build on a Mac with `mac/build.sh` |
| `linux/` | The Linux app, in C with GTK 4. Build with `make -C linux deb` |
| `.github/workflows/apps.yml` | Builds all three on GitHub and puts them on a release |
| `supabase/` | The online database setup (`schema.sql`) and how to set it up |
| `server/` | The office backup program that keeps a "Chanpara Backup" folder up to date |
| `tests/` | Checks for screens, animations, accessibility, the database and the backup program |
| `version.json` | The version and build number shown in the app and used by Software update |

## Making a new version
1. Change files in `src/`.
2. Raise `build` (and `version` if needed) in `version.json`.
3. Run `node build.js`.
4. Run the checks: `node tests/motion.js`, `node tests/a11y.js`, `tests/db/run.sh`, `tests/server/live.sh`.
5. Push a tag such as `v2.1`: GitHub builds the Mac, Linux and Android apps and makes a release.
   The Android signing key is **not** in this repository. GitHub uses it from Settings → Secrets (`ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`); keep your own backup of the key file and password, because every update must be signed with it.
6. Publish the new `chanpara-suite.html` from the app: Settings → Software update.
