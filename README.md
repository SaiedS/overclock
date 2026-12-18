# Overclock

**English** · [Français](README.fr.md)

> Overtime, on-call, leave and expense tracker. Local-first, mobile-first, zero backend.

Overclock is a small web app to keep track of your **overtime**, **on-call duty**, **time clock**, **paid leave**, **payslips** and **expense reports**, with the basic French labour rules built in: 25% / 50% overtime premiums, leave counted in working days, on-call allowance, net salary estimate.

- **No install, no account, no server.** It's one static web page.
- **Your data stays in your browser**, on your device (localStorage for entries, IndexedDB for files). Nothing is sent anywhere, unless you turn on the optional end-to-end encrypted sync.
- **Bilingual**: French and English, switch any time with the button in the header.
- Designed for phones, works on desktop, light and dark themes.
- Ships with **fictitious demo data** and a **guided tour**: explore the app, then erase everything and let the **setup assistant** walk you through your own data.

| Home | Monthly summary | Stats | Expense reports |
|---|---|---|---|
| ![Home](docs/en/home.png) | ![Summary](docs/en/summary.png) | ![Stats](docs/en/stats.png) | ![Expenses](docs/en/expenses.png) |

## Getting started

### Online with GitHub Pages
1. Fork this repository.
2. *Settings → Pages* → Source: branch `main`, folder `/ (root)`.
3. Open the address GitHub gives you, then add it to your phone's home screen (Safari: Share → “Add to Home Screen”; Chrome: ⋮ → “Add to Home screen”).

### Locally
```bash
git clone https://github.com/SaiedS/overclock.git
cd overclock
python3 -m http.server 8000
# then open http://localhost:8000
```
A small local server is more reliable than opening `index.html` directly (some browsers restrict storage on `file://`).

### On your own server (VPS, LXC container, Raspberry Pi…)
Overclock is a set of static files: any web server can run it 24/7. The server never sees your data: everything stays in each visitor's browser, so several people can use the same instance, each with their own data.

1. **DNS**: create an `A` record (and `AAAA` for IPv6) pointing `overclock.example.com` to your server's public IP. Open ports 80 and 443.
2. **Get the code**:
   ```bash
   sudo git clone https://github.com/SaiedS/overclock.git /var/www/overclock
   ```
3. **Serve it with HTTPS**, using one of the ready-made configs in [`deploy/`](deploy):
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
   - **Docker**: `docker compose -f deploy/compose.yaml up -d --build` serves the app on port 8080; put your usual HTTPS reverse proxy (Caddy, Traefik, nginx…) in front of it.
4. **Updates**: `/var/www/overclock/deploy/update.sh` pulls the latest version (`git pull`). To update automatically every night: `echo "0 4 * * * root /var/www/overclock/deploy/update.sh" | sudo tee /etc/cron.d/overclock`.
5. **Private instance (optional)**: uncomment the `basic_auth` block in the Caddyfile (generate the hash with `caddy hash-password`) or use `auth_basic` in nginx.

HTTPS matters: without it, phones may refuse to install the page on the home screen, and copying to the clipboard can be blocked.

### With a hosting provider (reachable from anywhere)
Pick where your data lives:
- **On your phone / browser** (default): any static host works and costs nothing.
- **On the service**, synced across your devices: the host also runs the small sync module included in this repository. Data is **encrypted in your browser** with your sync key before it is sent, so the host only stores an unreadable blob. Attached files (PDFs, photos) stay on the device where you added them.

| Service | Cost | Your data | Sync module |
|---|---|---|---|
| GitHub Pages | free | on the device | no |
| Netlify, Vercel | free tier | on the device | no |
| **Cloudflare Pages** | free tier | on the device **or** synced (Cloudflare KV) | `functions/api/sync.js` |
| Shared web hosting with PHP: **OVHcloud**, **Gandi**, **o2switch**, **Infomaniak**, Hostinger… | paid | on the device **or** synced (files on the host) | `api/sync.php` |
| Your own VPS (OVHcloud, Scaleway, Hetzner…) | paid | on the device **or** synced | `api/sync.php` with PHP-FPM |

#### Cloudflare Pages (free, with sync)
1. Fork this repository on GitHub.
2. In the Cloudflare dashboard, create a **Pages** project and connect it to your fork with Git. Build command: *empty*. Output directory: `/`. The `functions/` folder is picked up automatically.
3. Create a **KV namespace** (Storage → KV), then in the project settings add a **KV binding** named `OVERCLOCK` pointing to it.
4. In the project's variables, add a **secret** `SYNC_TOKENS` holding your sync key (at least 12 characters, e.g. `openssl rand -hex 24`). Several people can share the instance: separate their keys with commas, each key gets its own storage.
5. Redeploy, then add your **custom domain** in the project (if your domain uses Cloudflare DNS, the record is created for you; otherwise add the CNAME shown).
6. In the app, on each device: **Settings → Sync across devices**, address `api/sync`, your key → **Turn on sync**.

#### Shared PHP hosting (OVHcloud, Gandi, o2switch, Infomaniak…)
1. Order a web hosting plan with PHP and attach your domain to it (if the domain is with the same provider, this is usually automatic; otherwise point an `A` record to the IP the provider gives you). Turn on the free Let's Encrypt **SSL certificate** in the provider's control panel.
2. Upload the repository content to the public folder (often `www/`) with FTP/SFTP (e.g. FileZilla), or `git clone` it over SSH if your plan has SSH: `index.html`, `src/`, `api/`, `data/`.
3. Copy `api/config.example.php` to `api/config.php` and put your key(s) in it. If you can, set `data_dir` to a folder **outside** `www/`; otherwise the provided `data/.htaccess` blocks direct access on Apache hosts.
4. In the app: **Settings → Sync across devices**, address `api/sync.php`, your key → **Turn on sync**.

#### Your own VPS
Follow “On your own server” above, install `php-fpm`, uncomment the PHP line in `deploy/Caddyfile` (or the PHP block in `deploy/nginx.conf`) and create `api/config.php` as above. The Docker image serves the static app only (no sync).

**Keep your sync key safe**: it also encrypts your data. If you lose it, the copy on the server can't be read anymore (the data on your devices is unaffected).

### First launch: tutorial for new users
1. **Guided tour.** On first launch a short tutorial opens on top of the demo data (fictitious employee “Camille Martin”). Go through it, or tick **“Don't show at startup”** to hide it for good. You can open it again any time in **Settings → Help**.
2. **Erase the demo.** On the last tutorial screen (or **Settings → Data → Erase everything**), clear the demo data.
3. **Setup assistant.** It starts on its own after erasing and takes about five minutes. You can leave it and resume later from **Settings → Help**. It goes through:
   - **You and your contract**: name, company, start date, collective agreement (Syntec or other), working day length.
   - **Pay**: annual gross salary, transport reimbursement (e.g. Navigo), health insurance employee share, contribution rate, tax withholding rate.
   - **Yearly bonuses**: holiday bonus (*prime de vacances*, mandatory under the Syntec agreement), 13th month or year-end bonus, and the month they are paid.
   - **On-call**: daily allowance, weekend / holiday multiplier, your name in the on-call schedule.
   - **Payslips**: import your recent payslips as PDFs (the month and amounts are read when the format is recognised) or enter the key figures by hand: gross, overtime, on-call allowance, bonuses, transport, net paid, tax, leave balance.
   - **On-call interventions**: paste your past interventions straight from a spreadsheet (date, start, end, actual time, **counted hours**, client, description…).
4. **Reminders.** In **Settings → Time clock and reminders**, set your usual hours, turn each reminder on or off, then download the calendar file (see below).

You can reload the demo at any time from **Settings → Data**.

## Features

**Time clock**
- One-tap clock in, break, restroom break, back to work and clock out, with a live timer on Home.
- Daily history with worked time, breaks and restroom time; every event can be corrected.
- **Hours balance**: each clocked day counts worked − expected (7 h by default, half on a half day of leave, nothing on weekends and holidays). A short day puts you in the negative, a longer day makes it up.
- When a day runs longer, you choose what the extra time becomes: **overtime** (paid, leaves the balance, so a shortfall still has to be made up), **working time** (stays in the balance and makes up for shorter days) or **ignore** (not counted).
- **Overtime needs your employer's approval.** In France, overtime is only owed if your employer requested or authorised it beforehand, even implicitly. When you turn extra time into overtime, the app asks whether it was authorised; if not, it warns you, suggests counting it as working time instead, and marks it “not authorised” if you record it anyway.
- **Summary by day, week and month** in Summary → Working time, with the overall balance and the days still to settle.

![Working time](docs/en/working-time.png)

**Reminders**
- In-app reminders at the top of Home: clock in / out, on-call today, payslip to import (around the 5th working day), expenses and leave 5 days before month end, overtime or intervention in the evening.
- **Calendar file (.ics)** with native alarms, so reminders ring on your phone even when the app is closed. Each reminder type can be turned off, and your hours are configurable.

**Overtime and on-call**
- Paste on-call interventions from a spreadsheet (with or without a header row).
- Entries by time slots (several per day), editable counted duration.
- On-call interventions: status, priority, client, contact, colleague, actual time; a started hour counts as a full hour (configurable).
- Premiums computed **per calendar week** (Monday → Sunday): the first 8 hours beyond 35 h at 25%, the following ones at 50% (threshold configurable).
- Payroll month editable per entry (work done on the 31st can go on next month's summary).
- Monthly summary with a **ready-to-copy email**, **Excel / CSV / JSON** export.

**On-call allowance**
- On-call schedule (you and your colleagues), monthly calendar.
- Daily allowance with a weekend / public-holiday multiplier (French public holidays computed automatically).

**Leave**
- Full day or half day (morning / afternoon), periods.
- Counted in working days (*jours ouvrables*): a Friday counts as 2 days (Friday + Saturday), configurable; public holidays are not deducted.
- 2.5 days earned per month, reference period June → May, last year / this year balances.
- **Absence request as a PDF**, signed with your finger in the app; then attach the scan signed by your manager.

**Salary**
- Gross salary history (each salary applies from its date).
- Estimated gross and net for the month (contributions, overtime contribution relief, transport reimbursement, income tax withholding), one-off bonuses.
- Enter your payslips to compare **calculated vs paid**, including transport reimbursement, health insurance and holiday bonus.
- **Import payslips as PDFs**: the month and amounts are read automatically when the layout is recognised (tested on a common French payroll layout; other layouts may need manual entry). Payslips are kept in Docs, ready to view or download.

**Expense reports**
- Expenses per month and per category, with receipts attached (PDF or photo) or “paper receipt” ticked.
- **Printable PDF**: the report followed by all receipts; Excel file.
- Monthly reminder for a recurring subscription.

**Documents**
- All receipts, expense reports and leave requests in one place, with search and a built-in viewer.

## Calculation rules (adapt them)

The defaults follow the French Labour Code (*Code du travail*) in simple cases. Your collective agreement or company agreement may say otherwise (premium rates, on-call compensation, Sunday work, leave counting…). Check and adjust the settings.

The net salary estimate is **indicative only**: it does not replace your payslip. This app is not legal or payroll advice.

## Backup

Data is tied to the browser: if you clear its data or switch devices, it doesn't follow.
Use **Settings → Backup → Export (JSON)** regularly; importing restores your entries.
Attached files (receipts, scans) stay in the browser and are not included in the JSON export.

## Project structure

```
index.html        single page
src/styles.css    styles (automatic light / dark theme)
src/i18n.js       French / English translations
src/logic.js      calculations: premiums, public holidays, leave, allowance, net
src/demo.js       fictitious demo data
src/app.js        UI, local storage, PDFs, exports
docs/             screenshots (en/, fr/)
deploy/           Caddy, nginx, Docker configs and update script
api/sync.php      sync endpoint for PHP hosting
functions/api/    sync endpoint for Cloudflare Pages
```

Libraries loaded on demand from cdnjs: [pdf-lib](https://pdf-lib.js.org) (PDF generation), [PDF.js](https://mozilla.github.io/pdf.js/) (viewer), [ExcelJS](https://github.com/exceljs/exceljs) (Excel exports). You need a connection to generate a PDF or an Excel file.

### Reminders and notifications
A web page can't wake your phone when it's closed, so Overclock relies on your calendar: **Settings → Time clock and reminders → Download my reminders**. Open the file on your phone and add it to a dedicated “Overclock” calendar. When you change a setting, delete that calendar and import the new file. Reminders also show inside the app.

### Payslip PDF reading
PDFs are read in the browser with PDF.js; nothing is uploaded. The reader looks for labels such as *Période*, *Salaire de base*, *Heures supplémentaires 25 % / 50 %*, *Prime d'astreinte*, *Salaire brut*, *Net à payer avant impôt*, *Impôt sur le revenu prélevé à la source*, *Net payé*, *Solde* (leave). If your payroll software uses other labels, adapt `parseBulletin` in `src/app.js`, pull requests welcome.

### Translations
French is the source language of the interface. `src/i18n.js` holds the English strings: exact matches (`EN`), then patterns for sentences built with numbers or dates (`RX`, `FRAG`). To add a language, copy the `EN` block, translate the values and register it in `DICTS`. Pull requests welcome.

## License

MIT, see [LICENSE](LICENSE).
