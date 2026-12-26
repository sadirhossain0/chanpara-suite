# Chanpara office program

Runs on one computer at the shop. It does two jobs:

1. **Keeps a "Chanpara Backup" folder up to date.** Every sale, payment, stock change, staff change and sign-in reaches the folder within about 10 seconds. Put the folder inside a cloud folder (OneDrive, Dropbox, Google Drive, Proton Drive…) and that cloud's desktop app copies each change online for you.
2. **Opens the app for phones and computers on the shop Wi-Fi** at `http://<this computer's address>:8080` (the program prints the address when it starts).

The online database (Supabase) stays the place where all devices meet. This program keeps a readable copy on your own computer and in your cloud.

## Set up (once)

1. Install **Node.js LTS** from https://nodejs.org (next, next, finish).
2. Copy this `server` folder and `chanpara-suite.html` to the computer, keeping them side by side like this:
   ```
   Chanpara/
     chanpara-suite.html
     src/core.js
     server/   ← this folder
   ```
3. Double-click **start-windows.bat** (on a Mac: `start-mac-linux.command`). The first time it makes `config.json` and stops.
4. Open `config.json` in Notepad and fill in:
   - `supabaseUrl` and `anonKey`: the same values you typed in the app (Supabase → Project settings → API)
   - `email` and `password`: the owner's sign-in
   - `folder`: where the backup goes, for example `C:/Users/Apple/OneDrive/Chanpara Backup`
5. Double-click **start-windows.bat** again. Leave the window open; it restarts itself if anything goes wrong.
6. To start it with Windows: press Win+R, type `shell:startup`, and put a shortcut to `start-windows.bat` in that folder.

## What's in the folder

```
Chanpara Backup/
  READ ME.txt                    when it was last updated and the last activity
  Timber & Saw Mill/
    Invoices/2026-11/TSM-1244 - Mitu Furniture House.txt   readable copy (+ .json)
    Invoices/all invoices.csv
    Customers and dues.csv       opens in Excel: who owes how much
    Stock.csv
    Saw jobs/ ...  Quotes/ ...
  Door & Furniture/  (the same)
  Staff/<name>/profile.json, photo.jpg, NID front.jpg, NID back.jpg
  Staff/All staff.csv, Attendance/, Wages and advances/
  Expenses/2026-11.csv   Purchases/   Deliveries/   Log book/   Suppliers/
  Activity log/2026-11.csv       includes every sign-in
  _data/                         the complete raw records, enough to rebuild everything
```

Files are only rewritten when they change, and always through a temporary file, so the cloud app never uploads half a file.

## Checking it

Open `http://localhost:8080/status` on that computer to see whether it is up to date and how many records it holds.
