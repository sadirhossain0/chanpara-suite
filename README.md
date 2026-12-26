<div align="center">

<img src="docs/img/logo.png" width="96" alt="Chanpara logo">

# Chanpara

**Billing, stock, deliveries and staff for a timber mill and furniture showroom.**<br>
Built for M/S Chanpara Timber & Saw Mill and M/S Chanpara Door & Furniture, Bangladesh.

[![Download](https://img.shields.io/badge/download-latest%20release-F5A524?style=flat-square)](../../releases/latest)
![Version](https://img.shields.io/badge/version-2.0-333?style=flat-square)
![Android](https://img.shields.io/badge/Android-Kotlin-3DDC84?style=flat-square&logo=android&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-Swift-000?style=flat-square&logo=apple&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-GTK%204-FCC624?style=flat-square&logo=linux&logoColor=black)
![Languages](https://img.shields.io/badge/English%20%7C%20বাংলা-555?style=flat-square)

<img src="docs/img/pc-home.png" width="900" alt="Chanpara home screen on a computer">

</div>

## Screenshots

<table>
<tr>
<td align="center"><img src="docs/img/phone-home.png" width="240" alt="Home on a phone"><br><sub>Home</sub></td>
<td align="center"><img src="docs/img/phone-invoices.png" width="240" alt="Invoices on a phone"><br><sub>Invoices</sub></td>
<td align="center"><img src="docs/img/phone-staff.png" width="240" alt="Staff and wages on a phone"><br><sub>Staff &amp; wages</sub></td>
</tr>
</table>

<p align="center"><img src="docs/img/pc-invoices.png" width="900" alt="Invoices on a computer"></p>

## What it does

- **Sales and invoices.** Separate bill numbers for each business (`TSM-` and `CDF-`), quotes, part payments and dues. Bills go out as PDF or straight to WhatsApp.
- **Timber work.** Saw jobs, logs and CFT, stock with low-stock warnings, a log book, a price list, and scanning paper memos.
- **Deliveries and customers.** A to-do list for the day, delivery status, customer history and what each customer owes.
- **Staff.** Full staff records, attendance and check-in times, daily and monthly wages, advances.
- **Owner and staff sign-in.** The owner sees everything. Managers, counter staff and workshop staff see only their part. Sign in with a password or a one-time code.
- **Works offline.** Everything is saved on the device first, then synced to the online database when there's internet.
- **Updates itself.** New versions are published from the app and every device picks them up.
- **English and Bangla.** Dark and light themes.

## Download

| Platform | File | Install |
|---|---|---|
| **Android** 7 or newer | `Chanpara-2.0.apk` | Open it on the phone and allow "install unknown apps". |
| **Mac** (Apple Silicon and Intel, macOS 11+) | `Chanpara-2.0-mac.dmg` | Drag Chanpara to Applications. The first time, right-click → **Open**. |
| **Linux** (Ubuntu 24.04, Mint 22, Debian 13 or newer) | `Chanpara-2.0-linux-amd64.deb` | Double-click it, or `sudo apt install ./Chanpara-2.0-linux-amd64.deb` |
| **Any browser** | `chanpara-suite.html` | Open the file. |

All files are on the [latest release](../../releases/latest).

## Setting up the online database

Chanpara uses [Supabase](https://supabase.com) to keep every device in sync. Follow [supabase/README.md](supabase/README.md): make a project, run `schema.sql`, add yourself first (the first user becomes the owner), then paste the project URL and key into the app.

The optional [office backup program](server/README.md) keeps a "Chanpara Backup" folder on the office computer up to date.

## How it's built

One web app (`src/`, joined into `chanpara-suite.html` by `build.js`) runs inside a small native app on each platform:

| | Language | Engine |
|---|---|---|
| Android | Kotlin | Android WebView |
| Mac | Swift (AppKit) | WKWebView |
| Linux | C (GTK 4) | WebKitGTK 6 |

Each native app adds what a browser can't do on its own: saving PDFs to Downloads, printing, sharing and installing updates. GitHub builds the Mac and Linux apps for every release ([`.github/workflows/apps.yml`](.github/workflows/apps.yml)).

## Folders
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
