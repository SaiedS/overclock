# Overclock

**English** · [Français](README.fr.md)

> Overtime, on-call, leave and expense tracker. Local-first, mobile-first, zero backend.

Overclock is a small web app to keep track of your **overtime**, **on-call duty**, **paid leave** and **expense reports**, with the basic French labour rules built in: 25% / 50% overtime premiums, leave counted in working days, on-call allowance, net salary estimate.

- **No install, no account, no server.** It's one static web page.
- **Your data stays in your browser**, on your device (localStorage for entries, IndexedDB for files). Nothing is sent anywhere.
- **Bilingual**: French and English, switch any time with the button in the header.
- Designed for phones, works on desktop, light and dark themes.
- Ships with **fictitious demo data**: explore the app, then erase everything and enter your own.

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

### Start with your own data
On first launch the app loads a fictitious data set (employee “Camille Martin”, company “Example Ltd”).
When you're done exploring: **Settings → Data → Erase everything**, then fill in your settings (salary, start date, identity…).
You can reload the demo at any time from the same screen.

## Features

**Overtime and on-call**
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
- Enter your payslips to compare **calculated vs paid**.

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
```

Libraries loaded on demand from cdnjs: [pdf-lib](https://pdf-lib.js.org) (PDF generation), [PDF.js](https://mozilla.github.io/pdf.js/) (viewer), [ExcelJS](https://github.com/exceljs/exceljs) (Excel exports). You need a connection to generate a PDF or an Excel file.

### Translations
French is the source language of the interface. `src/i18n.js` holds the English strings: exact matches (`EN`), then patterns for sentences built with numbers or dates (`RX`, `FRAG`). To add a language, copy the `EN` block, translate the values and register it in `DICTS`. Pull requests welcome.

## License

MIT, see [LICENSE](LICENSE).
