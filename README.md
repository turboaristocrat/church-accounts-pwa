# Church Accounts Manager (PWA + Google Sheets)

A **free, reusable, bilingual (English / മലയാളം)** Income, Expense, **Budgeting**, Member Settlements & Financial Report **Progressive Web App** synced directly with **Google Sheets**.

Works for **any church, parish, or church wing** (Main Church, Youth Movement, Sunday School, Choir, Women's Fellowship, etc.). Each church gets its own **private Google Sheet & Google Drive Bill Photos folder** while sharing this exact same app URL!

- **Live App (GitHub Pages):** `https://turboaristocrat.github.io/church-accounts-pwa/` *(enable in Settings → Pages)*
- **Spreadsheet Template:** [`template/Church_Accounts.xlsx`](./template/Church_Accounts.xlsx) *(6 sheets, 663 live formulas, completely blank)*
- **Apps Script Backend:** [`google-apps-script/Code.gs`](./google-apps-script/Code.gs)

---

## Features
- **Dashboard:** Opening Balance, Total Income, Total Expense, Net Balance, Pending Reimbursements, Actual Funds in Hand (`Cash`, `GPay / UPI`, `Bank`), Fund/Program Breakdown & Charts.
- **Ledger:** Add/Edit/Delete Income & Expense, search/filter, Bill Ref, and **Camera Bill Photo Upload** straight to Google Drive.
- **Budget (Dedicated Tab):** Add/Edit/Delete budget items for any Fund/Program & Category with live **Planned vs Actual vs Variance vs % Used** progress bars synced to the `Budget` sheet.
- **Settlements:** Tracks expenses paid from members' pockets with one-tap **Mark Settled**.
- **Flexible Financial Reports:** Generate **Combined / Annual Reports** OR **Single-Event / Custom Date Reports**, with optional itemized transaction list, A4 Print/PDF layout (`BALANCED ✓` reconciliation check), **WhatsApp Summary**, **Excel CSV (UTF-8)**, and **JSON Backup/Restore**.
- **In-App Settings:** Update Church Name, Organization/Wing, Period, Opening Balances, Signatories, and **Committee PIN / View-Lock** right inside the app.
- **Offline Support & Installable:** Works on Android & iOS (*Add to Home Screen*) with an automatic offline sync outbox queue.
- **No Financial Data in GitHub:** Only the empty app UI code lives here; all real accounts stay privately in each church's own Google Sheet.

---

## 5-Minute Setup (Any Church / Organization)
1. **Create Your Google Sheet:** Download [`template/Church_Accounts.xlsx`](./template/Church_Accounts.xlsx), upload it to Google Drive, open with **Google Sheets**, and click **File → Save as Google Sheets**.
2. **Deploy Apps Script API:** In the Google Sheet, open **Extensions → Apps Script**, paste [`google-apps-script/Code.gs`](./google-apps-script/Code.gs), save, and click **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*). Copy the `.../exec` URL.
3. **Connect the App:** Open the PWA link on your phone/laptop → **Settings (⚙️)** → paste your Web App URL → tap **Connect & Sync**. Fill in your Church Name, Wing, Opening Balances, Signatories, and optional Committee PIN right inside **Settings**.
4. **Install on Phones:**
   - **Android (Chrome):** Tap **Install** (or `⋮` → *Install app*).
   - **iPhone (Safari):** Tap **Share** → *Add to Home Screen*.

---

## മലയാളം ചുരുക്ക ഗൈഡ്
1. [`template/Church_Accounts.xlsx`](./template/Church_Accounts.xlsx) ഡൗൺലോഡ് ചെയ്ത് Google Drive-ൽ അപ്‌ലോഡ് ചെയ്യുക → **Open with Google Sheets → File → Save as Google Sheets**.
2. Google Sheet-ൽ **Extensions → Apps Script** തുറന്ന് [`google-apps-script/Code.gs`](./google-apps-script/Code.gs) പേസ്റ്റ് ചെയ്ത് **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*) ചെയ്യുക. കിട്ടുന്ന `.../exec` URL കോപ്പി ചെയ്യുക.
3. ആപ്പ് തുറന്ന് **Settings (⚙️)**-ൽ ആ URL ചേർത്ത് **Connect & Sync** അമർത്തുക. **പള്ളിയുടെ പേര്, വിഭാഗം, Opening Balance, Committee PIN, ഒപ്പുവെക്കുന്നവർ** — എല്ലാം ആപ്പിൽ നിന്ന് തന്നെ സെറ്റ് ചെയ്യാം!
4. മുകളിലെ **`മല` / `EN`** ബട്ടൺ അമർത്തി മലയാളത്തിനും ഇംഗ്ലീഷിനും ഇടയിൽ മാറാം!
