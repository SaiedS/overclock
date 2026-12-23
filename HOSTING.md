# Host your own copy of Overclock on Cloudflare

[Français](HEBERGER.md) · **English** · [Back to the README](README.en.md)

This guide is for you if you want your **own private instance** of Overclock: in your name, reachable only with your email address, updated in one click. It is free and needs nothing installed on your computer: everything happens in the browser.

Allow about **25 minutes** the first time.

> **On Android?** You probably don't need this guide. Just install the app from the [Releases](https://github.com/SaiedS/overclock/releases): all your data stays on the phone, with no hosting at all. This guide is mainly for **iPhone** (which uses the web app) or to **sync** your phone with your computer.

## What you need

- a **GitHub** account (free);
- a **Cloudflare** account (free);
- your **email** address (it is what unlocks access to your app).

## Contents

1. [Copy the repository (fork)](#1-copy-the-repository-fork)
2. [Enable the automations](#2-enable-the-automations)
3. [Create your Cloudflare account](#3-create-your-cloudflare-account)
4. [Create a Cloudflare token](#4-create-a-cloudflare-token)
5. [Give the token to GitHub](#5-give-the-token-to-github)
6. [Publish the app](#6-publish-the-app)
7. [Lock access with Cloudflare Access](#7-lock-access-with-cloudflare-access)
8. [Check](#8-check)
9. [Install on your phone](#9-install-on-your-phone)
10. [Sync several devices (optional)](#10-sync-several-devices-optional)
11. [Updating](#updating)
12. [Your data during updates](#your-data-during-updates)
13. [Troubleshooting](#troubleshooting)

---

## 1. Copy the repository (fork)

1. Sign in at [github.com](https://github.com).
2. Open [github.com/SaiedS/overclock](https://github.com/SaiedS/overclock).
3. Top right, click **Fork**, then **Create fork**.

You now have your copy: `github.com/YOUR-ACCOUNT/overclock`. It holds only the app's code, no data.

## 2. Enable the automations

GitHub turns automations (workflows) off by default in a copy.

1. In **your** fork, open the **Actions** tab.
2. Click **I understand my workflows, go ahead and enable them**.

## 3. Create your Cloudflare account

1. Sign up at [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) and confirm your email.
2. Note your **Account ID**: on the home page, **⋯** menu next to the account name → **Copy account ID** (it also appears in the page address: `dash.cloudflare.com/`**`1a2b3c…`**). It is 32 characters long.

## 4. Create a Cloudflare token

This token lets GitHub publish your app on Cloudflare, and nothing else. (Optional step 11 adds two permissions.)

1. Top right: profile icon → **Profile** → **API Tokens** → **Create Token**.
2. At the bottom: **Custom token** → **Get started**.
3. Fill in:
   - **Token name**: `overclock-github`;
   - **Permissions**: `Account` · `Cloudflare Pages` · `Edit`;
   - **Account Resources**: `Include` · your account.
4. **Continue to summary** → **Create Token**.
5. **Copy the token**: it will never be shown again. (If you lose it, delete it and start over.)

## 5. Give the token to GitHub

1. In your fork: **Settings** → **Secrets and variables** → **Actions**.
2. **New repository secret**:
   - Name: `CLOUDFLARE_API_TOKEN` · Secret: the token from step 4 → **Add secret**.
3. **New repository secret**:
   - Name: `CLOUDFLARE_ACCOUNT_ID` · Secret: the Account ID from step 3 → **Add secret**.
4. *Optional*: **Variables** tab → **New repository variable** → Name `CLOUDFLARE_PROJECT`, Value a name of your choice (lowercase, digits and hyphens, e.g. `overclock-julien`). It gives the address `overclock-julien.pages.dev`. Without this variable, the project is called `overclock`.

Secrets are encrypted by GitHub: nobody can read them back, not even you.

## 6. Publish the app

1. **Actions** tab → on the left, **Cloudflare Pages** → **Run workflow** → **Run workflow**.
2. Wait for the green tick (1 to 2 minutes).
3. Find your address:
   - in Cloudflare: **Workers & Pages** → your project → the `….pages.dev` address;
   - or in the workflow details, step "Publication sur Cloudflare Pages", last line.

If the name is already taken by someone else, Cloudflare adds a few characters (e.g. `overclock-3fk.pages.dev`): use the address shown.

**At this point the app is reachable by anyone.** The next step locks it.

## 7. Lock access with Cloudflare Access

Cloudflare Access puts a sign-in page in front of your app: only your email can open it. Free up to 50 people.

**a. Turn on Zero Trust**
1. In Cloudflare's left menu: **Zero Trust**.
2. Pick a **team name** (e.g. `julien-overclock`) and the **Free** plan. Cloudflare may ask for a card: nothing is charged on the free plan.

**b. Email code sign-in**
1. **Settings** → **Authentication** → **Login methods** → **Add new** → **One-time PIN** → **Save**.

**c. Protect the app**
1. **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. **Application name**: `Overclock` · **Session Duration**: `1 month`.
3. **Public hostname**: the domain from step 6 (e.g. `overclock-julien.pages.dev`), without a path.
4. Add a **policy**: name `Me`, **Action** `Allow`, **Include** → **Emails** → your email address.
5. Save.

**d. Let sync through** (required if you turn on sync in step 10, harmless otherwise)
1. **Add an application** → **Self-hosted**.
2. **Application name**: `Overclock sync` · same domain · **Path**: `api/sync`.
3. Policy: name `Sync`, **Action** `Bypass`, **Include** → **Everyone**.

That path stays protected by the server ID only your app knows: without it, the server answers "refused".

**e. Lock preview addresses**
1. **Workers & Pages** → your project → **Settings** → **General** → **Access policy** → **Enable**.

## 8. Check

Open your address in a **private window**:
- you should see the Cloudflare sign-in page;
- enter your email, get the code, enter it: the app opens.

With another email address, no code should arrive.

## 9. Install on your phone

- **iPhone**: open your address in **Safari**, sign in, then **Share** → **Add to Home Screen**. Then in the app: **Settings → Lock** (Face ID) and **Settings → Time clock and reminders → Download my reminders**.
- **Android**: prefer the native app from the [Releases](https://github.com/SaiedS/overclock/releases) (see the [README](README.en.md#android)). You can also use the web app: Chrome → **⋮** → **Add to Home screen**.

On first launch, clear the demo data (last tutorial screen) and follow the assistant.

## 10. Sync several devices (optional)

Useful if you want the same data on your phone and your computer. The app encrypts data before sending it: Cloudflare only stores an unreadable blob.

1. In the app: **Settings → Sync** → **Generate a key**. **Keep this key** in your password manager: you need it on every device. Also copy the **server ID** shown below it.
2. Cloudflare: **Storage & Databases** → **KV** → **Create** → name `overclock`.
3. **Workers & Pages** → your project → **Settings** → **Bindings** → **Add** → **KV namespace**: variable name `OVERCLOCK`, namespace `overclock` → **Save**.
4. Same page, **Variables and Secrets** → **Add** → type **Secret**, name `SYNC_TOKENS`, value: the server ID (64 characters) → **Save**.
5. GitHub: **Actions** → **Cloudflare Pages** → **Run workflow** (so the settings take effect).
6. In the app, on each device: **Settings → Sync**, address `https://YOUR-ADDRESS.pages.dev/api/sync` (or just `api/sync` in the web app), the same secret key → **Turn on**.

## 11. Get real notifications (optional)

"Clock in", "Clock back in", "You are on call today"… even with the app closed. If you already clocked, the reminder is not sent. Cloudflare's free plan is enough.

**Step 10 must be done first**: notifications use the same KV namespace and the same key.

1. Cloudflare: profile → **API Tokens** → your `overclock-github` token → **Edit**. Add two permissions: `Account` · `Workers Scripts` · `Edit`, then `Account` · `Workers KV Storage` · `Edit` → **Continue to summary** → **Update token**. The token itself does not change, so there is nothing to copy to GitHub again.
2. GitHub: **Actions** → **Cloudflare Pages** → **Run workflow**. It installs a small program, `overclock-rappels`, that Cloudflare wakes up every 5 minutes. The first run can take a quarter of an hour.
3. On your phone:
   - **iPhone** (iOS 16.4 or later): open the app **from its Home Screen icon** (step 9), not from Safari;
   - **Android**: Chrome or the installed web app. The APK already has its own notifications and does not need this step.
4. **Settings → Reminders** → **Turn on notifications** → allow → **Send a test**.

Repeat on each device that should ring (5 at most).

**What Cloudflare sees**: the list of upcoming reminders, meaning a time and a type ("clock in", "on call"…), and your phone's notification address. Never your actual hours, salary or documents.

**Good to know**: reminders are prepared for 3 weeks; open the app at least once in that time. If you also use the calendar file (.ics), delete that calendar so you are not reminded twice.

## Updating

When a new version of Overclock is released:

1. Open your fork on GitHub. A banner says "This branch is X commits behind SaiedS/overclock:main".
2. Click **Sync fork** → **Update branch**.
3. Publishing to Cloudflare starts on its own (**Actions** tab). If nothing starts, run it by hand: **Cloudflare Pages** → **Run workflow**.
4. On your phone, close the app and open it again (twice if needed): the new version installs.

**Don't edit the files in your fork.** Otherwise **Sync fork** may report a conflict. Everything personal is set in the app, not in the code.

## Your data during updates

**An update never touches your data.**

- The GitHub repository holds **only code**. Your data is **on your phone** (the app's storage) and, if you turned on sync, in **your Cloudflare KV**, encrypted.
- **Sync fork** and the new deployment only replace the app's files. Your address does not change, so the phone finds its data exactly as before.
- New versions can read data from older ones.

**What can make you lose data:**

| Action | Why | How to avoid it |
|---|---|---|
| Changing the app's address (project name, new domain) | The browser stores data per address: the new address starts empty | Before: **Settings → Encrypted backup**, then **Import** on the new address |
| Removing the home screen icon on iPhone | iOS erases the web app's storage with the icon | Encrypted backup, or sync turned on |
| Clearing browser data | Same effect | Same |
| Losing or changing phone | Data lives on the phone | Regular encrypted backup, or sync |
| Losing the sync key | Without it, the encrypted copy on Cloudflare cannot be read | Keep it in a password manager |

Simplest: turn on **sync** (step 10) or make an **encrypted backup** now and then (**Settings → Encrypted backup**).

## Without Cloudflare Access, could someone see my data?

No. The site only holds code: your data is **on your phone** and, with sync, **encrypted** with a key only you have. A visitor would only see an empty app. Cloudflare Access keeps the app itself private (nobody else uses it or even sees it exists). Details in the [README](README.en.md#who-can-see-my-data-do-i-need-a-login).

## Troubleshooting

| Problem | Fix |
|---|---|
| The **Actions** tab is empty or greyed out | Step 2: enable the fork's workflows. |
| The "Cloudflare Pages" workflow says "Secrets Cloudflare absents" | Check the exact names of both secrets (step 5), in capitals. |
| `Authentication error` in the workflow | The token lacks *Cloudflare Pages · Edit*, or the Account ID is wrong. Recreate the token (step 4). |
| The app opens without asking to sign in | The Access application domain (step 7c) does not exactly match your `….pages.dev` address. |
| The sign-in code doesn't arrive | Check spam; make sure your email is in the policy (step 7c). |
| Sync: "Key refused" | The server ID is missing or wrong in `SYNC_TOKENS`, or the workflow was not rerun (step 10.5). |
| Sync: network error from the Android app | The "Bypass" Access application on `api/sync` (step 7d) is missing. |
| Notifications: "The sender is not running" | Wait 15 minutes. Otherwise check the warning in the "Cloudflare Pages" workflow: the token lacks a permission (step 11.1) or the KV namespace is missing (step 10.3). If Cloudflare asks for a `workers.dev` subdomain, open **Workers & Pages** once and pick a name. |
| The test arrives but reminders don't | In **Settings → Reminders**, check that the reminder is ticked and the time is right; open the app at least once every 3 weeks. |
| iPhone: no "Turn on notifications" button | Open the app from its Home Screen icon, with iOS 16.4 or later. |
| The "Android" workflow doesn't run in your fork | By design: take the Android app from the official Releases (see the [README](README.en.md#build-the-apk-yourself) to build it yourself). |

## Delete everything

- Cloudflare: **Workers & Pages** → your project → **Settings** → **Delete project**, and the same for `overclock-rappels`; **Zero Trust → Access → Applications**: delete both applications; **KV**: delete the `overclock` namespace.
- GitHub: your fork → **Settings** → **Delete this repository**.
- Data on your phone stays until you remove the app or use **Settings → Data → Erase everything**.
