# Overclock

[Français](README.md) · **English**

> Overtime, on-call, time clock, leave, payslip and expense tracker. Local-first, made for phones, encrypted when it syncs.

Overclock is a small web app to track **overtime**, **on-call duty**, **clock-in/out**, **paid leave**, **payslips** and **expense reports**, following French rules: overtime premiums from your **collective agreement** (Syntec by default), annual overtime quota, seniority leave, on-call bonus, net pay estimate.

It is built to be shared between colleagues: one instance can serve a whole team, everyone keeps their own data, and nobody (not even the server administrator) can read anyone else's.

- **No install, no account**: everything fits in one web page.
- **Your data stays in your browser**, on your device. Nothing is sent anywhere unless you turn on sync, which is **end-to-end encrypted**, or notifications (only the time and type of reminders).
- **Secure**: strict CSP, data checked on every load, no library loaded from the Internet. See [SECURITY.md](SECURITY.md) (in French).
- **Bilingual**: French and English, switch at any time with the button at the top.
- Made for phones, works on desktop, light and dark themes.
- Ships with **fictional demo data**, a **guided tour** and a **setup assistant**.

| Day | Monthly pay | Statistics | Expenses |
|---|---|---|---|
| ![Home](docs/en/home.png) | ![Summary](docs/en/summary.png) | ![Stats](docs/en/stats.png) | ![Expenses](docs/en/expenses.png) |

## Contents
- [Getting started](#getting-started)
- [Host your own copy (step-by-step guide)](HOSTING.md)
- [On your phone: Android and iPhone](#on-your-phone-android-and-iphone)
- [First launch](#first-launch)
- [Features](#features)
- [Collective agreement and calculation rules](#collective-agreement-and-calculation-rules)
- [Sync across devices](#sync-across-devices)
- [Security and privacy](#security-and-privacy)
- [Backup](#backup)
- [Code structure](#code-structure)

## Getting started

### Private instance for your team: Cloudflare Pages + Access (recommended, free)

> **One copy each?** If each colleague prefers to host their own instance, in their own name, the step-by-step guide is here: **[Host your own copy of Overclock](HOSTING.md)** (GitHub fork + Cloudflare, about 25 minutes, one-click updates with "Sync fork", no data loss).


The app and the Android APK are published on Cloudflare and **restricted to authorised people**: everyone else only sees a sign-in page. Free up to 50 users, no domain to buy (address `overclock.pages.dev`).

**1. Cloudflare account and token**
1. Create an account at [dash.cloudflare.com](https://dash.cloudflare.com).
2. Note your **Account ID** (account home page, right column, or in the URL).
3. **Profile → API Tokens → Create Token → Custom token**: permission *Account → Cloudflare Pages → Edit*, limited to your account. Copy the token.
4. On your computer, in the repository folder:
   ```bash
   gh secret set CLOUDFLARE_ACCOUNT_ID -R YOUR-ACCOUNT/overclock     # paste the Account ID
   gh secret set CLOUDFLARE_API_TOKEN -R YOUR-ACCOUNT/overclock      # paste the token
   gh workflow run "Cloudflare Pages" -R YOUR-ACCOUNT/overclock
   ```
   The workflow [`cloudflare.yml`](.github/workflows/cloudflare.yml) creates the `overclock` project and publishes the app, the sync module and the latest APK (`download/overclock.apk`). It runs again on every change and every new Android release.

**2. Lock access (Cloudflare Access)**
1. **Zero Trust** (left menu) → pick a team name → **Free** plan. Cloudflare may ask for a payment method: nothing is charged on the free plan.
2. **Settings → Authentication → Login methods → Add new → One-time PIN**: sign-in with a code sent by email. (You can add **Azure AD / Microsoft Entra ID** to sign in with the company's Microsoft 365 account.)
3. **Access → Applications → Add an application → Self-hosted**:
   - name: `Overclock`, session duration: **1 month**;
   - domain: `overclock.pages.dev` (and your custom domain if you add one);
   - rule: **Allow**, *Include* → **Emails ending in** `@yourcompany.com` (or *Emails*: your colleagues' list).
4. A second application for the Android app's sync (which does not go through the sign-in page): **Self-hosted**, domain `overclock.pages.dev`, path `api/sync`, rule **Bypass** → *Include* → **Everyone**. That path stays protected by each person's server ID.
5. Pages project → **Settings → General → Access policy → Enable**: also locks preview addresses (`*.overclock.pages.dev`).

Check in a private window: `https://overclock.pages.dev` must show the Cloudflare sign-in page.

**3. Sync across devices (optional)**: see [Cloudflare Pages](#cloudflare-pages-free) below, steps 3 to 6.

**4. For your colleagues**: send them the address. They sign in with their work email, then:
- **Android**: Settings → **Download the Android app**;
- **iPhone**: Safari → Share → "Add to Home Screen".

The GitHub repository (code and APK in Releases) can stay public: it holds no data and no secrets. If you want the APK to be downloadable only from the private instance, make the repository private (**Settings → Danger Zone → Change visibility**): both workflows keep working.

### Online with GitHub Pages (public)
Note: a GitHub Pages site is reachable by anyone. For a team, prefer the private instance above.
1. Fork this repository.
2. *Settings → Pages* → source: `main` branch, `/ (root)` folder.
3. Open the address GitHub gives you, then add the page to your phone's home screen (Safari: Share → "Add to Home Screen"; Chrome: ⋮ → "Add to Home screen").

### Locally
```bash
git clone https://github.com/SaiedS/overclock.git
cd overclock
python3 -m http.server 8000
# then open http://localhost:8000
```
Use a small local server rather than opening `index.html` directly: with `file://`, browsers restrict storage and the security policy.

### On your own server (VPS, LXC container, Raspberry Pi…)
Overclock is just static files: any web server can run it 24/7. Several people can use the same instance, each with their own data.

1. **DNS**: create an `A` record (and `AAAA` for IPv6) pointing `overclock.example.com` to your server's public IP. Open ports 80 and 443.
2. **Get the code**:
   ```bash
   sudo git clone https://github.com/SaiedS/overclock.git /var/www/overclock
   ```
3. **Serve it over HTTPS** with one of the ready-made configs in [`deploy/`](deploy). They already add the security headers and block `.git`, `deploy/`, `data/` and `api/config.php`.
   - **Caddy** (simplest, automatic Let's Encrypt certificate):
     ```bash
     sudo apt install caddy            # Debian 12+, Ubuntu 24.04+; otherwise see caddyserver.com/docs/install
     sudo cp /var/www/overclock/deploy/Caddyfile /etc/caddy/Caddyfile
     sudo nano /etc/caddy/Caddyfile    # replace overclock.example.com with your domain
     sudo systemctl reload caddy
     ```
   - **nginx + Certbot**:
     ```bash
     sudo apt install nginx certbot python3-certbot-nginx
     sudo cp /var/www/overclock/deploy/nginx.conf /etc/nginx/sites-available/overclock
     sudo nano /etc/nginx/sites-available/overclock   # set server_name
     sudo ln -s /etc/nginx/sites-available/overclock /etc/nginx/sites-enabled/
     sudo nginx -t && sudo systemctl reload nginx
     sudo certbot --nginx -d overclock.example.com
     ```
   - **Docker**: `docker compose -f deploy/compose.yaml up -d --build` serves the app on `127.0.0.1:8080` (rootless nginx, read-only filesystem); put your usual HTTPS reverse proxy in front of it.
4. **Updates**: `/var/www/overclock/deploy/update.sh` fetches the latest version (`git pull`). Nightly: `echo "0 4 * * * root /var/www/overclock/deploy/update.sh" | sudo tee /etc/cron.d/overclock`.
5. **Private instance (optional)**: uncomment the `basic_auth` block in the Caddyfile (hash with `caddy hash-password`) or use `auth_basic` in nginx.

HTTPS is required: without it, phones refuse to install the page on the home screen, and the app refuses to sync.

### With a hosting provider (reachable anywhere)
Choose where your data lives:
- **On your phone / browser** (default): any static host works, for free.
- **On the service**, synced across your devices: the host also runs the small sync module included here. Data is **encrypted in your browser** before it is sent: the host only stores an unreadable blob.

| Service | Price | Your data | Sync module |
|---|---|---|---|
| GitHub Pages | free | on the device | no |
| Netlify, Vercel | free tier | on the device | no |
| **Cloudflare Pages** | free tier | on the device **or** synced (Cloudflare KV) | `functions/api/sync.js` |
| Shared PHP web hosting: **OVHcloud**, **Gandi**, **o2switch**, **Infomaniak**, Hostinger… | paid | on the device **or** synced (files at the host) | `api/sync.php` |
| Your own VPS (OVHcloud, Scaleway, Hetzner…) | paid | on the device **or** synced | `api/sync.php` with PHP-FPM |

Setup for each service is described below in [Sync across devices](#sync-across-devices).

## On your phone: Android and iPhone

Free, without the Play Store or the App Store.

| | **Android: native app** | **iPhone: installed web app** |
|---|---|---|
| Install | APK file from [Releases](../../releases) | Safari → Share → "Add to Home Screen" |
| Data | AES-256 encrypted vault, key in the security chip (Android Keystore) | browser storage, on the phone |
| Lock | fingerprint, face or phone PIN | Face ID / Touch ID (passkey) |
| Reminders | real notifications, with a "Clock now" button | real notifications if you host it on Cloudflare ([step 11](HOSTING.md#11-get-real-notifications-optional)), otherwise calendar file (.ics) with alarms |
| Quick clocking | long-press the icon: Arrival, Break, Back, Departure | iOS Shortcuts (see below) |
| Reminder when arriving at the office | yes (geofence handled by the phone) | no (not possible for a web app) |
| Share a PDF to Overclock | yes (Mail, Files, Drive → Share → Overclock) | no |
| Photo of a receipt | yes | yes (the file picker offers the camera) |
| Encrypted backup | automatic every day in Documents/Overclock | manual (Settings → Encrypted backup) |
| Offline | yes | yes |

### Android
1. On the phone, open the repository's [Releases](../../releases) page and download `overclock-vX.Y.Z.apk`.
2. Open the file. Android asks to allow installs from your browser or file manager: allow it for that source only.
3. Launch Overclock, allow notifications, then in **Settings**: lock, backup password, office reminder ("I'm at the office: save this position").
4. To update: install the new APK over the old one, data is kept.

Optional check: each release also publishes `overclock-vX.Y.Z.apk.sha256`.

**Bring your data from another instance**: in the old one, **Settings → Encrypted backup** (password-protected `.ocbak` file, **attached files included**: payslips, receipts, leave requests), send yourself the file, then in the Android app **Settings → Import**. The JSON export only holds your entries.

**Permissions requested**: notifications; "all the time" location only if you turn on the office reminder; biometrics. No permanent camera access (the camera opens through the system), no contacts, no broad storage. Android's Google backup is turned off for Overclock: only the app's encrypted backup copies your data.

### iPhone
1. Open your Overclock instance in **Safari** (it must be HTTPS).
2. **Share → "Add to Home Screen"**. The app then opens full screen and works offline.
3. **Settings → Lock**: turn on Face ID / Touch ID.
4. **Settings → Time clock and reminders → Download my reminders** for Calendar alarms.
5. One-tap clocking: in the **Shortcuts** app, create an "Open URL" shortcut to `https://your-instance/?pt=in` (or `pause`, `back`, `out`), add it to the home screen or say "Hey Siri" followed by the shortcut's name. These links open in Safari, which has its own storage: to clock into the same app, turn on [sync](#sync-across-devices).

### Build the APK yourself
The workflow [`.github/workflows/android.yml`](.github/workflows/android.yml) builds the app on every change (APK in the **Actions** tab) and publishes a signed APK in **Releases** for every `v*` tag.

1. **Once**, on your computer (with Java and [GitHub CLI](https://cli.github.com) logged in): `sh mobile/scripts/create-signing-key.sh YOUR-ACCOUNT/overclock`. The script creates the signing key, stores it in the repository secrets and prints its password. **Keep the `.jks` file and the password**: without them, you cannot publish an update that installs over the previous one.
2. Publish a version: `git tag v1.0.0 && git push origin v1.0.0`.

In a fork, the Android build is off by default: create the repository variable `BUILD_ANDROID` = `true` (Settings → Secrets and variables → Actions → Variables) after creating your key. Without a key, the APK is signed with a test key: it installs, but every new version requires uninstalling the previous one (and losing data). To develop: `cd mobile && npm ci && npm run sync`, then open `mobile/android` in Android Studio.

## First launch

1. **Guided tour.** On first launch, a short tutorial opens over the demo data (fictional employee "Camille Martin"). Go through it or tick **"Don't show at startup"**. Reopen it from **Settings → Help**.
2. **Clear the demo** on the last tutorial screen (or **Settings → Data → Erase everything**).
3. **Quick start**: import your **latest payslip as a PDF**. The app reads your name, company, start date, collective agreement, status, base salary, monthly hours, health insurance, transport refund, contribution rate and withholding tax rate, and pre-fills everything. The payslip is read in the browser (nothing is sent); social security number and IBAN are not kept. If your payslip is not recognised, choose "I'd rather type everything".
4. **Setup assistant** (about five minutes, can be resumed later), pre-filled if you imported your payslip: you check and complete.
   - **You and your contract**: name, company, start date, **collective agreement** and status (ETAM or manager), working day length.
   - **Pay**: annual gross salary, transport refund, health insurance employee share, contribution and withholding tax rates.
   - **Yearly bonuses**: holiday bonus (mandatory under Syntec), 13th month, payment month.
   - **On-call**: daily bonus, weekend / public holiday multiplier, your name in the rota.
   - **Payslips**: import PDFs (month and amounts read automatically when the layout is recognised) or type the figures.
   - **On-call interventions**: paste straight from a spreadsheet, with the **hours actually counted**.
5. **Reminders**: in **Settings → Time clock and reminders**, set your hours, toggle each reminder, then download the calendar file.

| Guided tour | Quick start | Assistant: contract and agreement | Assistant: payslips |
|---|---|---|---|
| ![Tutorial](docs/en/tutorial.png) | ![Quick start](docs/en/quick-start.png) | ![Contract](docs/en/wizard-contract.png) | ![Payslips](docs/en/wizard-payslips.png) |

## Features

### Two looks, the same data
Overclock opens with the **Dial** look. The previous one, **Classic**, is still there: **round button at the top right → App → Display** (or **Settings → Display** from Classic). The choice is kept per device and changes no data.

**Swipe to change page**: in both looks, swipe left to go to the next page in the menu (Day → Month → Pay → Papers) and right to go back. Works on phones, in the APK, on iPhone and with a laptop trackpad. Change the direction, or turn it off, in **Display**.

**Reading the dial**: hover or tap a portion to see what it is (work, break, extra time, planned work), how long it lasted and its times.

| Dial tab | What it holds | In Classic |
|---|---|---|
| **Day** | dial of the day, clocking, extra time to sort, week, to-do list | Home |
| **Month** | Calendar, Hours, Entries, Leave | Calendar, Summary → Working time, Entries |
| **Pay** | This month, Stats, History | Summary → By month, Stats, Summary → Overall |
| **Papers** | Expense reports, Documents | Expenses, Docs |
| **+** | one sentence ("2h overtime yesterday, release") or one tap | + button |

| Calendar | Add with one sentence | Classic look |
|---|---|---|
| ![Calendar](docs/en/calendar.png) | ![Add](docs/en/add.png) | ![Classic](docs/en/classic.png) |

![On desktop](docs/en/desktop.png)

### Time clock and hours balance
- Clock in, break, restroom break, back and clock out in one tap, with a live counter on the home screen.
- Each clocked day counts **worked − expected** (7 h by default, half for a half-day of leave, nothing on weekends, public holidays and leave).
- Read the **overall balance** as *longer days* − *shorter days*. In the example below: +3 h 07 of long days, −20 min of short days, so **+2 h 47**. Restroom breaks count as working time (an option in Settings → Time clock and reminders deducts them). From **1 minute** over, the app asks what to do with it; until you choose, that time is already included in the balance. Shortfalls count directly.
- For each longer day, choose: **overtime** (paid, leaves the balance), **working time** (stays in the balance and makes up for shorter days) or **ignore** (not counted).
- **Daily, weekly and monthly** summary in Month → Hours (Classic: Summary → Working time).

| Working time | Choice for a day | Overtime: employer approval |
|---|---|---|
| ![Working time](docs/en/working-time.png) | ![Choice](docs/en/day-choice.png) | ![Approval](docs/en/overtime-authorization.png) |

> **Overtime needs your employer's approval.** It is only owed if your employer requested or allowed it, even implicitly. When you turn an excess into overtime, the app asks; if not, it warns you, suggests counting it as working time instead, and marks it "not authorised" if you record it anyway.

### Reminders
- In-app reminders: clock in / out, on-call today, payslip to import (around working day 5), expenses and leave 5 days before month end, overtime or intervention in the evening.
- **Phone notifications**, even with the app closed: in the Android APK, or in the web app hosted on Cloudflare (iPhone included). Already clocked? No reminder. Setup: [HOSTING.md, step 11](HOSTING.md#11-get-real-notifications-optional).
- **Calendar file (.ics)** with native alarms: reminders ring on your phone even with the app closed. Add it to a dedicated "Overclock" calendar; after changing a setting, delete that calendar and import the new file.

<img src="docs/en/settings-reminders.png" alt="Reminder settings" width="300">

### Overtime and on-call
- Entry by time slots, editable counted duration, paste interventions from a spreadsheet.
- On-call: status, priority, client, contact, colleague, actual time; started hour counted (editable).
- Premiums computed **per calendar week** (Monday → Sunday) with your agreement's rates; **annual quota counter** with a warning at 80 % and when exceeded.
- **Sundays and public holidays**: an extra rate on top of overtime, for overtime and call-outs (Syntec, article 6.3: 100% up to the 15th day of the year, then 25%). Worked out from the time ranges, split at midnight, detailed in the email and editable in the settings.
- **Closing the accounts** (Pay → Month's accounts): if payroll closes on the 21st, set that day; overtime, call-outs and expenses dated later go to the next month, including in the email. The on-call bonus stays in its month, or follows if you tick the box. Reversible.
- Editable pay month per line. Monthly summary with a **ready-to-copy email**, **Excel / CSV / JSON** export.

### On-call bonus
- Rota of on-call weeks (you and colleagues), monthly calendar.
- Daily bonus, weekend / public holiday multiplier (French public holidays computed automatically).

### Leave
- Full or half days, periods, counted in working days (Friday = 2 days, adjustable), public holidays not counted.
- 2.5 days earned per month, June → May periods, previous / current balance, **seniority leave** added per agreement.
- **Leave request PDF**, signed with your finger; attach your manager's signed scan afterwards.

### Pay and payslips
- Gross salary history, monthly gross and net estimate (contributions, overtime reduction, transport, health insurance, withholding tax).
- **Your company's templates**: import a template file so that expense reports and leave requests use your company's own forms. The file stays on the device. See [MODELES.md](MODELES.md) (in French).
- **Payslip PDF import** (read in the browser, nothing is sent) and **calculated vs paid** comparison. Payslips are stored in Docs.

### Expenses and documents
- Expenses by month and category, attached receipts (PDF or photo) or "paper receipt".
- **Printable PDF** (report + receipts) and Excel file. Reminder for a recurring subscription.
- All documents in one place, with search and a built-in viewer.

## Collective agreement and calculation rules

By default Overclock applies the **Syntec agreement (IDCC 1486)**. Change it in **Settings → Collective agreement** or in the assistant: calculations follow immediately.

| Agreement | Premiums | Annual quota | Seniority leave |
|---|---|---|---|
| **Syntec (IDCC 1486)** | 25% for the first 8 hours beyond 35 h, 50% after | 130 h (ETAM), 220 h (engineers and managers) | +1 d after 5 years, +2 after 10, +3 after 15, +4 after 20; mandatory holiday bonus |
| **Labour Code** (no agreement) | 25% / 50% | 220 h | none |
| **Metalworking (IDCC 3248)** | 25% / 50% | 220 h | +1 d after 2 years, +2 d after 2 years if aged 45+, +3 d after 20 years if over 55 |
| **Other agreement or company agreement** | adjustable | adjustable | — |

A **company agreement** can set other rates (never below 10%) or another quota: open "Company agreement: change the rules" and fill in only what differs. Leave empty to keep the agreement's rule; changing agreement resets these overrides.

<img src="docs/en/settings-agreement.png" alt="Collective agreement settings" width="300">

These rules are **simplified**: they cover common cases, not every clause (fixed-days schemes, Syntec modalities 2 and 3, annualisation…). The net estimate is **indicative** and does not replace your payslip. This app is not legal or HR advice. To add an agreement, extend `CONVENTIONS` in `src/logic.js`.

## Sync across devices

Optional. Without it, everything stays on the device.

**How it works.** On each device you enter the same **secret key** (or generate one with the button). The app derives two things from it:
- an **encryption key** (PBKDF2, 600,000 iterations) that encrypts your data with AES-256-GCM **before** sending;
- a **server ID** (SHA-256 fingerprint), the only thing the server knows. That is what goes into the configuration.

The server administrator never sees your secret key and cannot read your data. For a team: each colleague generates their key and sends only their server ID to whoever runs the instance.

<img src="docs/en/settings-sync.png" alt="Sync settings" width="300">

#### Cloudflare Pages (free)
1. Fork this repository.
2. Publish it to Cloudflare Pages with the included workflow: see [Private instance for your team](#private-instance-for-your-team-cloudflare-pages--access-recommended-free). The `functions/` folder and the `_headers` file (security headers) are published with the app.
3. Create a **KV namespace** (Storage → KV) and add a **KV binding** named `OVERCLOCK` to the project.
4. Add a **secret** `SYNC_TOKENS`: everyone's server IDs, comma-separated.
5. Recommended: a **WAF → Rate limiting** rule on `/api/sync` (for example 30 requests per minute per IP).
6. Rerun the "Cloudflare Pages" workflow (Actions tab), then in the app: **Settings → Sync**, address `api/sync`, your key → **Turn on**.

#### Shared PHP hosting (OVHcloud, Gandi, o2switch, Infomaniak…)
1. Get a PHP 8 plan, attach your domain and turn on the free **SSL certificate**.
2. Upload `index.html`, `.htaccess`, `src/`, `api/` and `data/` to the public folder (often `www/`) over SFTP or `git clone`.
3. Copy `api/config.example.php` to `api/config.php` and add the server IDs. If possible, set `data_dir` **outside** `www/` (otherwise `data/.htaccess` blocks direct access).
4. In the app: address `api/sync.php`, your key → **Turn on**.

The PHP server blocks an IP for 15 minutes after 10 refused attempts.

#### Your own VPS
Follow "On your own server", install `php-fpm`, uncomment the PHP line in `deploy/Caddyfile` (or the PHP block in `deploy/nginx.conf`) and create `api/config.php` as above. The Docker image only serves the static app.

**Keep your secret key safe**: without it, the server copy cannot be read (data on your devices is not affected). Attached files (PDFs, photos) are not synced: they stay on the device where you added them. To copy them to another device, use the encrypted backup.

## Security and privacy

Overclock was reviewed against the **OWASP Top 10**; details in [SECURITY.md](SECURITY.md). In short:

- **Injection and XSS**: every displayed text is escaped, including HTML attributes; a **strict CSP** forbids inline scripts, `eval` and external resources. Test: 542 fields filled with an XSS payload, every screen opened, nothing executed.
- **Data checked** on every load, import, sync and entry: dangerous keys (`__proto__`…) removed, dates, months, times, IDs and sizes validated, inconsistent records dropped.
- **CSV export** protected against formula injection in Excel.
- **No external dependency at runtime**: pdf.js, pdf-lib and ExcelJS ship in `src/vendor/`. pdf.js runs without `eval` (CVE-2024-4367 mitigation).
- **Encrypted backup** with a password (PBKDF2 600,000 iterations, AES-256-GCM), restorable anywhere.
- **End-to-end encrypted sync**, HTTPS required, ID separate from the key, constant-time comparison, attempt limiting, upload size and format checked.
- **Android app**: data encrypted with a non-exportable Android Keystore key, biometric lock, Google backup turned off, cleartext HTTP forbidden, clocking shortcuts protected by a local secret (another app cannot clock for you).
- **Security headers** ready for Caddy, nginx, Apache (`.htaccess`) and Cloudflare (`_headers`). Rootless Docker image.

To report a vulnerability: **Security → Report a vulnerability** on GitHub (no public issue).

### Who can see my data? Do I need a login?

**Your data is not on the site.** The site only serves the app's **code**. When opened, the app reads the data stored **on that person's device**. Someone opening your address sees an empty app (with the demo), never your hours or your salary.

There is no classic account (username + password stored on a server), so nothing to steal on the server side. Protection relies on three layers:

| What is protected | Protection | Equivalent of… |
|---|---|---|
| Access to the **site** | **Cloudflare Access**: code sent by email or Microsoft 365 account ([see above](#private-instance-for-your-team-cloudflare-pages--access-recommended-free)) | a login to enter the site |
| The link between **your online data and your devices** | the **sync secret key**, the same on every device: only it can decrypt the data | an account whose password even the server doesn't know |
| Your **phone** or computer | **app lock** (Face ID, fingerprint, PIN); on Android, **data encrypted** by the Keystore | the unlock code |

With sync, your online space only holds a **blob encrypted** before sending: without your secret key, neither the host nor the server administrator can read it.

## Backup

Data is tied to the browser: if you clear its data or change device without sync, it does not follow.
**Settings → Encrypted backup** regularly: a password-encrypted `.ocbak` file (PBKDF2 + AES-256-GCM) holding your entries **and attached files**, restorable on any device with **Import**. On Android, an automatic backup (without files) is made every day in Documents/Overclock. The JSON export is still available, unencrypted and without files: store it like a payslip.

## Code structure

```
index.html         single page (with its security policy)
src/styles.css     styles (automatic light / dark theme)
src/cadran.js      Dial look (display only, no calculation)
src/cadran.css     Dial styles
src/fonts/         Archivo font (OFL licence)
src/i18n.js        French / English translations
src/logic.js       calculations: agreements, premiums, public holidays, leave, bonus, net
src/demo.js        fictional demo data
src/app.js         UI, local storage, data checks, PDF, exports, sync
src/native.js      bridge to the Android app (inactive in a browser)
src/boot.js        language button, service worker
sw.js, manifest.webmanifest, icons/   installable web app (offline, icons, shortcuts)
mobile/            Android app (Capacitor): native code in mobile/android/app/src/main/java
.github/workflows/ APK build
src/vendor/        pdf.js, pdf-lib, ExcelJS (and their licences)
docs/              screenshots (fr/, en/)
deploy/            Caddy, nginx, Docker, update script
api/               sync for PHP hosting
functions/api/     sync and notifications for Cloudflare Pages
server/            reminder sender (Cloudflare Worker, every 5 minutes)
_headers           security headers (Cloudflare Pages, Netlify)
.htaccess          headers and rules for Apache
SECURITY.md        security model and vulnerability reporting
```

### Reading payslip PDFs
The reader looks for French labels such as *Période*, *Salaire de base*, *Heures supplémentaires 25 % / 50 %*, *Prime d'astreinte*, *Salaire brut*, *Net à payer avant impôt*, *Impôt sur le revenu prélevé à la source*, *Net payé*, *Solde* (leave). If your payroll software uses other labels, adapt `parseBulletin` in `src/app.js`; contributions welcome.

### Translations
French is the source language. `src/i18n.js` holds the English texts: exact matches (`EN`), then patterns for sentences with numbers or dates (`RX`, `FRAG`). To add a language, copy the `EN` block, translate the values and register it in `DICTS`.

## Licence

MIT, see [LICENSE](LICENSE). Bundled libraries: pdf.js (Apache-2.0), pdf-lib (MIT), ExcelJS (MIT).
