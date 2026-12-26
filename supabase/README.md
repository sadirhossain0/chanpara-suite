# Setting up the online database

You do this once, on a computer. It takes about 10 minutes.

## 1. Make the database
1. Go to supabase.com and sign in. Click **New project** and give it a name, such as Chanpara.
2. Choose the **Singapore** region, because it's the closest to Bangladesh.
3. Write down the database password somewhere safe. The app never asks for it.

## 2. Add Chanpara's tables
1. In the project, open **SQL Editor** and click **New query**.
2. Paste in everything from `schema.sql` and click **Run**. It should say "Success".
3. You can run it again later without harm. It only adds what is missing.

## 3. Make the logins
The app doesn't let people create their own accounts. You add each person yourself:
1. Open **Authentication → Users → Add user**.
2. **Add your own login first.** The first login becomes the owner, and everyone after that starts as counter staff.
3. For each person, enter an email and password, or a phone number.
4. In the app, open **Settings → Team** to set each person's role (manager, counter or workshop). To let staff check in from their phones, link each login to their name on the staff list.

## 4. Sign-in codes (optional)
- **Email code:** open **Authentication → Emails → Magic link** and make sure the email includes `{{ .Token }}`, so it shows the 6-digit code. Supabase's built-in email only sends a few messages an hour. For real use, connect an email service under **SMTP settings**. Resend works and is free for small use.
- **Phone code (SMS):** open **Authentication → Sign In / Providers → Phone** and connect an SMS service, such as Twilio. SMS services charge for each message.
- Password sign-in works without any of this.

## 5. Connect the app
1. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.
2. On the owner's device, the sign-in screen has a first-time setup. Paste both there, then sign in.
3. Staff phones need the same URL and key. The owner can share them from **Settings → Online database** as a setup code.

## Good to know
- The free plan pauses a project after a week with no use. Opening the app once a week keeps it awake. If it does pause, click **Restore** in Supabase. Nothing is lost.
- The free plan holds 500 MB. Photos take up most of that space.
- Deleting something in the app marks it deleted, so other phones find out. The data itself stays in the database.
