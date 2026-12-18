# Overclock

[Français](README.md) · **English**

> Overtime, on-call, time clock, leave, payslip and expense tracker. Local-first, made for phones, encrypted when it syncs.

Overclock is a small web app to track **overtime**, **on-call duty**, **clock-in/out**, **paid leave**, **payslips** and **expense reports**, following French rules: overtime premiums from your **collective agreement** (Syntec by default), annual overtime quota, seniority leave, on-call bonus, net pay estimate.

It is built to be shared between colleagues: one instance can serve a whole team, everyone keeps their own data, and nobody (not even the server administrator) can read anyone else's.

- **No install, no account**: everything fits in one web page.
- **Your data stays in your browser**, on your device. Nothing is sent anywhere unless you turn on sync, which is **end-to-end encrypted**.
- **Secure**: strict CSP, data checked on every load, no library loaded from the Internet. See [SECURITY.md](SECURITY.md) (in French).
- **Bilingual**: French and English, switch at any time with the button at the top.
- Made for phones, works on desktop, light and dark themes.
- Ships with **fictional demo data**, a **guided tour** and a **setup assistant**.

| Home | Monthly summary | Statistics | Expenses |
|---|---|---|---|
| ![Home](docs/en/home.png) | ![Summary](docs/en/summary.png) | ![Stats](docs/en/stats.png) | ![Expenses](docs/en/expenses.png) |

## Contents
- [Getting started](#getting-started)
- [First launch](#first-launch)
- [Features](#features)
- [Collective agreement and calculation rules](#collective-agreement-and-calculation-rules)
- [Sync across devices](#sync-across-devices)
- [Security and privacy](#security-and-privacy)
- [Backup](#backup)
- [Code structure](#code-structure)

## Getting started

### Online with GitHub Pages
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

## First launch

1. **Guided tour.** On first launch, a short tutorial opens over the demo data (fictional employee "Camille Martin"). Go through it or tick **"Don't show at startup"**. Reopen it from **Settings → Help**.
2. **Clear the demo** on the last tutorial screen (or **Settings → Data → Erase everything**).
3. **Setup assistant** (about five minutes, can be resumed later):
   - **You and your contract**: name, company, start date, **collective agreement** and status (ETAM or manager), working day length.
   - **Pay**: annual gross salary, transport refund, health insurance employee share, contribution and withholding tax rates.
   - **Yearly bonuses**: holiday bonus (mandatory under Syntec), 13th month, payment month.
   - **On-call**: daily bonus, weekend / public holiday multiplier, your name in the rota.
   - **Payslips**: import PDFs (month and amounts read automatically when the layout is recognised) or type the figures.
   - **On-call interventions**: paste straight from a spreadsheet, with the **hours actually counted**.
4. **Reminders**: in **Settings → Time clock and reminders**, set your hours, toggle each reminder, then download the calendar file.

| Guided tour | Assistant: contract and agreement | Assistant: payslips |
|---|---|---|
| ![Tutorial](docs/en/tutorial.png) | ![Contract](docs/en/wizard-contract.png) | ![Payslips](docs/en/wizard-payslips.png) |

## Features

### Time clock and hours balance
- Clock in, break, restroom break, back and clock out in one tap, with a live counter on the home screen.
- Each clocked day counts **worked − expected** (7 h by default, half for a half-day of leave, nothing on weekends, public holidays and leave).
- Read the **overall balance** as *longer days* − *shorter days*. In the example below: +2 h 47 of long days, −25 min of short days, so **+2 h 22**. The two excesses to decide (+2 h and +33 min = +2 h 33) are **already included** until you choose; excesses under 15 min and shortfalls count directly.
- For each longer day, choose: **overtime** (paid, leaves the balance), **working time** (stays in the balance and makes up for shorter days) or **ignore** (not counted).
- **Daily, weekly and monthly** summary in Summary → Working time.

| Working time | Choice for a day | Overtime: employer approval |
|---|---|---|
| ![Working time](docs/en/working-time.png) | ![Choice](docs/en/day-choice.png) | ![Approval](docs/en/overtime-authorization.png) |

> **Overtime needs your employer's approval.** It is only owed if your employer requested or allowed it, even implicitly. When you turn an excess into overtime, the app asks; if not, it warns you, suggests counting it as working time instead, and marks it "not authorised" if you record it anyway.

### Reminders
- In-app reminders: clock in / out, on-call today, payslip to import (around working day 5), expenses and leave 5 days before month end, overtime or intervention in the evening.
- **Calendar file (.ics)** with native alarms: reminders ring on your phone even with the app closed. Add it to a dedicated "Overclock" calendar; after changing a setting, delete that calendar and import the new file.

<img src="docs/en/settings-reminders.png" alt="Reminder settings" width="300">

### Overtime and on-call
- Entry by time slots, editable counted duration, paste interventions from a spreadsheet.
- On-call: status, priority, client, contact, colleague, actual time; started hour counted (editable).
- Premiums computed **per calendar week** (Monday → Sunday) with your agreement's rates; **annual quota counter** with a warning at 80 % and when exceeded.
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
2. In Cloudflare, create a **Pages** project linked to your fork. Build command: *empty*. Output folder: `/`. The `functions/` folder and the `_headers` file (security headers) are picked up automatically.
3. Create a **KV namespace** (Storage → KV) and add a **KV binding** named `OVERCLOCK` to the project.
4. Add a **secret** `SYNC_TOKENS`: everyone's server IDs, comma-separated.
5. Recommended: a **WAF → Rate limiting** rule on `/api/sync` (for example 30 requests per minute per IP).
6. Redeploy, add your **custom domain**, then in the app: **Settings → Sync**, address `api/sync`, your key → **Turn on**.

#### Shared PHP hosting (OVHcloud, Gandi, o2switch, Infomaniak…)
1. Get a PHP 8 plan, attach your domain and turn on the free **SSL certificate**.
2. Upload `index.html`, `.htaccess`, `src/`, `api/` and `data/` to the public folder (often `www/`) over SFTP or `git clone`.
3. Copy `api/config.example.php` to `api/config.php` and add the server IDs. If possible, set `data_dir` **outside** `www/` (otherwise `data/.htaccess` blocks direct access).
4. In the app: address `api/sync.php`, your key → **Turn on**.

The PHP server blocks an IP for 15 minutes after 10 refused attempts.

#### Your own VPS
Follow "On your own server", install `php-fpm`, uncomment the PHP line in `deploy/Caddyfile` (or the PHP block in `deploy/nginx.conf`) and create `api/config.php` as above. The Docker image only serves the static app.

**Keep your secret key safe**: without it, the server copy cannot be read (data on your devices is not affected). Attached files (PDFs, photos) stay on the device where you added them.

## Security and privacy

Overclock was reviewed against the **OWASP Top 10**; details in [SECURITY.md](SECURITY.md). In short:

- **Injection and XSS**: every displayed text is escaped, including HTML attributes; a **strict CSP** forbids inline scripts, `eval` and external resources. Test: 542 fields filled with an XSS payload, every screen opened, nothing executed.
- **Data checked** on every load, import, sync and entry: dangerous keys (`__proto__`…) removed, dates, months, times, IDs and sizes validated, inconsistent records dropped.
- **CSV export** protected against formula injection in Excel.
- **No external dependency at runtime**: pdf.js, pdf-lib and ExcelJS ship in `src/vendor/`. pdf.js runs without `eval` (CVE-2024-4367 mitigation).
- **End-to-end encrypted sync**, HTTPS required, ID separate from the key, constant-time comparison, attempt limiting, upload size and format checked.
- **Security headers** ready for Caddy, nginx, Apache (`.htaccess`) and Cloudflare (`_headers`). Rootless Docker image.

To report a vulnerability: **Security → Report a vulnerability** on GitHub (no public issue).

## Backup

Data is tied to the browser: if you clear its data or change device without sync, it does not follow.
**Settings → Backup → Export (JSON)** regularly; importing restores your entries. Attached files are not included in the JSON export. Store exports like your payslips: they contain your salary.

## Code structure

```
index.html         single page (with its security policy)
src/styles.css     styles (automatic light / dark theme)
src/i18n.js        French / English translations
src/logic.js       calculations: agreements, premiums, public holidays, leave, bonus, net
src/demo.js        fictional demo data
src/app.js         UI, local storage, data checks, PDF, exports, sync
src/boot.js        language button
src/vendor/        pdf.js, pdf-lib, ExcelJS (and their licences)
docs/              screenshots (fr/, en/)
deploy/            Caddy, nginx, Docker, update script
api/               sync for PHP hosting
functions/api/     sync for Cloudflare Pages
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
