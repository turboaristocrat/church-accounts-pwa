/* ==========================================================================
   Church Accounts Manager — Progressive Web App (PWA)
   Reusable for ANY church, parish, or wing (Main Church, Youth Movement,
   Sunday School, Choir, Women's Fellowship, etc.).
   Default language: English | One-click Malayalam toggle (മലയാളം)
   Initial state: Completely blank (ready for real data)
   Backend: Google Sheets + Apps Script (Code.gs) with Offline Outbox Queue
   ========================================================================== */
(() => {
  'use strict';

  const STORAGE_KEY = 'church_accounts_state_v2';
  const CONFIG_KEY = 'church_accounts_config_v2';

  // -------------------------------------------------------------------------
  // Default Blank Generic Schema (matches Church_Accounts.xlsx exactly)
  // -------------------------------------------------------------------------
  const DEFAULT_FUNDS = [
    'General Fund',
    'Programs & Events',
    'Building & Maintenance',
    'Charity & Welfare'
  ];
  const DEFAULT_INC_CATS = [
    'Offertory / Collection', 'Tithe / Monthly Pledge', 'Donation',
    'Sponsorship', 'Fundraising / Event Income', 'Membership Fee',
    'Grant / Special Fund', 'Other Income'
  ];
  const DEFAULT_EXP_CATS = [
    'Programs & Events', 'Food & Refreshments', 'Prizes & Gifts',
    'Supplies & Materials', 'Decorations', 'Sound & Lighting',
    'Printing & Stationery', 'Utilities & Maintenance', 'Charity & Welfare',
    'Transport', 'Honorarium / Salaries', 'Other Expense'
  ];
  const DEFAULT_PAY_MODES = ['Cash', 'GPay / UPI', 'Bank'];

  function createEmptyState() {
    return {
      settings: {
        church_name: '',
        movement_name: 'Parish / Organization',
        report_title: 'Income & Expense Statement',
        period_from: '2026-01-01',
        period_to: '2026-12-31',
        signatory_1_role: 'Vicar / President',
        signatory_1_name: '',
        signatory_2_role: 'Secretary',
        signatory_2_name: '',
        signatory_3_role: 'Treasurer',
        signatory_3_name: '',
        opening_cash: 0,
        opening_gpay: 0,
        opening_bank: 0,
        opening_fund: 'General Fund',
        require_pin_for_view: false,
        drive_folder_id: '',
        currency_symbol: '₹',
        hasPin: false,
        canEdit: true
      },
      lists: {
        events: DEFAULT_FUNDS.slice(),
        incomeCategories: DEFAULT_INC_CATS.slice(),
        expenseCategories: DEFAULT_EXP_CATS.slice(),
        paymentModes: DEFAULT_PAY_MODES.slice(),
        members: [],
        tags: []
      },
      transactions: [],
      budgets: [],
      syncedAt: null
    };
  }

  // -------------------------------------------------------------------------
  // Bilingual Dictionary (English default + Malayalam toggle)
  // -------------------------------------------------------------------------
  const I18N = {
    en: {
      install: 'Install',
      syncNow: 'Sync Now',
      connect: 'Connect',
      connectBanner: 'Working in Local Mode. Connect your Google Sheet URL in Settings for live multi-user sync.',
      pinRequiredTitle: 'Committee PIN Required',
      pinRequiredDesc: 'Enter the Committee PIN set in Google Sheet Settings to view these accounts.',
      unlock: 'Unlock',
      navDashboard: 'Dashboard',
      navHome: 'Home',
      navTransactions: 'Ledger',
      navTransactionsShort: 'Ledger',
      navBudget: 'Funds & Budget',
      navBudgetShort: 'Funds',
      navPeople: 'Donors & Dues',
      navPeopleShort: 'Donors',
      subReimburse: 'Reimbursements (Dues)',
      subDonors: 'Donors & Contributions',
      totalDonationsLabel: 'Total Donations & Contributions',
      addDonationBtn: '+ Add Donation',
      donorsCountSuffix: 'donors',
      emptyDonors: 'No donations with donor names yet. Tap "+ Add Donation" to record one.',
      manageCats: 'Manage Categories',
      manageCatsTitle: 'Manage Categories & Funds',
      catTabExpense: 'Expense',
      catTabIncome: 'Income',
      catTabFunds: 'Funds',
      catTabTags: 'Tags',
      tagsLabel: 'Tags / Event Labels (comma separated)',
      tagsPlaceholder: 'e.g., New Year Eve, Christmas Games',
      allTags: 'All Tags',
      allCategories: 'All Categories',
      reportCategory: 'Category',
      reportTag: 'Tag / Sub-Event',
      reportFiltersBtn: 'Filters & Options',
      resetFilters: 'Reset filters',
      newCatPlaceholder: 'New category, fund, or tag name...',
      add: 'Add',
      edit: 'Edit',
      editAddShort: '+ Edit / Add',
      renameCatNote: 'Renaming automatically updates matching Transactions & Budget rows.',
      notesBreakdown: 'Notes / Item Breakdown (Optional)',
      notesBreakdownPlaceholder: 'e.g., Cups 50x2=100, Tea 20x15=300, Water 10x20=200 (toggle in Report to include/hide)',
      includeNotesOpt: 'Notes / Item Details',
      includeDonorsOpt: 'Donor List',
      reportSectionsTitle: 'Choose What to Include',
      presetMinimal: 'Simple',
      presetFull: 'Select All',
      incSummaryOpt: 'Receipts & Payments',
      incReconOpt: 'Cash / Bank Balance',
      incPendingOpt: 'Pending Dues',
      incFundsOpt: 'Fund Summary',
      incBudgetOpt: 'Budget vs Actual',
      incSigsOpt: 'Signatures',
      styleClassic: 'Classic',
      styleModern: 'Modern',
      donorsReportTitle: 'Donors & Contributors',
      contributionsWord: 'entries',
      navReport: 'Report',
      navSettings: 'Settings',
      kpiNetBalance: 'Net Balance',
      kpiTotalIncome: 'Total Income',
      kpiTotalExpense: 'Total Expense',
      kpiPending: 'Pending Reimburse',
      openingPrefix: 'Opening',
      fundsInHandPrefix: 'Funds in hand',
      entries: 'entries',
      addIncome: 'Add Income',
      addExpense: 'Add Expense',
      eventSummary: 'Fund / Program Summary',
      viewBudgets: 'Budget →',
      fundsByMode: 'Actual Funds in Hand',
      chartEventCompare: 'Income vs Expense by Fund / Program',
      chartExpCategory: 'Expense Breakdown',
      recentTx: 'Recent Transactions',
      seeAll: 'See all →',
      searchPlaceholder: 'Search description, person, bill ref...',
      allEvents: 'All Funds',
      allTypes: 'All Types',
      allStatuses: 'All Statuses',
      allModes: 'All Modes',
      income: 'Income',
      expense: 'Expense',
      settled: 'Settled',
      pending: 'Pending',
      budgetPlanner: 'Budget Planner',
      subBudgets: 'Budgets',
      subFunds: 'Funds',
      fundsOverview: 'Funds & Programs',
      manageFundsBtn: 'Manage Funds',
      backToFunds: '← All Funds',
      activeFundsLbl: 'Active Funds',
      totalFundedLbl: 'Total Funded',
      fundBalanceLbl: 'Balance Left',
      openingTag: 'Opening',
      noBudgetSet: 'No budget set',
      setBudgetBtn: '+ Set Budget',
      viewDetails: 'View details',
      emptyFundsToggle: 'Show unused funds',
      allFilter: 'All',
      transfersFilter: 'Transfers',
      fundTxEmpty: 'No transactions in this view yet.',
      catBreakdownLbl: 'Spending by Category',
      fundBudgetItemsLbl: 'Budget Items',
      viewReportBtn: 'Report ↗',
      addBudgetItem: '+ New Budget',
      allocateCash: '⇄ Allocate Cash',
      allocateTitle: 'Allocate from Cash in Hand',
      allocFrom: 'From Fund',
      allocTo: 'To Fund / Event',
      allocExplain: 'Moves funds internally without changing your total church Cash in Hand or breaking reconciliation.',
      allocConfirm: 'Allocate',
      allocatedLbl: 'Funded',
      addBudgetItemTitle: 'New Budget',
      editBudgetItemTitle: 'Edit Budget',
      kpiPlannedBudget: 'Planned Budget',
      kpiActualSpent: 'Actual Spent',
      kpiRemainingBudget: 'Left to Spend',
      kpiBudgetProgress: 'Overall Usage',
      autoMatchedNote: 'Auto-counts matching expenses',
      quickAddBudgetLbl: 'Quick add:',
      budStep1: '1. Which Fund / Program?',
      budStep2: '2. Expense Categories (pick 1 or more)',
      budStep3: '3. How much do you plan to spend? (₹)',
      budStep4: '4. Short description (Optional)',
      budModalHelp: 'Expenses in the selected Fund & Categories (or entire fund if All Categories is selected) count automatically.',
      saveBudget: 'Save Budget',
      leftWord: 'Left',
      overWord: 'Over!',
      transferOutLbl: 'Transferred out',
      transferInLbl: 'Allocated in',
      internalTransferBadge: 'Internal Transfer',
      transfersCol: 'Transfers',
      addExpenseShort: '+ Expense',
      withinBudget: 'Within Budget',
      overBudget: 'Over Budget',
      noBudgetYet: 'No budgets set yet',
      noBudgetSub: 'Tap any category chip above or click "+ New Budget" to set a spending limit.',
      budDescPlaceholder: 'e.g., Snacks for 50 people, Mic rent...',
      budgetHint: 'Add planned budgets for any Fund, Program, or Event.',
      itemsLabel: 'items',
      usedLabel: 'used',
      totalPendingReimburse: 'Total Pending Reimbursement',
      settleDesc: 'Expenses paid from members\' pockets not yet reimbursed by treasury.',
      markSettled: 'Mark Settled',
      settleTitle: 'Reimburse / Settle',
      payNowLbl: 'Amount to Pay Now (₹)',
      payHalfChip: 'Half',
      payFullChip: 'Full',
      paidViaLbl: 'Paid Via',
      settleDateLbl: 'Payment Date',
      settleNoteLbl: 'Note (Optional)',
      confirmSettleBtn: 'Confirm Payment',
      settleModePay: '💵 Pay Back',
      settleModeDonate: '🙏 Mark as Donation',
      donateCatLbl: 'Income Category',
      donateNowLbl: 'Amount to Mark as Donation (₹)',
      confirmDonateBtn: 'Record Donation',
      donateSettleHint: 'Records this amount as a Donation from the member while keeping Cash/GPay/Bank exact (₹0 change) and keeping the event expense accurate.',
      partialSettleHint: 'If you pay less than the full amount, the remaining balance automatically stays Pending so all totals stay balanced.',
      clear: 'Clear',
      spent: 'Spent',
      contributed: 'Given',
      printPdf: 'Print / Save PDF',
      copyWhatsapp: 'Copy WhatsApp Summary',
      exportCsv: 'Export CSV (Excel)',
      backupJson: 'Backup JSON',
      importJson: 'Restore JSON',
      addTransaction: 'Add Transaction',
      editTransaction: 'Edit Transaction',
      date: 'Date',
      amount: 'Amount (₹)',
      event: 'Fund / Program',
      category: 'Category',
      description: 'Description / Item',
      descPlaceholder: 'e.g., Collection, Supplies, Hall decor, Donation...',
      paidBy: 'Paid By / Received From',
      paidByPlaceholder: 'Member / Sponsor / Donor name',
      paymentMode: 'Payment Mode',
      status: 'Status',
      settledDesc: 'Settled (Paid / Received)',
      pendingDesc: 'Pending (To Reimburse)',
      billRef: 'Bill Ref / No.',
      billPhoto: 'Bill Photo (Google Drive Upload)',
      scanReceipt: '✨ Scan Receipt',
      scanningReceipt: 'Scanning bill...',
      moreOptions: '+ More details (Fund, Tags, Bill photo, Notes)',
      takeUploadPhoto: 'Snap / Choose Photo',
      notes: 'Notes (Optional)',
      txDetailsTitle: 'Transaction Details',
      close: 'Close',
      openBillPhoto: 'Open Bill Photo ↗',
      txIdLabel: 'Ref ID',
      tagsShort: 'Tags',
      notesShort: 'Notes / Item Breakdown',
      delete: 'Delete',
      cancel: 'Cancel',
      save: 'Save',
      settingsTitle: 'Settings & Google Sheets Sync',
      gsConnection: 'Google Sheets Connection',
      webAppUrl: 'Apps Script Web App URL',
      committeePin: 'Committee PIN (for Editing)',
      setNewPin: 'Set / Change Committee PIN (Saved in Sheet)',
      requirePinView: 'Require PIN to View Accounts?',
      driveFolderUrl: 'Google Drive Folder Link for Bill Photos',
      driveFolderPlaceholder: 'https://drive.google.com/drive/folders/... (blank = auto-create)',
      openFolder: 'Open Folder ↗',
      moveOldBills: '⇄ Move Old Bills Here',
      connectSync: 'Connect & Sync',
      disconnect: 'Local Only',
      orgDetails: 'Church & Report Details',
      churchName: 'Church / Parish Name',
      movementName: 'Organization / Wing',
      periodFrom: 'Period From',
      periodTo: 'Period To',
      reportTitle: 'Report Title',
      openingBalances: 'Opening Balances (₹)',
      openingFundLbl: 'Assign Opening Balance to Fund',
      modeCash: 'Cash',
      modeGpay: 'GPay / UPI',
      modeBank: 'Bank',
      signatories: 'Report Signatories',
      sig1Role: 'Role 1',
      sig1Name: 'Name 1',
      sig2Role: 'Role 2',
      sig2Name: 'Name 2',
      sig3Role: 'Role 3',
      sig3Name: 'Name 3',
      clearLocal: 'Clear Local Data',
      saveSettings: 'Save Settings',
      enterCommitteePin: 'Enter Committee PIN',
      editPinNote: 'Editing requires the Committee PIN configured in Google Sheet Settings.',
      verify: 'Verify',
      local: 'Local',
      live: 'Live',
      offline: 'Offline',
      syncing: 'Syncing...',
      emptyTxTitle: 'No transactions yet',
      emptyTxSub: 'Tap "+ Add Income" or "− Add Expense" to enter your first entry or bill.',
      emptyChart: 'Add transactions to see charts here.',
      emptySettle: 'No member expenses recorded yet.',
      emptyFunds: 'No active funds yet. Add an income, expense, or budget to see summaries here.',
      net: 'Net',
      bal: 'Balance',
      estBudget: 'Budget',
      actual: 'Actual',
      variance: 'Variance',
      planItem: 'Item / Plan',
      total: 'TOTAL',
      receipts: 'Receipts (Income & Opening)',
      payments: 'Payments (Expenses & Closing)',
      openingBal: 'Opening Balance',
      incByCat: 'Income by Category',
      expByCat: 'Expenses by Category',
      closingNet: 'Closing Net Balance (Accrual)',
      totReceipts: 'Total Receipts',
      totPayments: 'Total Payments & Closing',
      reconTitle: 'Funds & Reconciliation Check',
      lessPending: 'Less: Pending Member Reimbursements',
      netAfterReimb: 'Net Closing Balance (After Reimbursements)',
      balanced: 'BALANCED ✓',
      checkDiff: 'CHECK DIFF',
      pendingDuesList: 'Pending Member Reimbursements',
      viewBill: 'Bill',
      reportScope: 'Fund / Program',
      datePreset: 'Date Range',
      presetAll: 'All Dates',
      presetPeriod: 'Settings Period',
      presetThisYear: 'This Year',
      presetThisMonth: 'This Month',
      presetCustom: 'Custom Range',
      includeTxList: 'Transactions List',
      allFundsCombined: 'All Funds (Combined)',
      itemizedTxTitle: 'Itemized Transactions',
      eventBudgetTitle: 'Budget vs Actual',
      confirmDelete: 'Delete this transaction?',
      confirmDeleteBudget: 'Delete this budget item?',
      confirmClear: 'Clear ALL local data on this device? (Does not delete Google Sheet data.)',
      saved: 'Saved!',
      deleted: 'Deleted',
      synced: 'Synced with Google Sheet!',
      copiedWa: 'WhatsApp summary copied!',
      queuedOffline: 'Saved offline — will sync when online.',
      outboxMsg: 'pending change(s) waiting to sync to Google Sheet.',
      accountsSub: 'Accounts Manager',
      langBtn: 'മല'
    },
    ml: {
      install: 'ഇൻസ്റ്റാൾ',
      syncNow: 'സിങ്ക് ചെയ്യുക',
      connect: 'കണക്ട്',
      connectBanner: 'ഇപ്പോൾ ലോക്കൽ മോഡിലാണ്. എല്ലാവർക്കും ലൈവായി കാണാൻ Settings-ൽ Google Sheet ലിങ്ക് ചേർക്കുക.',
      pinRequiredTitle: 'കമ്മിറ്റി PIN ആവശ്യമാണ്',
      pinRequiredDesc: 'കണക്കുകൾ കാണാൻ Google Sheet Settings-ൽ വെച്ചിട്ടുള്ള കമ്മിറ്റി PIN നൽകുക.',
      unlock: 'തുറക്കുക',
      navDashboard: 'ഡാഷ്‌ബോർഡ്',
      navHome: 'ഹോം',
      navTransactions: 'വരവ്-ചെലവ്',
      navTransactionsShort: 'ലെഡ്ജർ',
      navBudget: 'ഫണ്ട്സ് & ബജറ്റ്',
      navBudgetShort: 'ഫണ്ടുകൾ',
      navPeople: 'ദാതാക്കളും ബാക്കിയും',
      navPeopleShort: 'ദാതാക്കൾ',
      subReimburse: 'തിരികെ നൽകാൻ',
      subDonors: 'സംഭാവനകളും ദാതാക്കളും',
      totalDonationsLabel: 'ആകെ സംഭാവനകൾ & നൽകിയ തുക',
      addDonationBtn: '+ സംഭാവന ചേർക്കുക',
      donorsCountSuffix: 'ദാതാക്കൾ',
      emptyDonors: 'പേര് സഹിതമുള്ള സംഭാവനകളൊന്നും ഇതുവരെ ചേർത്തിട്ടില്ല. "+ സംഭാവന ചേർക്കുക" അമർത്തുക.',
      manageCats: 'കാറ്റഗറി മാനേജ്',
      manageCatsTitle: 'കാറ്റഗറികളും ഫണ്ടുകളും മാനേജ് ചെയ്യുക',
      catTabExpense: 'ചെലവ്',
      catTabIncome: 'വരവ്',
      catTabFunds: 'ഫണ്ടുകൾ',
      catTabTags: 'ടാഗുകൾ',
      tagsLabel: 'ടാഗുകൾ / ഇവന്റ് ലേബലുകൾ (കോമ ഇട്ട് എഴുതാം)',
      tagsPlaceholder: 'ഉദാ: New Year Eve, Christmas Games',
      allTags: 'എല്ലാ ടാഗുകളും',
      allCategories: 'എല്ലാ കാറ്റഗറികളും',
      reportCategory: 'കാറ്റഗറി',
      reportTag: 'ടാഗ് / സബ്-ഇവന്റ്',
      reportFiltersBtn: 'ഫിൽറ്ററുകളും ഓപ്ഷനുകളും',
      resetFilters: 'ഫിൽറ്റർ മാറ്റുക',
      newCatPlaceholder: 'പുതിയ കാറ്റഗറി, ഫണ്ട്, അല്ലെങ്കിൽ ടാഗ് പേര്...',
      add: 'ചേർക്കുക',
      edit: 'മാറ്റുക',
      editAddShort: '+ മാറ്റുക / ചേർക്കുക',
      renameCatNote: 'പേര് മാറ്റിയാൽ Matching വരവ്-ചെലവ് & ബജറ്റ് വരികളും തനിയെ മാറും.',
      notesBreakdown: 'കുറിപ്പുകൾ / വിശദാംശങ്ങൾ (ഐച്ഛികം)',
      notesBreakdownPlaceholder: 'ഉദാ: കപ്പ് 50x2=100, ചായ 20x15=300, വെള്ളം 10x20=200 (റിപ്പോർട്ടിൽ കാണിക്കണോ വേണ്ടയോ എന്ന് തിരഞ്ഞെടുക്കാം)',
      includeNotesOpt: 'നോട്ട് / ഐറ്റം വിവരങ്ങൾ',
      includeDonorsOpt: 'ദാതാക്കളുടെ ലിസ്റ്റ്',
      reportSectionsTitle: 'റിപ്പോർട്ടിൽ എന്തൊക്കെ വേണം?',
      presetMinimal: 'ലളിതം',
      presetFull: 'എല്ലാം',
      incSummaryOpt: 'വരവ്-ചെലവ് സംഗ്രഹം',
      incReconOpt: 'കയ്യിലുള്ള ബാലൻസ്',
      incPendingOpt: 'കൊടുക്കാനുള്ള ബാക്കി',
      incFundsOpt: 'ഫണ്ട് സംഗ്രഹം',
      incBudgetOpt: 'ബജറ്റ് vs ചെലവ്',
      incSigsOpt: 'ഒപ്പുകൾ',
      styleClassic: 'ക്ലാസിക്',
      styleModern: 'മോഡേൺ',
      donorsReportTitle: 'സംഭാവന നൽകിയവരുടെ പട്ടിക',
      contributionsWord: 'തവണ',
      navReport: 'റിപ്പോർട്ട്',
      navSettings: 'സെറ്റിംഗ്സ്',
      kpiNetBalance: 'നീക്കിയിരിപ്പ്',
      kpiTotalIncome: 'ആകെ വരവ്',
      kpiTotalExpense: 'ആകെ ചെലവ്',
      kpiPending: 'തിരികെ കൊടുക്കാനുള്ളത്',
      openingPrefix: 'തുടക്ക ബാലൻസ്',
      fundsInHandPrefix: 'കയ്യിലുള്ള ആകെ തുക',
      entries: 'എൻട്രികൾ',
      addIncome: 'വരവ് ചേർക്കുക',
      addExpense: 'ചെലവ് ചേർക്കുക',
      eventSummary: 'ഫണ്ട് / പ്രോഗ്രാം സംഗ്രഹം',
      viewBudgets: 'ബജറ്റ് →',
      fundsByMode: 'കയ്യിലുള്ള തുക (മോഡ് അനുസരിച്ച്)',
      chartEventCompare: 'ഫണ്ട് അനുസരിച്ച് വരവ് vs ചെലവ്',
      chartExpCategory: 'ചെലവുകളുടെ വിഭജനം',
      recentTx: 'സമീപകാല ഇടപാടുകൾ',
      seeAll: 'എല്ലാം കാണുക →',
      searchPlaceholder: 'വിവരം, പേര്, ബിൽ തിരയുക...',
      allEvents: 'എല്ലാ ഫണ്ടുകളും',
      allTypes: 'വരവ് & ചെലവ്',
      allStatuses: 'എല്ലാ സ്റ്റാറ്റസും',
      allModes: 'എല്ലാ രീതികളും',
      income: 'വരവ്',
      expense: 'ചെലവ്',
      settled: 'തീർത്തു',
      pending: 'ബാക്കിയുണ്ട്',
      budgetPlanner: 'ബജറ്റ് പ്ലാനർ',
      subBudgets: 'ബജറ്റുകൾ',
      subFunds: 'ഫണ്ടുകൾ',
      fundsOverview: 'ഫണ്ടുകൾ & പ്രോഗ്രാമുകൾ',
      manageFundsBtn: 'ഫണ്ടുകൾ നിയന്ത്രിക്കുക',
      backToFunds: '← എല്ലാ ഫണ്ടുകളും',
      activeFundsLbl: 'സജീവ ഫണ്ടുകൾ',
      totalFundedLbl: 'ആകെ ഫണ്ട്',
      fundBalanceLbl: 'ബാക്കിയുള്ള തുക',
      openingTag: 'ഓപ്പണിംഗ്',
      noBudgetSet: 'ബജറ്റ് സെറ്റ് ചെയ്തിട്ടില്ല',
      setBudgetBtn: '+ ബജറ്റ് ഇടുക',
      viewDetails: 'വിവരങ്ങൾ കാണുക',
      emptyFundsToggle: 'ഉപയോഗിക്കാത്ത ഫണ്ടുകൾ കാണിക്കുക',
      allFilter: 'എല്ലാം',
      transfersFilter: 'ട്രാൻസ്ഫറുകൾ',
      fundTxEmpty: 'ഇടപാടുകൾ ഒന്നുമില്ല.',
      catBreakdownLbl: 'കാറ്റഗറി തിരിച്ചുള്ള ചെലവ്',
      fundBudgetItemsLbl: 'ബജറ്റ് ഐറ്റങ്ങൾ',
      viewReportBtn: 'റിപ്പോർട്ട് ↗',
      addBudgetItem: '+ പുതിയ ബജറ്റ്',
      allocateCash: '⇄ ക്യാഷ് മാറ്റുക',
      allocateTitle: 'കയ്യിലുള്ള ഫണ്ടിൽ നിന്ന് തുക മാറ്റുക',
      allocFrom: 'ഏത് ഫണ്ടിൽ നിന്ന്',
      allocTo: 'ഏത് ഫണ്ട് / ഇവന്റിലേക്ക്',
      allocExplain: 'മൊത്തം കയ്യിലുള്ള തുക മാറാതെ തന്നെ ഒരു ഇവന്റിന്റെ ബജറ്റിലേക്ക് തുക മാറ്റാം (Balanced ✓).',
      allocConfirm: 'തുക മാറ്റുക',
      allocatedLbl: 'ലഭിച്ച ഫണ്ട്',
      addBudgetItemTitle: 'പുതിയ ബജറ്റ്',
      editBudgetItemTitle: 'ബജറ്റ് മാറ്റുക',
      kpiPlannedBudget: 'ആകെ ബജറ്റ്',
      kpiActualSpent: 'ചെലവഴിച്ചത്',
      kpiRemainingBudget: 'ഇനി ബാക്കിയുള്ളത്',
      kpiBudgetProgress: 'മൊത്തം ഉപയോഗം',
      autoMatchedNote: 'ചെലവുകൾ തനിയെ എണ്ണും',
      quickAddBudgetLbl: 'വേഗം ചേർക്കാൻ:',
      budStep1: '1. ഏത് ഫണ്ട് / പ്രോഗ്രാം?',
      budStep2: '2. ചെലവ് കാറ്റഗറികൾ (ഒന്നോ അതിലധികമോ തിരഞ്ഞെടുക്കാം)',
      budStep3: '3. എത്ര രൂപ ചെലവാക്കാൻ ഉദ്ദേശിക്കുന്നു? (₹)',
      budStep4: '4. ചെറിയ വിവരണം (ഐച്ഛികം)',
      budModalHelp: 'തിരഞ്ഞെടുത്ത ഫണ്ടിലെയും കാറ്റഗറികളിലെയും (അല്ലെങ്കിൽ എല്ലാ കാറ്റഗറികളും) ചെലവുകൾ തനിയെ ഈ ബജറ്റിൽ എണ്ണും.',
      saveBudget: 'ബജറ്റ് സേവ് ചെയ്യുക',
      leftWord: 'ബാക്കി',
      overWord: 'കൂടുതൽ!',
      transferOutLbl: 'മാറ്റിയത്',
      transferInLbl: 'ലഭിച്ചത്',
      internalTransferBadge: 'ഇന്റേണൽ ട്രാൻസ്ഫർ',
      transfersCol: 'ട്രാൻസ്ഫർ',
      addExpenseShort: '+ ചെലവ്',
      withinBudget: 'ബജറ്റിനുള്ളിൽ',
      overBudget: 'ബജറ്റിനേക്കാൾ കൂടുതൽ',
      noBudgetYet: 'ഇതുവരെ ബജറ്റ് വെച്ചിട്ടില്ല',
      noBudgetSub: 'മുകളിലുള്ള ഏതെങ്കിലും കാറ്റഗറി ചിപ്പിലോ "+ പുതിയ ബജറ്റ്" ബട്ടണിലോ അമർത്തി തുടങ്ങാം.',
      budDescPlaceholder: 'ഉദാ: 50 പേർക്ക് ചായ, മൈക്ക് വാടക...',
      budgetHint: 'ഏത് ഫണ്ടിനും പ്രോഗ്രാമിനും ബജറ്റ് ചേർക്കാം.',
      itemsLabel: 'ഇനങ്ങൾ',
      usedLabel: 'ഉപയോഗിച്ചു',
      totalPendingReimburse: 'തിരികെ കൊടുക്കാനുള്ള ആകെ തുക',
      settleDesc: 'അംഗങ്ങൾ സ്വന്തം കയ്യിൽ നിന്ന് മുടക്കിയിട്ട് ട്രഷററിൽ നിന്ന് ഇനിയും തിരികെ കിട്ടാനുള്ള ചെലവുകൾ.',
      markSettled: 'തീർത്തു എന്നാക്കുക',
      settleTitle: 'തുക തിരികെ നൽകുക (Settle)',
      payNowLbl: 'ഇപ്പോൾ കൊടുക്കുന്ന തുക (₹)',
      payHalfChip: 'പകുതി',
      payFullChip: 'മുഴുവൻ',
      paidViaLbl: 'നൽകിയ രീതി',
      settleDateLbl: 'നൽകിയ തീയതി',
      settleNoteLbl: 'കുറിപ്പ് (ഐച്ഛികം)',
      confirmSettleBtn: 'പേയ്‌മെന്റ് ഉറപ്പാക്കുക',
      settleModePay: '💵 തിരികെ നൽകുക',
      settleModeDonate: '🙏 സംഭാവനയാക്കുക',
      donateCatLbl: 'ഇൻകം കാറ്റഗറി',
      donateNowLbl: 'സംഭാവനയായി മാറ്റേണ്ട തുക (₹)',
      confirmDonateBtn: 'സംഭാവന രേഖപ്പെടുത്തുക',
      donateSettleHint: 'ഈ തുക അംഗത്തിന്റെ സംഭാവനയായി (Donation) Donors ലിസ്റ്റിൽ ചേർക്കും — കയ്യിലുള്ള Cash/GPay മാറില്ല (₹0), ഇവന്റിന്റെ ചെലവും കൃത്യമായി നിലനിൽക്കും.',
      partialSettleHint: 'ഭാഗികമായി നൽകിയാൽ ബാക്കി തുക തനിയെ Pending ആയി തുടരും — എല്ലാ കണക്കുകളും കൃത്യമായി ടാലി ആയിരിക്കും.',
      clear: 'ക്ലിയർ',
      spent: 'ചെലവഴിച്ചത്',
      contributed: 'നൽകിയത്',
      printPdf: 'പ്രിന്റ് / PDF സേവ്',
      copyWhatsapp: 'WhatsApp സമ്മറി കോപ്പി',
      exportCsv: 'Excel CSV എക്‌സ്‌പോർട്ട്',
      backupJson: 'ബാക്കപ്പ് JSON',
      importJson: 'റീസ്റ്റോർ JSON',
      addTransaction: 'പുതിയ എൻട്രി ചേർക്കുക',
      editTransaction: 'എൻട്രി എഡിറ്റ് ചെയ്യുക',
      date: 'തീയതി',
      amount: 'തുക (₹)',
      event: 'ഫണ്ട് / പ്രോഗ്രാം',
      category: 'കാറ്റഗറി',
      description: 'വിവരണം / സാധനം',
      descPlaceholder: 'ഉദാ: സ്തോത്രകാഴ്ച, സാമഗ്രികൾ, ഭക്ഷണം, സംഭാവന...',
      paidBy: 'മുടക്കിയത് / തന്നത്',
      paidByPlaceholder: 'അംഗം / സ്പോൺസർ / ദാതാവിന്റെ പേര്',
      paymentMode: 'പേയ്‌മെന്റ് രീതി',
      status: 'സ്റ്റാറ്റസ്',
      settledDesc: 'തീർത്തു (Paid / Received)',
      pendingDesc: 'ബാക്കിയുണ്ട് (തിരികെ കൊടുക്കണം)',
      billRef: 'ബിൽ നമ്പർ / റഫറൻസ്',
      billPhoto: 'ബിൽ ഫോട്ടോ (Google Drive)',
      scanReceipt: '✨ ബിൽ സ്കാൻ ചെയ്യുക',
      scanningReceipt: 'ബിൽ വായിക്കുന്നു...',
      moreOptions: '+ കൂടുതൽ വിവരങ്ങൾ (ഫണ്ട്, ടാഗ്, ബിൽ, നോട്ട്)',
      takeUploadPhoto: 'ഫോട്ടോ എടുക്കാം / തിരഞ്ഞെടുക്കാം',
      notes: 'കുറിപ്പുകൾ (ഐച്ഛികം)',
      txDetailsTitle: 'ഇടപാട് വിവരങ്ങൾ',
      close: 'അടയ്ക്കുക',
      openBillPhoto: 'ബിൽ ഫോട്ടോ തുറക്കുക ↗',
      txIdLabel: 'റഫറൻസ് ID',
      tagsShort: 'ടാഗുകൾ',
      notesShort: 'കുറിപ്പുകൾ / വിശദാംശങ്ങൾ',
      delete: 'ഡിലീറ്റ്',
      cancel: 'റദ്ദാക്കുക',
      save: 'സേവ് ചെയ്യുക',
      settingsTitle: 'സെറ്റിംഗ്സ് & Google Sheets സിങ്ക്',
      gsConnection: 'Google Sheets കണക്ഷൻ',
      webAppUrl: 'Apps Script Web App URL',
      committeePin: 'കമ്മിറ്റി PIN (എഡിറ്റ് ചെയ്യാൻ)',
      setNewPin: 'കമ്മിറ്റി PIN മാറ്റാൻ / സെറ്റ് ചെയ്യാൻ',
      requirePinView: 'കണക്കുകൾ കാണാനും PIN വേണോ?',
      driveFolderUrl: 'ബിൽ ഫോട്ടോകൾ സേവ് ചെയ്യാനുള്ള Google Drive ഫോൾഡർ ലിങ്ക്',
      driveFolderPlaceholder: 'https://drive.google.com/drive/folders/... (ഒഴിച്ചിട്ടാൽ തനിയെ ഉണ്ടാക്കും)',
      openFolder: 'ഫോൾഡർ തുറക്കുക ↗',
      moveOldBills: '⇄ പഴയ ബില്ലുകൾ മാറ്റുക',
      connectSync: 'കണക്ട് & സിങ്ക്',
      disconnect: 'ലോക്കൽ മാത്രം',
      orgDetails: 'പള്ളി & റിപ്പോർട്ട് വിവരങ്ങൾ',
      churchName: 'പള്ളിയുടെ / ഇടവകയുടെ പേര്',
      movementName: 'വിഭാഗം / സംഘടന (Wing)',
      periodFrom: 'തീയതി മുതൽ',
      periodTo: 'തീയതി വരെ',
      reportTitle: 'റിപ്പോർട്ട് തലക്കെട്ട്',
      openingBalances: 'തുടക്ക ബാലൻസ് (₹)',
      openingFundLbl: 'തുടക്ക ബാലൻസ് ഏത് ഫണ്ടിന്റെയാണ്?',
      modeCash: 'ക്യാഷ്',
      modeGpay: 'GPay / UPI',
      modeBank: 'ബാങ്ക്',
      signatories: 'ഒപ്പുവെക്കുന്നവർ',
      sig1Role: 'സ്ഥാനം 1',
      sig1Name: 'പേര് 1',
      sig2Role: 'സ്ഥാനം 2',
      sig2Name: 'പേര് 2',
      sig3Role: 'സ്ഥാനം 3',
      sig3Name: 'പേര് 3',
      clearLocal: 'ലോക്കൽ ഡേറ്റ കളയുക',
      saveSettings: 'സെറ്റിംഗ്സ് സേവ്',
      enterCommitteePin: 'കമ്മിറ്റി PIN നൽകുക',
      editPinNote: 'എഡിറ്റ് ചെയ്യാൻ Google Sheet Settings-ലെ കമ്മിറ്റി PIN നൽകുക.',
      verify: 'പരിശോധിക്കുക',
      local: 'ലോക്കൽ',
      live: 'ലൈവ്',
      offline: 'ഓഫ്‌ലൈൻ',
      syncing: 'സിങ്ക്...',
      emptyTxTitle: 'കണക്കുകൾ ഒന്നും ചേർത്തിട്ടില്ല',
      emptyTxSub: 'ആദ്യത്തെ എൻട്രിയോ ബില്ലോ ചേർക്കാൻ "+ വരവ് ചേർക്കുക" അല്ലെങ്കിൽ "− ചെലവ് ചേർക്കുക" അമർത്തുക.',
      emptyChart: 'ചാർട്ട് കാണാൻ കുറച്ച് എൻട്രികൾ ചേർക്കുക.',
      emptySettle: 'ഇതുവരെ അംഗങ്ങളുടെ ചെലവുകൾ ചേർത്തിട്ടില്ല.',
      emptyFunds: 'ഇതുവരെ വരവോ ചെലവോ ബജറ്റോ ഉള്ള ഫണ്ടുകളില്ല.',
      net: 'ബാക്കി',
      bal: 'നീക്കിയിരിപ്പ്',
      estBudget: 'ബജറ്റ്',
      actual: 'ശരിക്കുള്ളത്',
      variance: 'വ്യത്യാസം',
      planItem: 'വിവരം / പ്ലാൻ',
      total: 'ആകെ',
      receipts: 'വരവുകൾ (Receipts & Opening)',
      payments: 'ചെലവുകളും ബാക്കിയും (Payments)',
      openingBal: 'തുടക്ക ബാലൻസ്',
      incByCat: 'വരവുകൾ (കാറ്റഗറി അനുസരിച്ച്)',
      expByCat: 'ചെലവുകൾ (കാറ്റഗറി അനുസരിച്ച്)',
      closingNet: 'നീക്കിയിരിപ്പ് (Closing Net Balance)',
      totReceipts: 'ആകെ വരവുകൾ',
      totPayments: 'ആകെ ചെലവും നീക്കിയിരിപ്പും',
      reconTitle: 'ഫണ്ട് & റീകൺസിലിയേഷൻ പരിശോധന',
      lessPending: 'കുറയ്ക്കേണ്ടത്: തിരികെ കൊടുക്കാനുള്ള തുക',
      netAfterReimb: 'യഥാർത്ഥ നീക്കിയിരിപ്പ്',
      balanced: 'ശരിയാണ് ✓',
      checkDiff: 'വ്യത്യാസമുണ്ട്',
      pendingDuesList: 'തിരികെ കൊടുക്കാനുള്ളവരുടെ ലിസ്റ്റ്',
      viewBill: 'ബിൽ',
      reportScope: 'ഫണ്ട് / പ്രോഗ്രാം',
      datePreset: 'തീയതി പരിധി',
      presetAll: 'എല്ലാ തീയതികളും',
      presetPeriod: 'Settings കാലയളവ്',
      presetThisYear: 'ഈ വർഷം',
      presetThisMonth: 'ഈ മാസം',
      presetCustom: 'തീയതി തിരഞ്ഞെടുക്കാം',
      includeTxList: 'ഇടപാടുകളുടെ ലിസ്റ്റ്',
      allFundsCombined: 'എല്ലാ ഫണ്ടുകളും (മൊത്തം / വാർഷികം)',
      itemizedTxTitle: 'വിശദമായ വരവ്-ചെലവ് പട്ടിക',
      eventBudgetTitle: 'ബജറ്റ് vs ശരിക്കുള്ള ചെലവ്',
      confirmDelete: 'ഈ എൻട്രി ഡിലീറ്റ് ചെയ്യണോ?',
      confirmDeleteBudget: 'ഈ ബജറ്റ് ഇനം ഡിലീറ്റ് ചെയ്യണോ?',
      confirmClear: 'ഈ ഫോണിലെ ലോക്കൽ ഡേറ്റ മുഴുവൻ കളയണോ? (Google Sheet-ലെ ഡേറ്റ പോകില്ല.)',
      saved: 'സേവ് ചെയ്തു!',
      deleted: 'ഡിലീറ്റ് ചെയ്തു',
      synced: 'Google Sheet-മായി സിങ്ക് ചെയ്തു!',
      copiedWa: 'WhatsApp സമ്മറി കോപ്പി ചെയ്തു!',
      queuedOffline: 'ഓഫ്‌ലൈനിൽ സേവ് ചെയ്തു — നെറ്റ് കിട്ടുമ്പോൾ സിങ്ക് ആകും.',
      outboxMsg: 'മാറ്റങ്ങൾ Google Sheet-ലേക്ക് സിങ്ക് ചെയ്യാൻ ബാക്കിയുണ്ട്.',
      accountsSub: 'വരവ്-ചെലവ് കണക്കുകൾ',
      langBtn: 'EN'
    }
  };

  const TERM_ML = {
    'General Fund': 'പൊതു ഫണ്ട്',
    'Programs & Events': 'പ്രോഗ്രാമുകളും ഇവന്റുകളും',
    'Building & Maintenance': 'കെട്ടിടം & അറ്റകുറ്റപ്പണി',
    'Charity & Welfare': 'സേവനം & ജീവകാരുണ്യം',
    'Offertory / Collection': 'സ്തോത്രകാഴ്ച / പിരിവ്',
    'Tithe / Monthly Pledge': 'ദശാംശം / മാസവരി',
    'Donation': 'സംഭാവന',
    'Sponsorship': 'സ്പോൺസർഷിപ്പ്',
    'Fundraising / Event Income': 'ഫണ്ട്‌റൈസിംഗ് / ഇവന്റ് വരവ്',
    'Membership Fee': 'അംഗത്വ ഫീസ്',
    'Grant / Special Fund': 'ഗ്രാന്റ് / പ്രത്യേക ഫണ്ട്',
    'Other Income': 'മറ്റ് വരവുകൾ',
    'Food & Refreshments': 'ഭക്ഷണം & ലഘുഭക്ഷണം',
    'Prizes & Gifts': 'സമ്മാനങ്ങൾ',
    'Supplies & Materials': 'സാമഗ്രികൾ & സാധനങ്ങൾ',
    'Decorations': 'ഡെക്കറേഷൻ',
    'Sound & Lighting': 'സൗണ്ട് & ലൈറ്റ്',
    'Printing & Stationery': 'പ്രിന്റിംഗ് & സ്റ്റേഷനറി',
    'Utilities & Maintenance': 'വൈദ്യുതി / വെള്ളം / മെയിന്റനൻസ്',
    'Transport': 'യാത്ര / ഡെലിവറി',
    'Honorarium / Salaries': 'ശമ്പളം / ഓണറേറിയം',
    'Other Expense': 'മറ്റ് ചെലവുകൾ',
    'Cash': 'ക്യാഷ്',
    'GPay / UPI': 'GPay / UPI',
    'Bank': 'ബാങ്ക്',
    'Settled': 'തീർത്തു',
    'Pending': 'ബാക്കിയുണ്ട്',
    'Income': 'വരവ്',
    'Expense': 'ചെലവ്'
  };

  // -------------------------------------------------------------------------
  // State & Config
  // -------------------------------------------------------------------------
  let config = loadConfig();
  let state = loadState();
  let activeTab = 'dashboard';
  let currentTxType = 'Expense';
  let activeCatListType = 'expenseCategory';
  let pendingPhotoFile = null;
  let activeDetailTxId = '';
  let activeBudgetSubTab = 'funds';
  let activeFundDetailName = '';
  let fundDetailFilter = 'all';
  let settleContext = null;
  let settleKind = 'pay';
  let duesFilter = 'all';
  let budSelectedCats = [];
  let budAllCatsMode = false;
  let scanOnPick = false;
  let pinPromptCallback = null;
  let deferredInstallPrompt = null;
  let toastTimer = null;

  function loadConfig() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
      return {
        scriptUrl: parsed.scriptUrl || '',
        syncedUrl: parsed.syncedUrl || '',
        pin: parsed.pin || '',
        lang: parsed.lang === 'ml' ? 'ml' : 'en',
        outbox: Array.isArray(parsed.outbox) ? parsed.outbox : []
      };
    } catch {
      return { scriptUrl: '', syncedUrl: '', pin: '', lang: 'en', outbox: [] };
    }
  }
  function saveConfig() { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createEmptyState();
      const parsed = JSON.parse(raw);
      const base = createEmptyState();
      return {
        settings: { ...base.settings, ...(parsed.settings || {}) },
        lists: { ...base.lists, ...(parsed.lists || {}) },
        transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
        syncedAt: parsed.syncedAt || null
      };
    } catch {
      return createEmptyState();
    }
  }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  // -------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const t = (key) => (I18N[config.lang] && I18N[config.lang][key]) || I18N.en[key] || key;
  const term = (val) => (config.lang === 'ml' && TERM_ML[val]) ? TERM_ML[val] : (val || '');
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
  const sym = () => (state.settings && state.settings.currency_symbol) || '₹';

  function fmt(val) {
    const n = num(val);
    const abs = Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? '-' : '') + sym() + abs;
  }

  function todayIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function showToast(msg, ms = 2600) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
  }

  function nextId(prefix, arr, padLen) {
    let max = 0;
    for (const item of arr) {
      const m = String(item.id || '').match(/(\d+)$/);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
    return prefix + String(max + 1).padStart(padLen, '0');
  }

  function ensureListItem(arr, val) {
    const v = String(val || '').trim();
    if (v && !arr.some((x) => x.toLowerCase() === v.toLowerCase())) arr.push(v);
  }

  function stripClientTag(notes) {
    return String(notes || '').replace(/\s*\[cid:[^\]]+\]/g, '').trim();
  }

  // Textbook Fund Accounting: Internal Fund Allocations are transfers, NOT real church Income/Expense!
  function isTransferTx(tx) {
    return String(tx && tx.category || '').trim() === 'Fund Allocation';
  }

  const ALL_CATS_TOKEN = 'All Categories';
  function splitBudgetCats(raw) {
    const s = String(raw || '').trim();
    if (!s) return [];
    if (s.toLowerCase() === ALL_CATS_TOKEN.toLowerCase()) return [ALL_CATS_TOKEN];
    const out = [];
    const seen = new Set();
    for (const part of s.split(',')) {
      const c = part.trim();
      if (c && !seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); out.push(c); }
    }
    return out;
  }

  function isAllCatsBudget(b) {
    const cats = splitBudgetCats(b && b.category);
    return cats.length === 1 && cats[0].toLowerCase() === ALL_CATS_TOKEN.toLowerCase();
  }

  function budgetMatchesTx(b, tx) {
    if (!b || !tx || isTransferTx(tx) || tx.type !== 'Expense') return false;
    const norm = (v) => String(v || '').trim().toLowerCase();
    if (norm(tx.event || 'General Fund') !== norm(b.event || 'General Fund')) return false;
    if (isAllCatsBudget(b)) return true;
    const cats = splitBudgetCats(b.category).map(norm);
    return cats.includes(norm(tx.category));
  }

  function formatBudgetCatsLabel(raw) {
    const cats = splitBudgetCats(raw);
    if (!cats.length) return '—';
    if (cats.length === 1 && cats[0].toLowerCase() === ALL_CATS_TOKEN.toLowerCase()) {
      return config.lang === 'ml' ? 'എല്ലാ കാറ്റഗറികളും (All Categories)' : 'All Categories';
    }
    return cats.map(term).join(', ');
  }

  function splitTags(raw) {
    const out = [];
    const seen = new Set();
    for (const part of String(raw || '').split(',')) {
      const clean = part.trim().replace(/^#+/, '');
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        out.push(clean);
      }
    }
    return out;
  }

  function allKnownTags() {
    const out = [];
    const seen = new Set();
    const add = (tName) => {
      const c = String(tName || '').trim().replace(/^#+/, '');
      if (c && !seen.has(c.toLowerCase())) { seen.add(c.toLowerCase()); out.push(c); }
    };
    (state.lists.tags || []).forEach(add);
    state.transactions.forEach((tx) => splitTags(tx.tags).forEach(add));
    return out.sort((a, b) => a.localeCompare(b));
  }

  function allKnownCategories() {
    const out = [];
    const seen = new Set();
    [...state.lists.incomeCategories, ...state.lists.expenseCategories].forEach((c) => {
      const s = String(c || '').trim();
      if (s && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); out.push(s); }
    });
    return out;
  }

  // -------------------------------------------------------------------------
  // Financial Calculations
  // -------------------------------------------------------------------------
  function computeMetrics(txSource = null, includeOpening = true) {
    const txList = txSource || state.transactions;
    const openCash = includeOpening ? num(state.settings.opening_cash) : 0;
    const openGpay = includeOpening ? num(state.settings.opening_gpay) : 0;
    const openBank = includeOpening ? num(state.settings.opening_bank) : 0;
    const openingTotal = openCash + openGpay + openBank;

    let totalIncome = 0, totalExpense = 0, settledExpense = 0, pendingExpense = 0, incCount = 0, expCount = 0;
    let totalTransfers = 0;
    const byEvent = {};
    if (!txSource) {
      for (const ev of state.lists.events) byEvent[ev] = { event: ev, income: 0, expense: 0, settledExp: 0, pendingExp: 0, transferIn: 0, transferOut: 0 };
    }

    const byMode = {};
    for (const m of state.lists.paymentModes) {
      const op = m === 'Cash' ? openCash : (m === 'GPay / UPI' ? openGpay : (m === 'Bank' ? openBank : 0));
      byMode[m] = { mode: m, opening: op, income: 0, settledExp: 0, pendingExp: 0, fundsInHand: op };
    }

    const incByCat = {}, expByCat = {}, byMember = {};

    for (const tx of txList) {
      const isInc = tx.type === 'Income';
      const inc = isInc ? num(tx.income || tx.amount) : 0;
      const exp = !isInc ? num(tx.expense || tx.amount) : 0;
      const status = tx.status === 'Pending' ? 'Pending' : 'Settled';
      const ev = tx.event || 'General Fund';
      const cat = tx.category || (isInc ? 'Other Income' : 'Other Expense');
      const mode = tx.paymentMode || 'Cash';
      const person = String(tx.paidBy || '').trim();

      if (!byEvent[ev]) byEvent[ev] = { event: ev, income: 0, expense: 0, settledExp: 0, pendingExp: 0, transferIn: 0, transferOut: 0 };
      if (!byMode[mode]) byMode[mode] = { mode, opening: 0, income: 0, settledExp: 0, pendingExp: 0, fundsInHand: 0 };

      // Internal Fund Allocation: track per-fund ONLY, NEVER inflate church-wide Income/Expense/Cash!
      if (isTransferTx(tx)) {
        if (isInc) {
          byEvent[ev].transferIn += inc;
          totalTransfers += inc;
        } else {
          byEvent[ev].transferOut += exp;
        }
        continue;
      }

      if (isInc) {
        totalIncome += inc; incCount++;
        byEvent[ev].income += inc;
        byMode[mode].income += inc;
        incByCat[cat] = (incByCat[cat] || 0) + inc;
      } else {
        totalExpense += exp; expCount++;
        byEvent[ev].expense += exp;
        expByCat[cat] = (expByCat[cat] || 0) + exp;
        if (status === 'Pending') {
          pendingExpense += exp; byEvent[ev].pendingExp += exp; byMode[mode].pendingExp += exp;
        } else {
          settledExpense += exp; byEvent[ev].settledExp += exp; byMode[mode].settledExp += exp;
        }
      }

      if (person) {
        if (!byMember[person]) byMember[person] = { name: person, spent: 0, settled: 0, pending: 0, given: 0, pendingIds: [] };
        if (isInc) byMember[person].given += inc;
        else {
          byMember[person].spent += exp;
          if (status === 'Pending') { byMember[person].pending += exp; byMember[person].pendingIds.push(tx.id); }
          else byMember[person].settled += exp;
        }
      }
    }

    for (const m of Object.keys(byMode)) byMode[m].fundsInHand = byMode[m].opening + byMode[m].income - byMode[m].settledExp;

    const netBalance = openingTotal + totalIncome - totalExpense;
    const fundsInHand = openingTotal + totalIncome - settledExpense;
    const balanced = Math.abs((fundsInHand - pendingExpense) - netBalance) < 0.01;

    return {
      openCash, openGpay, openBank, openingTotal,
      totalIncome, totalExpense, settledExpense, pendingExpense, totalTransfers,
      incCount, expCount, netBalance, fundsInHand, balanced,
      byEvent, byMode, incByCat, expByCat, byMember
    };
  }

  // -------------------------------------------------------------------------
  // Google Apps Script API Layer
  // -------------------------------------------------------------------------
  const isLiveConfigured = () => /^https:\/\/script\.google\.com\//i.test(String(config.scriptUrl || '').trim());

  function setSyncBadge(mode, text) {
    $('syncBtn').className = 'chip-status ' + mode;
    $('syncLabel').textContent = text;
  }

  function updateSyncUI() {
    const hasOutbox = config.outbox.length > 0;
    $('outboxBanner').classList.toggle('hidden', !hasOutbox || !isLiveConfigured());
    if (hasOutbox) $('outboxText').textContent = `${config.outbox.length} ${t('outboxMsg')}`;
    $('setupBanner').classList.toggle('hidden', isLiveConfigured());

    if (!isLiveConfigured()) setSyncBadge('local', t('local'));
    else if (!navigator.onLine) setSyncBadge('offline', t('offline'));
    else if (hasOutbox) setSyncBadge('offline', `${config.outbox.length} ${t('pending')}`);
    else setSyncBadge('live', t('live'));
  }

  async function apiGet(action = 'getAll') {
    const base = String(config.scriptUrl || '').trim();
    const sep = base.includes('?') ? '&' : '?';
    const url = `${base}${sep}action=${encodeURIComponent(action)}&pin=${encodeURIComponent(config.pin || '')}&_ts=${Date.now()}`;
    const res = await fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' });
    const text = await res.text();
    try { return JSON.parse(text); } catch {
      throw new Error('Invalid response from Google Script (check Web App URL ends with /exec and Who has access is "Anyone").');
    }
  }

  async function apiPost(payload) {
    const res = await fetch(String(config.scriptUrl || '').trim(), {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...payload, pin: config.pin || '' })
    });
    const text = await res.text();
    try { return JSON.parse(text); } catch {
      throw new Error('Invalid response from Google Script (check Web App URL ends with /exec and Who has access is "Anyone").');
    }
  }

  function applyRemoteData(data) {
    if (!data) return;
    if (data.settings) state.settings = { ...state.settings, ...data.settings };
    if (data.lists) {
      state.lists = {
        events: data.lists.events?.length ? data.lists.events : DEFAULT_FUNDS.slice(),
        incomeCategories: data.lists.incomeCategories?.length ? data.lists.incomeCategories : DEFAULT_INC_CATS.slice(),
        expenseCategories: data.lists.expenseCategories?.length ? data.lists.expenseCategories : DEFAULT_EXP_CATS.slice(),
        paymentModes: data.lists.paymentModes?.length ? data.lists.paymentModes : DEFAULT_PAY_MODES.slice(),
        members: Array.isArray(data.lists.members) ? data.lists.members : [],
        tags: Array.isArray(data.lists.tags) ? data.lists.tags : []
      };
    }
    if (Array.isArray(data.transactions)) state.transactions = data.transactions;
    if (Array.isArray(data.budgets)) state.budgets = data.budgets;
    state.syncedAt = data.syncedAt || new Date().toISOString();
    saveState();
  }

  async function syncFromSheet(silent = false) {
    if (!isLiveConfigured()) { updateSyncUI(); return; }
    if (!navigator.onLine) { updateSyncUI(); if (!silent) showToast(t('offline')); return; }

    // Flush pending local changes first so Sheet doesn't overwrite them
    if (config.outbox.length > 0) {
      await flushOutbox();
      if (config.outbox.length > 0) {
        updateSyncUI();
        if (!silent) showToast(`${config.outbox.length} local change(s) pending sync — check Code.gs deployment / PIN`, 4200);
        return;
      }
    }

    setSyncBadge('syncing', t('syncing'));
    try {
      // Prefer GET for getAll (rock-solid across all mobile/desktop browsers & GAS 302 redirects)
      let json;
      try {
        json = await apiGet('getAll');
      } catch (getErr) {
        json = await apiPost({ action: 'getAll' });
      }
      if (!json.ok) {
        if (json.code === 'PIN_REQUIRED') {
          $('pinLockScreen').classList.remove('hidden');
          document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
          updateSyncUI();
          return { ok: false, error: json.error || 'PIN required' };
        }
        throw new Error(json.error || 'Sync failed');
      }
      $('pinLockScreen').classList.add('hidden');
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('hidden'));
      applyRemoteData(json.data);
      config.syncedUrl = String(config.scriptUrl || '').trim();
      saveConfig();
      updateSyncUI();
      renderAll();
      if (!silent) showToast(t('synced'));
      return { ok: true };
    } catch (err) {
      updateSyncUI();
      if (!silent) showToast('Sync error: ' + err.message, 4500);
      return { ok: false, error: err.message };
    }
  }

  function queueOutbox(item) { config.outbox.push(item); saveConfig(); updateSyncUI(); }

  async function flushOutbox() {
    if (!isLiveConfigured() || !navigator.onLine || !config.outbox.length) return;
    setSyncBadge('syncing', t('syncing'));
    const remaining = [];
    for (const item of config.outbox) {
      try {
        const res = await apiPost(item);
        if (!res.ok) {
          remaining.push(item);
          if (res.code === 'PIN_REQUIRED') { showToast('PIN required to sync pending edits'); break; }
          continue;
        }
        if (res.data) applyRemoteData(res.data);
      } catch {
        remaining.push(item);
      }
    }
    config.outbox = remaining;
    saveConfig();
    updateSyncUI();
    renderAll();
    if (!remaining.length) showToast(t('synced'));
  }

  function requireEditAccess(callback) {
    if (!isLiveConfigured() || !state.settings.hasPin || state.settings.canEdit) { callback(); return; }
    pinPromptCallback = callback;
    $('promptPinInput').value = '';
    $('pinPromptModal').classList.remove('hidden');
    setTimeout(() => $('promptPinInput').focus(), 80);
  }

  function compressImage(file, maxW = 1200, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width: w, height: h } = img;
          if (w > maxW) { h = Math.round(h * (maxW / w)); w = maxW; }
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve({ base64: c.toDataURL('image/jpeg', quality), mimeType: 'image/jpeg', fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg' });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // -------------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------------
  function applyTranslations() {
    document.documentElement.lang = config.lang === 'ml' ? 'ml' : 'en';
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
    $('langLabel').textContent = t('langBtn');
    const orgName = String(state.settings.movement_name || '').trim();
    const churchName = String(state.settings.church_name || '').trim();
    if (orgName && churchName) {
      $('hdrTitle').textContent = orgName;
      $('hdrSubtitle').textContent = churchName;
    } else if (orgName) {
      $('hdrTitle').textContent = orgName;
      $('hdrSubtitle').textContent = t('accountsSub');
    } else {
      $('hdrTitle').textContent = churchName || 'Church Accounts';
      $('hdrSubtitle').textContent = t('accountsSub');
    }
  }

  function renderAll() {
    applyTranslations();
    updateSyncUI();
    const m = computeMetrics();
    populateSelectors();
    renderDashboard(m);
    renderLedger();
    renderBudgets();
    renderFunds(m);
    renderSettlements(m);
    renderReport(m);
  }

  function populateSelectors() {
    const fEv = $('filterEvent'), curEv = fEv.value;
    fEv.innerHTML = `<option value="">${esc(t('allEvents'))}</option>` + state.lists.events.map((e) => `<option value="${esc(e)}">${esc(term(e))}</option>`).join('');
    fEv.value = curEv;

    const fMode = $('filterMode'), curMode = fMode.value;
    fMode.innerHTML = `<option value="">${esc(t('allModes'))}</option>` + state.lists.paymentModes.map((m) => `<option value="${esc(m)}">${esc(term(m))}</option>`).join('');
    fMode.value = curMode;

    const rScope = $('repScope');
    if (rScope) {
      const curScope = rScope.value;
      rScope.innerHTML = `<option value="">${esc(t('allFundsCombined'))}</option>` + state.lists.events.map((e) => `<option value="${esc(e)}">${esc(term(e))}</option>`).join('');
      if (curScope && state.lists.events.includes(curScope)) rScope.value = curScope;
    }

    const tags = allKnownTags();
    const fTag = $('filterTag');
    if (fTag) {
      const curTag = fTag.value;
      fTag.innerHTML = `<option value="">${esc(t('allTags'))}</option>` + tags.map((tg) => `<option value="${esc(tg)}">#${esc(tg)}</option>`).join('');
      if (curTag && tags.includes(curTag)) fTag.value = curTag;
    }
    if ($('tagsDatalist')) {
      $('tagsDatalist').innerHTML = tags.map((tg) => `<option value="${esc(tg)}">`).join('');
    }
    const rTag = $('repTag');
    if (rTag) {
      const curRTag = rTag.value;
      rTag.innerHTML = `<option value="">${esc(t('allTags'))}</option>` + tags.map((tg) => `<option value="${esc(tg)}">#${esc(tg)}</option>`).join('');
      if (curRTag && tags.includes(curRTag)) rTag.value = curRTag;
    }
    const rCat = $('repCategory');
    if (rCat) {
      const curRCat = rCat.value;
      const cats = allKnownCategories();
      rCat.innerHTML = `<option value="">${esc(t('allCategories'))}</option>` + cats.map((c) => `<option value="${esc(c)}">${esc(term(c))}</option>`).join('');
      if (curRCat && cats.includes(curRCat)) rCat.value = curRCat;
    }

    if ($('eventsDatalist')) $('eventsDatalist').innerHTML = state.lists.events.map((e) => `<option value="${esc(e)}">`).join('');
    if ($('txEvent')) {
      const curTxEv = $('txEvent').value;
      $('txEvent').innerHTML = state.lists.events.map((e) => `<option value="${esc(e)}">${esc(term(e))}</option>`).join('');
      if (curTxEv && state.lists.events.includes(curTxEv)) $('txEvent').value = curTxEv;
    }
    if ($('expCatsDatalist')) $('expCatsDatalist').innerHTML = state.lists.expenseCategories.map((c) => `<option value="${esc(c)}">`).join('');
    if ($('budEvent')) {
      const curBEv = $('budEvent').value;
      $('budEvent').innerHTML = state.lists.events.map((e) => `<option value="${esc(e)}">${esc(term(e))}</option>`).join('');
      if (curBEv && state.lists.events.includes(curBEv)) $('budEvent').value = curBEv;
    }
    if ($('budCatPicker')) renderBudCatPicker();
    if ($('membersDatalist')) $('membersDatalist').innerHTML = state.lists.members.map((m) => `<option value="${esc(m)}">`).join('');
    renderQuickMemberChips();
    $('txMode').innerHTML = state.lists.paymentModes.map((m) => `<option value="${esc(m)}">${esc(term(m))}</option>`).join('');
    refreshCategoryOptions();
  }

  function renderQuickMemberChips() {
    const wrap = $('quickMemberChips');
    if (!wrap) return;
    const names = [];
    const seen = new Set();
    const addName = (n) => {
      const s = String(n || '').trim();
      if (s && s.toLowerCase() !== 'treasury transfer' && !seen.has(s.toLowerCase())) { seen.add(s.toLowerCase()); names.push(s); }
    };
    (state.lists.members || []).forEach(addName);
    state.transactions.forEach((tx) => addName(tx.paidBy));
    if (!names.length) { wrap.innerHTML = ''; wrap.classList.add('hidden'); return; }
    wrap.classList.remove('hidden');
    wrap.innerHTML = names.sort((a, b) => a.localeCompare(b)).map((n) =>
      `<button type="button" class="q-chip" data-pick-member="${esc(n)}">${esc(n)}</button>`
    ).join('');
    wrap.querySelectorAll('[data-pick-member]').forEach((chip) => {
      chip.addEventListener('click', () => { $('txPaidBy').value = chip.getAttribute('data-pick-member'); });
    });
  }

  function refreshCategoryOptions(selectedVal = null) {
    const cats = currentTxType === 'Income' ? state.lists.incomeCategories : state.lists.expenseCategories;
    const sel = $('txCategory');
    const keepVal = selectedVal !== null ? selectedVal : sel.value;
    const list = [...cats];
    if (keepVal && !list.includes(keepVal)) list.unshift(keepVal);
    sel.innerHTML = list.map((c) => `<option value="${esc(c)}">${esc(term(c))}</option>`).join('');
    if (keepVal && list.includes(keepVal)) sel.value = keepVal;
    else if (list.length) sel.value = list[0];
    renderQuickTagChips();
  }

  function renderQuickTagChips() {
    const wrap = $('quickTagChips');
    if (!wrap) return;
    const tags = allKnownTags();
    if (!tags.length) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = tags.slice(0, 10).map((tg) =>
      `<button type="button" class="q-chip" data-pick-tag="${esc(tg)}">#${esc(tg)}</button>`
    ).join('');
    wrap.querySelectorAll('[data-pick-tag]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const chosen = chip.getAttribute('data-pick-tag');
        const current = splitTags($('txTags').value);
        const idx = current.findIndex((x) => x.toLowerCase() === chosen.toLowerCase());
        if (idx === -1) current.push(chosen);
        else current.splice(idx, 1);
        $('txTags').value = current.join(', ');
      });
    });
  }

  function renderTxItemHtml(tx) {
    const isTr = isTransferTx(tx);
    const isInc = tx.type === 'Income';
    const amount = isInc ? num(tx.income || tx.amount) : num(tx.expense || tx.amount);
    const badgeCls = isTr ? 'Transfer' : tx.type;
    const badgeSym = isTr ? '⇄' : (isInc ? '+' : '−');
    const pendingTag = (!isTr && !isInc && tx.status === 'Pending') ? `<span class="tag pending">${esc(t('pending'))}</span>` : '';
    const transferTag = isTr ? `<span class="tag bill">${esc(t('internalTransferBadge'))}</span>` : '';
    const billTag = tx.billPhotoUrl ? `<a class="tag bill" href="${esc(tx.billPhotoUrl)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">📎 ${esc(t('viewBill'))}</a>` : '';
    const refTag = tx.billRef ? `<span class="tag">#${esc(tx.billRef)}</span>` : '';
    const txTagPills = splitTags(tx.tags).filter((tg) => !(isTr && tg === 'Internal Transfer')).map((tg) => `<span class="tag tag-event" data-filter-tag="${esc(tg)}">#${esc(tg)}</span>`).join('');
    return `
      <div class="tx-item" data-tx-id="${esc(tx.id)}">
        <div class="tx-badge ${esc(badgeCls)}">${badgeSym}</div>
        <div class="tx-main">
          <div class="tx-desc">${esc(tx.description || term(tx.category))}</div>
          <div class="tx-meta">
            <span>${esc(term(tx.event))}</span>
            ${!isTr ? `<span>• ${esc(term(tx.category))}</span>` : ''}
            ${tx.paidBy && !isTr ? `<span>• ${esc(tx.paidBy)}</span>` : ''}
            <span class="tag">${esc(term(tx.paymentMode))}</span>
            ${transferTag}${pendingTag}${refTag}${txTagPills}${billTag}
          </div>
        </div>
        <div class="tx-right">
          <div class="tx-amt ${esc(badgeCls)}">${isInc ? '+' : '−'}${fmt(amount)}</div>
          <div class="tx-date">${esc(tx.date)}</div>
        </div>
      </div>
    `;
  }

  function renderDashboard(m) {
    $('kpiNet').textContent = fmt(m.netBalance);
    $('kpiOpeningSub').textContent = `${t('openingPrefix')}: ${fmt(m.openingTotal)}`;
    $('kpiIncome').textContent = fmt(m.totalIncome);
    $('kpiIncCount').textContent = `${m.incCount} ${t('entries')}`;
    $('kpiExpense').textContent = fmt(m.totalExpense);
    $('kpiExpCount').textContent = `${m.expCount} ${t('entries')}`;
    $('kpiPending').textContent = fmt(m.pendingExpense);
    $('kpiFundsSub').textContent = `${t('fundsInHandPrefix')}: ${fmt(m.fundsInHand)}`;

    // Compute planned budget per Fund / Program
    const budgetByEvent = {};
    for (const b of state.budgets) {
      const ev = b.event || 'General Fund';
      budgetByEvent[ev] = (budgetByEvent[ev] || 0) + num(b.estimated);
    }

    // Show ONLY funds that have Income, Expense, planned Budget, or Opening Balance assigned
    const openFundName = state.settings.opening_fund || state.lists.events[0] || 'General Fund';
    const allEvEntries = Object.values(m.byEvent);
    const activeEvList = allEvEntries.filter((e) => {
      const hasOpen = m.openingTotal > 0 && e.event === openFundName;
      return e.income > 0 || e.expense > 0 || e.transferIn > 0 || e.transferOut > 0 || (budgetByEvent[e.event] || 0) > 0 || hasOpen;
    });
    const txEvList = allEvEntries.filter((e) => e.income > 0 || e.expense > 0);

    if (!activeEvList.length) {
      $('eventCardsGrid').innerHTML = `
        <div class="empty-state" style="grid-column:1 / -1">
          <p>${esc(t('emptyFunds'))}</p>
        </div>
      `;
    } else {
      $('eventCardsGrid').innerHTML = activeEvList.map((e) => {
        const fundOpening = (e.event === openFundName) ? m.openingTotal : 0;
        const net = fundOpening + e.income + e.transferIn - e.expense - e.transferOut;
        const bud = budgetByEvent[e.event] || 0;
        const base = bud > 0 ? bud : (fundOpening + e.income + e.transferIn);
        const pct = base > 0 ? Math.min(100, Math.round((e.expense / base) * 100)) : (e.expense > 0 ? 100 : 0);
        const fillCls = bud > 0 && e.expense > bud ? 'over' : (bud > 0 && pct >= 80 ? 'warn' : 'ok');
        const trParts = [];
        if (e.transferIn > 0) trParts.push(`⇄ ${t('transferInLbl')}: +${fmt(e.transferIn)}`);
        if (e.transferOut > 0) trParts.push(`⇄ ${t('transferOutLbl')}: −${fmt(e.transferOut)}`);
        return `
          <div class="event-card" data-filter-event="${esc(e.event)}">
            <div class="event-card-head">
              <span class="event-name">${esc(term(e.event))}</span>
              ${e.pendingExp > 0 ? `<span class="tag pending">${esc(t('pending'))}: ${fmt(e.pendingExp)}</span>` : `<span class="event-pill">${pct}%</span>`}
            </div>
            <div class="event-stats">
              <div><small>${esc(t('income'))}</small><span class="inc">${fmt(e.income)}</span></div>
              <div><small>${esc(t('expense'))}</small><span class="exp">${fmt(e.expense)}</span></div>
              <div><small>${esc(t('net'))}</small><span class="bal">${fmt(net)}</span></div>
            </div>
            ${fundOpening > 0 ? `<div class="muted-note" style="margin-top:6px;font-size:11px;font-weight:500">${esc(t('openingPrefix'))}: ${fmt(fundOpening)}</div>` : ''}
            ${trParts.length ? `<div class="muted-note" style="margin-top:3px;font-size:11px;font-weight:600;color:var(--bal)">${esc(trParts.join(' • '))}</div>` : ''}
            ${bud > 0 ? `<div class="muted-note" style="margin-top:3px;font-size:11px;font-weight:600">🎯 ${esc(t('estBudget'))}: ${fmt(bud)} • ${pct}% ${esc(t('usedLabel'))}</div>` : ''}
            <div class="progress-bar"><div class="progress-fill ${fillCls}" style="width:${pct}%"></div></div>
          </div>
        `;
      }).join('');
      $('eventCardsGrid').querySelectorAll('.event-card').forEach((card) => {
        card.addEventListener('click', () => {
          openFundDetail(card.getAttribute('data-filter-event'));
        });
      });
    }

    $('modeGrid').innerHTML = Object.values(m.byMode).map((md) => `
      <div class="mode-card mode-card-clickable" data-mode-card="${esc(md.mode)}" title="Tap to see exact breakdown">
        <div class="mode-name">${esc(term(md.mode))} <span class="mode-info-dot">›</span></div>
        <div class="mode-amt">${fmt(md.fundsInHand)}</div>
        ${md.pendingExp > 0 ? `<div class="mode-pend">${esc(t('pending'))}: ${fmt(md.pendingExp)}</div>` : ''}
      </div>
    `).join('');
    $('modeGrid').querySelectorAll('[data-mode-card]').forEach((card) => {
      card.addEventListener('click', () => openModeDetailModal(card.getAttribute('data-mode-card')));
    });

    const maxEv = Math.max(1, ...txEvList.map((e) => Math.max(e.income, e.expense)));
    $('eventChartWrap').innerHTML = !txEvList.length
      ? `<div class="muted-note" style="text-align:center">${esc(t('emptyChart'))}</div>`
      : txEvList.map((e) => `
          <div style="margin-bottom:12px">
            <div style="font-size:12px;font-weight:700;margin-bottom:4px;color:var(--text)">${esc(term(e.event))}</div>
            <div class="bar-row" style="margin-bottom:4px">
              <span style="color:var(--inc);font-weight:600">${esc(t('income'))}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${(e.income / maxEv) * 100}%;background:#16a34a"></div></div>
              <span style="text-align:right;font-variant-numeric:tabular-nums">${fmt(e.income)}</span>
            </div>
            <div class="bar-row" style="margin-bottom:0">
              <span style="color:var(--exp);font-weight:600">${esc(t('expense'))}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${(e.expense / maxEv) * 100}%;background:#dc2626"></div></div>
              <span style="text-align:right;font-variant-numeric:tabular-nums">${fmt(e.expense)}</span>
            </div>
          </div>
        `).join('');

    const catEntries = Object.entries(m.expByCat).sort((a, b) => b[1] - a[1]);
    const colors = ['#9f1239', '#0369a1', '#b45309', '#047857', '#6d28d9', '#475569'];
    $('categoryChartWrap').innerHTML = !catEntries.length
      ? `<div class="muted-note" style="text-align:center">${esc(t('emptyChart'))}</div>`
      : catEntries.slice(0, 7).map(([cat, amt], i) => {
          const pct = m.totalExpense > 0 ? Math.round((amt / m.totalExpense) * 100) : 0;
          return `
            <div class="bar-row">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(cat)}">${esc(term(cat))}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${colors[i % colors.length]}"></div></div>
              <span style="text-align:right;font-variant-numeric:tabular-nums">${fmt(amt)}</span>
            </div>
          `;
        }).join('');

    const recent = [...state.transactions].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6);
    $('recentTxList').innerHTML = !recent.length
      ? `<div class="empty-state"><div class="empty-icon">📒</div><strong>${esc(t('emptyTxTitle'))}</strong><p>${esc(t('emptyTxSub'))}</p></div>`
      : recent.map(renderTxItemHtml).join('');
    bindTxClicks($('recentTxList'));
  }

  function openModeDetailModal(modeName) {
    const m = computeMetrics();
    const md = m.byMode[modeName] || { mode: modeName, opening: 0, income: 0, settledExp: 0, pendingExp: 0, fundsInHand: 0 };
    const afterPend = round2(md.fundsInHand - md.pendingExp);
    $('modeDetailTitle').textContent = `${term(modeName)} — Breakdown`;

    const modeTxs = state.transactions
      .filter((tx) => !isTransferTx(tx) && (tx.paymentMode || 'Cash') === modeName)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')));

    const activeTxs = modeTxs.filter((tx) => tx.type === 'Income' || tx.status !== 'Pending');
    const pendingTxs = modeTxs.filter((tx) => tx.type === 'Expense' && tx.status === 'Pending');

    const txRow = (tx, isPend = false) => {
      const isInc = tx.type === 'Income';
      const amt = isInc ? num(tx.income || tx.amount) : num(tx.expense || tx.amount);
      return `
        <div class="settle-tx-row mode-tx-row" data-tx-id="${esc(tx.id)}">
          <div class="settle-tx-main">
            <div class="settle-tx-title">${esc(tx.description || term(tx.category) || '—')}</div>
            <div class="settle-tx-meta">
              <span>${esc(tx.date || '—')}</span>
              <span>• ${esc(term(tx.event || 'General Fund'))}</span>
              ${tx.paidBy ? `<span>• ${esc(tx.paidBy)}</span>` : ''}
              ${isPend ? `<span class="settle-st-pill pending">${esc(t('pending'))}</span>` : ''}
            </div>
          </div>
          <div class="settle-tx-right">
            <span class="settle-tx-amt ${isInc ? 'inc-color' : ''}" style="${!isInc && !isPend ? 'color:var(--exp)' : ''}">${isInc ? '+' : (isPend ? '' : '−')}${fmt(amt)}</span>
            <span class="settle-row-chev">›</span>
          </div>
        </div>
      `;
    };

    $('modeDetailBody').innerHTML = `
      <div class="mode-eq-strip">
        <div class="mode-eq-grid">
          <div><small>${esc(t('openingPrefix'))}</small><strong>${fmt(md.opening)}</strong></div>
          <div><small>+ ${esc(t('income'))}</small><strong style="color:var(--inc)">${fmt(md.income)}</strong></div>
          <div><small>− ${esc(t('settled'))}</small><strong style="color:var(--exp)">${fmt(md.settledExp)}</strong></div>
          <div class="mode-eq-total"><small>= In Hand</small><strong>${fmt(md.fundsInHand)}</strong></div>
        </div>
        ${md.pendingExp > 0 ? `
          <div class="mode-eq-pend">
            <span>Pending (not yet paid out): <strong>${fmt(md.pendingExp)}</strong></span>
            <span>After paying: <strong style="color:${afterPend < 0 ? 'var(--exp)' : 'var(--inc)'}">${fmt(afterPend)}</strong></span>
          </div>
        ` : ''}
      </div>

      <div class="txd-block">
        <span class="txd-lbl">Affects ${esc(term(modeName))} Balance (${activeTxs.length})</span>
        <div class="mode-tx-box">
          ${md.opening > 0 ? `
            <div class="settle-tx-row" style="cursor:default;background:var(--surface-soft)">
              <div class="settle-tx-main">
                <div class="settle-tx-title">${esc(t('openingBal'))} (${esc(term(modeName))})</div>
                <div class="settle-tx-meta"><span>From Settings → Opening Balances</span></div>
              </div>
              <div class="settle-tx-right"><span class="settle-tx-amt inc-color">+${fmt(md.opening)}</span></div>
            </div>
          ` : ''}
          ${activeTxs.length ? activeTxs.map((tx) => txRow(tx, false)).join('') : (md.opening <= 0 ? `<div class="muted-note" style="padding:12px;text-align:center">No settled entries for ${esc(term(modeName))}.</div>` : '')}
        </div>
      </div>

      ${pendingTxs.length ? `
        <div class="txd-block">
          <span class="txd-lbl">Pending Reimbursements — Not Deducted Yet (${pendingTxs.length})</span>
          <div class="mode-tx-box">${pendingTxs.map((tx) => txRow(tx, true)).join('')}</div>
        </div>
      ` : ''}
    `;

    $('modeDetailBody').querySelectorAll('.mode-tx-row[data-tx-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const tx = state.transactions.find((x) => x.id === row.getAttribute('data-tx-id'));
        if (tx) {
          $('modeDetailModal').classList.add('hidden');
          openTxDetailModal(tx);
        }
      });
    });

    $('modeDetailModal').classList.remove('hidden');
  }

  function renderLedger() {
    const q = $('searchInput').value.trim().toLowerCase();
    const fEv = $('filterEvent').value, fTag = ($('filterTag') && $('filterTag').value) || '';
    const fType = $('filterType').value, fStatus = $('filterStatus').value, fMode = $('filterMode').value;
    const list = state.transactions.filter((tx) => {
      if (fEv && tx.event !== fEv) return false;
      if (fTag && !splitTags(tx.tags).some((tg) => tg.toLowerCase() === fTag.toLowerCase())) return false;
      if (fType && tx.type !== fType) return false;
      if (fStatus && tx.status !== fStatus) return false;
      if (fMode && tx.paymentMode !== fMode) return false;
      if (q && !`${tx.description} ${tx.category} ${tx.event} ${tx.paidBy} ${tx.billRef} ${tx.notes} ${tx.tags || ''}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    let sumI = 0, sumE = 0;
    for (const tx of list) {
      if (isTransferTx(tx)) continue;
      if (tx.type === 'Income') sumI += num(tx.income || tx.amount);
      else sumE += num(tx.expense || tx.amount);
    }
    $('filterCountText').textContent = `${list.length} ${t('entries')}`;
    $('filterTotalsText').textContent = `+${fmt(sumI)}  |  −${fmt(sumE)}`;

    $('ledgerList').innerHTML = !list.length
      ? `<div class="empty-state"><div class="empty-icon">🔍</div><strong>${esc(t('emptyTxTitle'))}</strong><p>${esc(t('emptyTxSub'))}</p></div>`
      : list.map(renderTxItemHtml).join('');
    bindTxClicks($('ledgerList'));
  }

  function bindTxClicks(container) {
    container.querySelectorAll('[data-filter-tag]').forEach((pill) => {
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        const tg = pill.getAttribute('data-filter-tag');
        if ($('filterTag')) $('filterTag').value = tg;
        switchTab('transactions');
        renderLedger();
      });
    });
    container.querySelectorAll('.tx-item').forEach((el) => {
      el.addEventListener('click', () => {
        const tx = state.transactions.find((x) => x.id === el.getAttribute('data-tx-id'));
        if (tx) openTxDetailModal(tx);
      });
    });
  }

  function cleanQtyLabel(raw) {
    return String(raw || '')
      .trim()
      .replace(/(\d+)\.0+(?=\s|$|[a-zA-Z])/g, '$1')
      .replace(/(\d+\.\d*?[1-9])0+(?=\s|$|[a-zA-Z])/g, '$1')
      .replace(/[₹]\s*([\d,]+(?:\.\d+)?)/g, (_, n) => {
        const val = parseFloat(n.replace(/,/g, ''));
        return Number.isFinite(val) ? fmt(val) : _;
      });
  }

  function parseReceiptNote(notes) {
    const cleaned = stripClientTag(notes);
    if (!cleaned) return { items: [], plainLines: [], itemsSum: 0, cleaned: '' };
    const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const items = [];
    const plainLines = [];
    let itemsSum = 0;

    for (const line of lines) {
      const m = line.match(/^(.+?)\s*(?:\(([^)]*)\))?\s*=\s*[₹$€£]?\s*(-?[\d,]+(?:\.\d+)?)$/);
      if (m) {
        const name = m[1].trim();
        const meta = m[2] ? cleanQtyLabel(m[2]) : '';
        const amt = parseFloat(m[3].replace(/,/g, ''));
        if (name && Number.isFinite(amt)) {
          items.push({ name, meta, amount: amt });
          itemsSum += amt;
          continue;
        }
      }
      plainLines.push(line);
    }
    return { items, plainLines, itemsSum, cleaned };
  }

  function openTxDetailModal(tx) {
    if (!tx) return;
    activeDetailTxId = tx.id;
    const isTr = isTransferTx(tx);
    const isInc = tx.type === 'Income';
    const amount = isInc ? num(tx.income || tx.amount) : num(tx.expense || tx.amount);
    const sign = isTr ? '⇄ ' : (isInc ? '+' : '−');
    const heroCls = isTr ? 'transfer' : (isInc ? 'inc' : 'exp');
    const typeLbl = isTr ? t('internalTransferBadge') : (isInc ? t('income') : t('expense'));
    const statusLbl = tx.status ? term(tx.status) : '';
    const tagList = splitTags(tx.tags).filter((tg) => !(isTr && tg === 'Internal Transfer'));
    const dFormatted = tx.date ? new Date(tx.date + 'T00:00:00').toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';
    const parsedNote = parseReceiptNote(tx.notes);

    const metaCell = (label, value, spanFull = false) => `
      <div class="txd-field ${spanFull ? 'span-2' : ''}">
        <span class="txd-lbl">${esc(label)}</span>
        <span class="txd-val">${value}</span>
      </div>`;

    const metaItems = [
      { lbl: t('category'), val: esc(term(tx.category) || '—') },
      { lbl: t('event'), val: esc(term(tx.event) || '—') }
    ];
    if (tx.paidBy || !isTr) metaItems.push({ lbl: t('paidBy'), val: esc(tx.paidBy || '—') });
    if (tx.billRef || !isTr) metaItems.push({ lbl: t('billRef'), val: tx.billRef ? `<span class="txd-mono">${esc(tx.billRef)}</span>` : '—' });

    const metaHtml = metaItems.map((it, i) => metaCell(it.lbl, it.val, i === metaItems.length - 1 && metaItems.length % 2 === 1)).join('');

    let breakdownHtml = '';
    if (parsedNote.items.length) {
      const diff = amount - parsedNote.itemsSum;
      const showDiff = Math.abs(diff) >= 0.01;
      const itemsRows = parsedNote.items.map((it) => `
        <div class="txd-item-row">
          <div class="txd-item-left">
            <div class="txd-item-name">${esc(it.name)}</div>
            ${it.meta ? `<div class="txd-item-meta">${esc(it.meta)}</div>` : ''}
          </div>
          <div class="txd-item-amt">${fmt(it.amount)}</div>
        </div>
      `).join('');

      breakdownHtml = `
        <div class="txd-block">
          <div class="txd-block-head">
            <span class="txd-lbl">${esc(t('notesShort'))} <span class="txd-count">${parsedNote.items.length}</span></span>
            <button type="button" class="txd-copy-btn" id="copyTxBreakdownBtn">Copy</button>
          </div>
          <div class="txd-receipt">
            <div class="txd-receipt-items">${itemsRows}</div>
            <div class="txd-receipt-foot">
              <div class="txd-sum-row">
                <span>Items Subtotal</span>
                <span>${fmt(parsedNote.itemsSum)}</span>
              </div>
              ${showDiff ? `
                <div class="txd-sum-row subtle">
                  <span>${diff > 0 ? 'Tax / Charges / Rounding' : 'Discount / Rounding'}</span>
                  <span>${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff))}</span>
                </div>
              ` : ''}
              <div class="txd-sum-row total">
                <span>Total</span>
                <span>${fmt(amount)}</span>
              </div>
            </div>
          </div>
          ${parsedNote.plainLines.length ? `<div class="txd-notes mt-xs">${esc(parsedNote.plainLines.join('\n'))}</div>` : ''}
        </div>
      `;
    } else if (parsedNote.plainLines.length) {
      breakdownHtml = `
        <div class="txd-block">
          <div class="txd-block-head">
            <span class="txd-lbl">${esc(t('notesShort'))}</span>
            <button type="button" class="txd-copy-btn" id="copyTxBreakdownBtn">Copy</button>
          </div>
          <div class="txd-notes">${esc(parsedNote.plainLines.join('\n'))}</div>
        </div>
      `;
    }

    $('txDetailBody').innerHTML = `
      <div class="txd-hero ${heroCls}">
        <div class="txd-hero-top">
          <div class="txd-badges">
            <span class="txd-type-pill ${heroCls}">${esc(typeLbl)}</span>
            ${statusLbl ? `<span class="txd-status-pill">${esc(statusLbl)}</span>` : ''}
          </div>
          ${tx.id ? `<span class="txd-id-pill">${esc(tx.id)}</span>` : ''}
        </div>
        <div class="txd-amount ${heroCls}">${sign}${fmt(amount)}</div>
        <div class="txd-title">${esc(tx.description || term(tx.category) || '—')}</div>
        <div class="txd-sub">${esc(dFormatted)} &bull; ${esc(term(tx.paymentMode) || 'Cash')}</div>
        ${tagList.length ? `<div class="txd-tags">${tagList.map((tg) => `<span class="tag tag-event">#${esc(tg)}</span>`).join('')}</div>` : ''}
      </div>

      <div class="txd-grid">${metaHtml}</div>

      ${tx.billPhotoUrl ? `
        <a href="${esc(tx.billPhotoUrl)}" target="_blank" rel="noopener" class="txd-attach-card">
          <div class="txd-attach-icon">📎</div>
          <div class="txd-attach-text">
            <strong>Bill Receipt</strong>
            <span>Stored on Google Drive</span>
          </div>
          <span class="txd-attach-cta">Open ↗</span>
        </a>
      ` : ''}

      ${breakdownHtml}
    `;

    const copyBtn = $('copyTxBreakdownBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const text = parsedNote.items.length
          ? [
              `${tx.description || term(tx.category)} — ${fmt(amount)} (${dFormatted})`,
              ...parsedNote.items.map((it) => `• ${it.name}${it.meta ? ' (' + it.meta + ')' : ''} = ${fmt(it.amount)}`),
              ...(parsedNote.plainLines.length ? ['', ...parsedNote.plainLines] : [])
            ].join('\n')
          : parsedNote.cleaned;
        navigator.clipboard?.writeText(text).then(() => {
          copyBtn.textContent = 'Copied ✓';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1600);
        }).catch(() => {});
      });
    }

    $('txDetailModal').classList.remove('hidden');
  }

  function renderBudgets() {
    // Quick Add category chips
    const qWrap = $('budgetQuickChips');
    if (qWrap) {
      qWrap.innerHTML = state.lists.expenseCategories.slice(0, 6).map((cat) =>
        `<button type="button" class="q-chip" data-quick-bud="${esc(cat)}">+ ${esc(term(cat))}</button>`
      ).join('');
      qWrap.querySelectorAll('[data-quick-bud]').forEach((chip) => {
        chip.addEventListener('click', () => openBudgetModal(null, chip.getAttribute('data-quick-bud')));
      });
    }

    const normKey = (v) => String(v || '').trim().toLowerCase();
    let totalPlanned = 0, totalActual = 0;
    const enriched = state.budgets.map((b) => {
      const matchedTxs = state.transactions
        .filter((tx) => budgetMatchesTx(b, tx))
        .sort((a, bb) => String(bb.date || '').localeCompare(String(a.date || '')) || String(bb.id || '').localeCompare(String(a.id || '')));
      const actual = matchedTxs.reduce((s, tx) => s + num(tx.expense || tx.amount), 0);
      const est = num(b.estimated);
      totalPlanned += est;
      totalActual += actual;
      return { ...b, est, actual, variance: est - actual, matchedTxs };
    });

    const overallRem = totalPlanned - totalActual;
    const overallPct = totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 100) : 0;
    $('budKpiPlanned').textContent = fmt(totalPlanned);
    $('budKpiCount').textContent = `${state.budgets.length} ${t('itemsLabel')}`;
    $('budKpiActual').textContent = fmt(totalActual);
    $('budKpiPct').textContent = `${overallPct}% ${t('usedLabel')}`;
    $('budKpiRemaining').textContent = fmt(overallRem);
    $('budKpiStatus').textContent = totalPlanned === 0 ? '—' : (overallRem >= 0 ? t('withinBudget') + ' ✓' : t('overBudget') + ' !');
    const bar = $('budOverallBar');
    bar.style.width = `${Math.min(100, overallPct)}%`;
    bar.className = 'progress-fill ' + (overallPct > 100 ? 'over' : (overallPct >= 80 ? 'warn' : 'ok'));

    if (!enriched.length) {
      $('budgetGroups').innerHTML = `
        <div class="empty-state mt-xs">
          <div class="empty-icon">🎯</div>
          <strong>${esc(t('noBudgetYet'))}</strong>
          <p>${esc(t('noBudgetSub'))}</p>
          <button type="button" class="btn-primary mt-xs" id="emptyAddBudgetBtn">${esc(t('addBudgetItem'))}</button>
        </div>
      `;
      if ($('emptyAddBudgetBtn')) $('emptyAddBudgetBtn').addEventListener('click', () => openBudgetModal(null));
      return;
    }

    const groups = {};
    for (const b of enriched) {
      const ev = b.event || 'General Fund';
      if (!groups[ev]) groups[ev] = [];
      groups[ev].push(b);
    }

    $('budgetGroups').innerHTML = Object.entries(groups).map(([ev, rows]) => {
      let gEst = 0, gAct = 0;
      const isSingle = rows.length === 1;
      const cards = rows.map((b) => {
        gEst += b.est; gAct += b.actual;
        const pct = b.est > 0 ? Math.round((b.actual / b.est) * 100) : 0;
        const cls = pct > 100 ? 'over' : (pct >= 80 ? 'warn' : 'ok');
        const isOver = b.variance < 0;
        const bCats = splitBudgetCats(b.category);
        const bAll = isAllCatsBudget(b);
        const firstCatForExp = bAll ? (state.lists.expenseCategories[0] || '') : (bCats[0] || '');
        const bEvKey = normKey(b.event || 'General Fund');
        const bCatKeys = bCats.map(normKey);
        let hintHtml = '';
        if (!b.matchedTxs.length && !bAll) {
          const otherExps = state.transactions.filter((tx) => !isTransferTx(tx) && tx.type === 'Expense' && normKey(tx.event || 'General Fund') === bEvKey && !bCatKeys.includes(normKey(tx.category)));
          if (otherExps.length) {
            const byCat = {};
            for (const o of otherExps) {
              const cn = o.category || 'Other Expense';
              byCat[cn] = (byCat[cn] || 0) + num(o.expense || o.amount);
            }
            const catList = Object.entries(byCat).map(([cn, amt]) => `<strong>${esc(term(cn))}</strong> (${fmt(amt)})`).join(', ');
            hintHtml = `<div class="bud-mismatch-hint">No expenses in <em>${esc(formatBudgetCatsLabel(b.category))}</em>. This fund has expenses in: ${catList}. Tap <strong>Edit</strong> to include them.</div>`;
          }
        }
        const catTitleHtml = bAll
          ? `<span class="bud-cat-chip all">${esc(config.lang === 'ml' ? 'എല്ലാ കാറ്റഗറികളും' : 'All Categories')}</span>`
          : (bCats.length > 1
            ? bCats.map((c) => `<span class="bud-cat-chip">${esc(term(c))}</span>`).join('')
            : esc(term(bCats[0] || b.category)));
        let catBreakHtml = '';
        if ((bAll || bCats.length > 1) && b.matchedTxs.length) {
          const catMap = {};
          for (const tx of b.matchedTxs) {
            const cn = tx.category || 'Other Expense';
            catMap[cn] = (catMap[cn] || 0) + num(tx.expense || tx.amount);
          }
          const catEntries = Object.entries(catMap).sort((a, bb) => bb[1] - a[1]);
          const maxC = Math.max(1, ...catEntries.map((x) => x[1]));
          const unspent = !bAll ? bCats.filter((c) => !catEntries.some(([cn]) => normKey(cn) === normKey(c))) : [];
          catBreakHtml = `
            <div class="bud-cat-breakdown">
              <div class="bud-cat-bd-title">${esc(t('catBreakdownLbl'))}</div>
              <div class="fund-cat-bars">
                ${catEntries.map(([cn, amt]) => `
                  <div class="fund-cat-row">
                    <div class="fund-cat-meta">
                      <span>${esc(term(cn))}</span>
                      <strong>${fmt(amt)} <small>(${b.actual > 0 ? Math.round((amt / b.actual) * 100) : 0}%)</small></strong>
                    </div>
                    <div class="progress-bar" style="height:5px;margin:0"><div class="progress-fill ${cls}" style="width:${(amt / maxC) * 100}%"></div></div>
                  </div>
                `).join('')}
              </div>
              ${unspent.length ? `<div class="bud-cat-unspent">${esc(config.lang === 'ml' ? 'ചെലവില്ലാത്തവ:' : 'No spend yet:')} ${unspent.map((c) => esc(term(c))).join(', ')}</div>` : ''}
            </div>
          `;
        }
        const txDetailsHtml = b.matchedTxs.length ? `
          ${catBreakHtml}
          <details class="bud-tx-acc">
            <summary class="bud-tx-sum">
              <span>${b.matchedTxs.length} matching expense${b.matchedTxs.length > 1 ? 's' : ''}</span>
              <span class="bud-tx-chev">▾</span>
            </summary>
            <div class="bud-tx-list">
              ${b.matchedTxs.map((tx) => `
                <div class="settle-tx-row" data-tx-id="${esc(tx.id)}">
                  <div class="settle-tx-main">
                    <div class="settle-tx-title">${esc(tx.description || term(tx.category) || '—')}</div>
                    <div class="settle-tx-meta">
                      <span>${esc(tx.date || '—')}</span>
                      ${bCats.length > 1 || bAll ? `<span>• ${esc(term(tx.category))}</span>` : ''}
                      ${tx.paidBy ? `<span>• ${esc(tx.paidBy)}</span>` : ''}
                      ${tx.status === 'Pending' ? `<span class="settle-st-pill pending">${esc(t('pending'))}</span>` : ''}
                    </div>
                  </div>
                  <div class="settle-tx-right">
                    <span class="settle-tx-amt" style="color:var(--exp)">${fmt(num(tx.expense || tx.amount))}</span>
                    <span class="settle-row-chev">›</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </details>
        ` : hintHtml;
        return `
          <div class="bud-card ${isSingle ? 'is-single' : ''} ${isOver ? 'over' : ''}">
            <div class="bud-card-top">
              <div>
                <div class="bud-card-title bud-card-cats">${catTitleHtml}</div>
                ${b.description ? `<div class="bud-card-desc">${esc(b.description)}</div>` : ''}
              </div>
              <span class="bud-pct-pill ${cls}">${b.est > 0 ? pct + '%' : '—'}</span>
            </div>
            <div class="progress-bar" style="height:8px;margin:0"><div class="progress-fill ${cls}" style="width:${Math.min(100, pct)}%"></div></div>
            <div class="bud-card-foot">
              <div class="bud-nums-row">
                <div><small>${esc(t('estBudget'))}</small><strong>${fmt(b.est)}</strong></div>
                <div><small>${esc(t('actual'))}</small><strong style="color:var(--exp)">${fmt(b.actual)}</strong></div>
                <div><small>${esc(isOver ? t('overWord') : t('leftWord'))}</small><strong class="${isOver ? 'var-neg' : 'var-pos'}">${fmt(Math.abs(b.variance))}</strong></div>
              </div>
              <div class="bud-card-actions">
                <button type="button" class="btn-secondary" data-edit-bud="${esc(b.id)}">✏️ ${esc(t('edit'))}</button>
                <button type="button" class="btn-primary" data-exp-bud-ev="${esc(b.event)}" data-exp-bud-cat="${esc(firstCatForExp)}">${esc(t('addExpenseShort'))}</button>
              </div>
            </div>
            ${txDetailsHtml}
          </div>
        `;
      }).join('');
      const gVar = gEst - gAct;
      const gPct = gEst > 0 ? Math.round((gAct / gEst) * 100) : 0;
      const openFundForBud = state.settings.opening_fund || state.lists.events[0] || 'General Fund';
      const gOpen = (normKey(ev) === normKey(openFundForBud)) ? (num(state.settings.opening_cash) + num(state.settings.opening_gpay) + num(state.settings.opening_bank)) : 0;
      const gFunded = gOpen + state.transactions
        .filter((tx) => tx.type === 'Income' && normKey(tx.event || 'General Fund') === normKey(ev))
        .reduce((s, tx) => s + num(tx.income || tx.amount), 0)
        - state.transactions
        .filter((tx) => isTransferTx(tx) && tx.type === 'Expense' && normKey(tx.event || 'General Fund') === normKey(ev))
        .reduce((s, tx) => s + num(tx.expense || tx.amount), 0);
      const fundedPill = gFunded > 0 ? `<span class="bud-funded-pill">${esc(t('allocatedLbl'))}: ${fmt(gFunded)}</span>` : '';
      const groupSummary = isSingle
        ? ''
        : `<span class="bud-group-totals">${fmt(gAct)} / ${fmt(gEst)} (${gPct}%) • <span class="${gVar < 0 ? 'var-neg' : 'var-pos'}">${fmt(Math.abs(gVar))} ${esc(gVar < 0 ? t('overWord') : t('leftWord'))}</span></span>`;
      return `
        <div class="card budget-group ${isSingle ? 'is-single-group' : ''}">
          <div class="bud-group-head">
            <div class="bud-group-title-wrap">
              <button type="button" class="bud-fund-link" data-bud-open-fund="${esc(ev)}" title="Open Fund details">${esc(term(ev))} <span>›</span></button>
              ${fundedPill}
            </div>
            ${groupSummary}
          </div>
          <div class="bud-cards-grid ${isSingle ? 'single' : ''}">${cards}</div>
        </div>
      `;
    }).join('');

    $('budgetGroups').querySelectorAll('[data-bud-open-fund]').forEach((btn) => {
      btn.addEventListener('click', () => openFundDetail(btn.getAttribute('data-bud-open-fund')));
    });
    $('budgetGroups').querySelectorAll('.settle-tx-row[data-tx-id]').forEach((row) => {
      row.addEventListener('click', () => {
        const tx = state.transactions.find((x) => x.id === row.getAttribute('data-tx-id'));
        if (tx) openTxDetailModal(tx);
      });
    });

    $('budgetGroups').querySelectorAll('[data-edit-bud]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.budgets.find((x) => x.id === btn.getAttribute('data-edit-bud'));
        if (b) openBudgetModal(b);
      });
    });
    $('budgetGroups').querySelectorAll('[data-exp-bud-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ev = btn.getAttribute('data-exp-bud-ev');
        const cat = btn.getAttribute('data-exp-bud-cat');
        openTxModal('Expense');
        setTimeout(() => {
          $('txEvent').value = ev;
          $('txCategory').value = cat;
          $('txAmount').focus();
        }, 100);
      });
    });
  }

  function switchBudgetSubTab(sub, clearDetail = false) {
    activeBudgetSubTab = sub === 'funds' ? 'funds' : 'budgets';
    if (clearDetail) activeFundDetailName = '';
    if ($('subTabBudgets')) $('subTabBudgets').classList.toggle('active', activeBudgetSubTab === 'budgets');
    if ($('subTabFunds')) $('subTabFunds').classList.toggle('active', activeBudgetSubTab === 'funds');
    if ($('budgetsPane')) $('budgetsPane').classList.toggle('hidden', activeBudgetSubTab !== 'budgets');
    if ($('fundsPane')) $('fundsPane').classList.toggle('hidden', activeBudgetSubTab !== 'funds');
    if (activeBudgetSubTab === 'funds') renderFunds(computeMetrics());
  }

  function openFundDetail(fundName) {
    if (!fundName) return;
    activeFundDetailName = fundName;
    fundDetailFilter = 'all';
    switchTab('events');
    switchBudgetSubTab('funds', false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function getFundStats(ev, m) {
    const openFundName = state.settings.opening_fund || state.lists.events[0] || 'General Fund';
    const opening = ev === openFundName ? m.openingTotal : 0;
    const txList = state.transactions
      .filter((tx) => (tx.event || 'General Fund') === ev)
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')));

    let income = 0, expense = 0, settledExp = 0, pendingExp = 0, transferIn = 0, transferOut = 0;
    const expByCat = {};
    for (const tx of txList) {
      const isInc = tx.type === 'Income';
      const amt = isInc ? num(tx.income || tx.amount) : num(tx.expense || tx.amount);
      if (isTransferTx(tx)) {
        if (isInc) transferIn += amt;
        else transferOut += amt;
      } else if (isInc) {
        income += amt;
      } else {
        expense += amt;
        if (tx.status === 'Pending') pendingExp += amt;
        else settledExp += amt;
        const c = tx.category || 'Other Expense';
        expByCat[c] = (expByCat[c] || 0) + amt;
      }
    }

    const totalFunded = opening + income + transferIn;
    const totalOut = expense + transferOut;
    const balance = totalFunded - totalOut;
    const budgetRows = state.budgets.filter((b) => (b.event || 'General Fund') === ev);
    const budgetPlanned = budgetRows.reduce((s, b) => s + num(b.estimated), 0);
    const budgetPct = budgetPlanned > 0 ? Math.round((expense / budgetPlanned) * 100) : 0;
    const hasActivity = txList.length > 0 || opening > 0 || budgetRows.length > 0;

    return {
      event: ev, opening, income, expense, settledExp, pendingExp,
      transferIn, transferOut, totalFunded, totalOut, balance,
      budgetRows, budgetPlanned, budgetPct, expByCat, txs: txList, hasActivity
    };
  }

  function renderFunds(m) {
    const overviewEl = $('fundsOverviewView');
    const detailEl = $('fundDetailView');
    if (!overviewEl || !detailEl) return;

    const fundNames = [...state.lists.events];
    for (const tx of state.transactions) {
      const ev = tx.event || 'General Fund';
      if (!fundNames.includes(ev)) fundNames.push(ev);
    }
    for (const b of state.budgets) {
      const ev = b.event || 'General Fund';
      if (!fundNames.includes(ev)) fundNames.push(ev);
    }

    const allStats = fundNames.map((ev) => getFundStats(ev, m));
    const activeStats = allStats.filter((s) => s.hasActivity);
    const emptyStats = allStats.filter((s) => !s.hasActivity);

    // Top overview KPIs
    const totFunded = activeStats.reduce((s, x) => s + x.totalFunded, 0);
    const totSpent = activeStats.reduce((s, x) => s + x.expense, 0);
    const totPend = activeStats.reduce((s, x) => s + x.pendingExp, 0);
    const totBal = activeStats.reduce((s, x) => s + x.balance, 0);
    const totAlloc = activeStats.reduce((s, x) => s + x.transferIn, 0);
    if ($('fundKpiCount')) $('fundKpiCount').textContent = String(activeStats.length);
    if ($('fundKpiSub')) $('fundKpiSub').textContent = `${allStats.length} total`;
    if ($('fundKpiFunded')) $('fundKpiFunded').textContent = fmt(totFunded);
    if ($('fundKpiFundedSub')) $('fundKpiFundedSub').textContent = totAlloc > 0 ? `Incl. ${fmt(totAlloc)} allocated` : `${t('openingPrefix')}: ${fmt(m.openingTotal)}`;
    if ($('fundKpiSpent')) $('fundKpiSpent').textContent = fmt(totSpent);
    if ($('fundKpiPendSub')) $('fundKpiPendSub').textContent = totPend > 0 ? `${t('pending')}: ${fmt(totPend)}` : t('settled');
    if ($('fundKpiBalance')) {
      $('fundKpiBalance').textContent = fmt(totBal);
      $('fundKpiBalance').style.color = totBal < 0 ? 'var(--exp)' : '';
    }
    if ($('fundKpiBalSub')) $('fundKpiBalSub').textContent = totBal >= 0 ? 'Available' : 'Deficit';

    const cardHtml = (st) => {
      const pct = st.budgetPlanned > 0 ? st.budgetPct : (st.totalFunded > 0 ? Math.round((st.totalOut / st.totalFunded) * 100) : 0);
      const barCls = st.budgetPlanned > 0
        ? (pct > 100 ? 'over' : (pct >= 80 ? 'warn' : 'ok'))
        : (st.balance < 0 ? 'over' : 'ok');
      const isNeg = st.balance < 0;
      return `
        <div class="fund-card" data-open-fund="${esc(st.event)}">
          <div class="fund-card-top">
            <div class="fund-card-name-wrap">
              <div class="fund-card-name">${esc(term(st.event))}</div>
              <div class="fund-card-tags">
                ${st.opening > 0 ? `<span class="fund-mini-pill open">${esc(t('openingTag'))}</span>` : ''}
                ${st.pendingExp > 0 ? `<span class="fund-mini-pill pend">${esc(t('pending'))}: ${fmt(st.pendingExp)}</span>` : ''}
                <span class="fund-mini-pill">${st.txs.length} ${esc(t('entries'))}</span>
              </div>
            </div>
            <span class="fund-card-chev">›</span>
          </div>
          <div class="fund-bal-row">
            <span class="fund-bal-lbl">${esc(t('fundBalanceLbl'))}</span>
            <strong class="fund-bal-val ${isNeg ? 'neg' : 'pos'}">${fmt(st.balance)}</strong>
          </div>
          <div class="progress-bar" style="height:7px;margin:2px 0"><div class="progress-fill ${barCls}" style="width:${Math.min(100, Math.max(0, pct))}%"></div></div>
          <div class="fund-meta-row">
            <div><small>${esc(t('allocatedLbl'))}</small><strong>${fmt(st.totalFunded)}</strong></div>
            <div><small>${esc(t('spent'))}</small><strong style="color:var(--exp)">${fmt(st.expense)}</strong></div>
            <div><small>${st.budgetPlanned > 0 ? esc(t('estBudget')) : esc(t('transfersCol'))}</small><strong>${st.budgetPlanned > 0 ? `${fmt(st.budgetPlanned)} (${st.budgetPct}%)` : fmt(st.transferIn - st.transferOut)}</strong></div>
          </div>
        </div>
      `;
    };

    const gridEl = $('fundsCardGrid');
    if (gridEl) {
      gridEl.innerHTML = !activeStats.length
        ? `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">🏦</div><p>${esc(t('fundTxEmpty'))}</p></div>`
        : activeStats.map(cardHtml).join('');
    }

    const emptyWrap = $('emptyFundsDetails');
    const emptyGrid = $('emptyFundsGrid');
    const emptySum = $('emptyFundsSummary');
    if (emptyWrap && emptyGrid && emptySum) {
      if (emptyStats.length) {
        emptyWrap.classList.remove('hidden');
        emptySum.textContent = `${t('emptyFundsToggle')} (${emptyStats.length})`;
        emptyGrid.innerHTML = emptyStats.map(cardHtml).join('');
      } else {
        emptyWrap.classList.add('hidden');
      }
    }

    $('fundsOverviewView').querySelectorAll('[data-open-fund]').forEach((card) => {
      card.addEventListener('click', () => openFundDetail(card.getAttribute('data-open-fund')));
    });

    // Show Detail View vs Overview View
    if (!activeFundDetailName) {
      overviewEl.classList.remove('hidden');
      detailEl.classList.add('hidden');
      return;
    }

    overviewEl.classList.add('hidden');
    detailEl.classList.remove('hidden');

    const st = getFundStats(activeFundDetailName, m);
    const barCls = st.budgetPlanned > 0
      ? (st.budgetPct > 100 ? 'over' : (st.budgetPct >= 80 ? 'warn' : 'ok'))
      : (st.balance < 0 ? 'over' : 'ok');

    // Funded breakdown subtitle
    const fundParts = [];
    if (st.opening > 0) fundParts.push(`Op ${fmt(st.opening)}`);
    if (st.income > 0) fundParts.push(`Inc ${fmt(st.income)}`);
    if (st.transferIn > 0) fundParts.push(`Alloc ${fmt(st.transferIn)}`);

    // Category spending breakdown
    const catEntries = Object.entries(st.expByCat).sort((a, b) => b[1] - a[1]);
    const maxCat = Math.max(1, ...catEntries.map((x) => x[1]));
    const catHtml = catEntries.length ? `
      <div class="card mt-xs">
        <div class="fund-sec-title">${esc(t('catBreakdownLbl'))}</div>
        <div class="fund-cat-bars">
          ${catEntries.map(([c, amt]) => `
            <div class="fund-cat-row">
              <div class="fund-cat-meta">
                <span>${esc(term(c))}</span>
                <strong>${fmt(amt)} <small>(${st.expense > 0 ? Math.round((amt / st.expense) * 100) : 0}%)</small></strong>
              </div>
              <div class="progress-bar" style="height:6px;margin:0"><div class="progress-fill ok" style="width:${(amt / maxCat) * 100}%"></div></div>
            </div>
          `).join('')}
        </div>
      </div>
    ` : '';

    // Budget items for this fund
    const budHtml = st.budgetRows.length ? `
      <div class="card mt-xs">
        <div class="section-head" style="margin:0 0 10px">
          <span class="fund-sec-title" style="margin:0">${esc(t('fundBudgetItemsLbl'))}</span>
          <button type="button" class="btn-secondary btn-sm-pad" id="fdAddBudgetBtn">${esc(t('setBudgetBtn'))}</button>
        </div>
        <div class="fund-bud-list">
          ${st.budgetRows.map((b) => {
            const act = st.txs.filter((tx) => budgetMatchesTx(b, tx)).reduce((s, tx) => s + num(tx.expense || tx.amount), 0);
            const est = num(b.estimated);
            const rem = est - act;
            const p = est > 0 ? Math.round((act / est) * 100) : 0;
            const cls = p > 100 ? 'over' : (p >= 80 ? 'warn' : 'ok');
            const fdFirstCat = isAllCatsBudget(b) ? (state.lists.expenseCategories[0] || '') : (splitBudgetCats(b.category)[0] || '');
            return `
              <div class="fund-bud-row">
                <div class="fund-bud-info">
                  <div class="fund-bud-title">${esc(formatBudgetCatsLabel(b.category))} <span class="bud-pct-pill ${cls}">${p}%</span></div>
                  <div class="fund-bud-sub">${fmt(act)} / ${fmt(est)} • <span class="${rem < 0 ? 'var-neg' : 'var-pos'}">${fmt(Math.abs(rem))} ${esc(rem < 0 ? t('overWord') : t('leftWord'))}</span></div>
                  <div class="progress-bar" style="height:5px;margin-top:5px"><div class="progress-fill ${cls}" style="width:${Math.min(100, p)}%"></div></div>
                </div>
                <div class="fund-bud-btns">
                  <button type="button" class="btn-secondary btn-sm-pad" data-fd-edit-bud="${esc(b.id)}">✏️</button>
                  <button type="button" class="btn-primary btn-sm-pad" data-fd-exp-cat="${esc(fdFirstCat)}">+ Exp</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    // Filter transactions for this fund
    const filteredTxs = st.txs.filter((tx) => {
      if (fundDetailFilter === 'income') return !isTransferTx(tx) && tx.type === 'Income';
      if (fundDetailFilter === 'expense') return !isTransferTx(tx) && tx.type === 'Expense';
      if (fundDetailFilter === 'transfers') return isTransferTx(tx);
      if (fundDetailFilter === 'pending') return !isTransferTx(tx) && tx.type === 'Expense' && tx.status === 'Pending';
      return true;
    });

    const fCounts = {
      all: st.txs.length,
      income: st.txs.filter((tx) => !isTransferTx(tx) && tx.type === 'Income').length,
      expense: st.txs.filter((tx) => !isTransferTx(tx) && tx.type === 'Expense').length,
      transfers: st.txs.filter((tx) => isTransferTx(tx)).length,
      pending: st.txs.filter((tx) => !isTransferTx(tx) && tx.type === 'Expense' && tx.status === 'Pending').length
    };

    const pill = (key, label) => `<button type="button" class="fd-pill ${fundDetailFilter === key ? 'active' : ''}" data-fd-filter="${key}">${esc(label)} <span>${fCounts[key]}</span></button>`;

    detailEl.innerHTML = `
      <div class="fund-detail-head">
        <button type="button" class="btn-secondary btn-sm-pad" id="fundBackBtn">${esc(t('backToFunds'))}</button>
        <div class="fund-detail-title-row">
          <h2>${esc(term(st.event))}</h2>
          ${st.opening > 0 ? `<span class="fund-mini-pill open">${esc(t('openingTag'))}: ${fmt(st.opening)}</span>` : ''}
          ${st.transferOut > 0 ? `<span class="fund-mini-pill">Out: ${fmt(st.transferOut)}</span>` : ''}
        </div>
        <div class="fund-action-row">
          <button type="button" class="btn-secondary btn-sm-pad" id="fdAddIncBtn">+ ${esc(t('income'))}</button>
          <button type="button" class="btn-primary btn-sm-pad" id="fdAddExpBtn">+ ${esc(t('expense'))}</button>
          <button type="button" class="btn-secondary btn-sm-pad" id="fdAllocBtn">${esc(t('allocateCash'))}</button>
          <button type="button" class="btn-secondary btn-sm-pad" id="fdReportBtn">${esc(t('viewReportBtn'))}</button>
        </div>
      </div>

      <div class="kpi-grid budget-kpi-grid">
        <div class="kpi-card ${st.balance < 0 ? 'expense' : 'balance'}">
          <span class="kpi-label">${esc(t('fundBalanceLbl'))}</span>
          <strong class="kpi-value" style="${st.balance < 0 ? 'color:var(--exp)' : ''}">${fmt(st.balance)}</strong>
          <small class="kpi-sub">${st.transferOut > 0 ? `After ${fmt(st.transferOut)} transferred out` : (st.balance >= 0 ? 'Available' : 'Deficit')}</small>
        </div>
        <div class="kpi-card income">
          <span class="kpi-label">${esc(t('totalFundedLbl'))}</span>
          <strong class="kpi-value">${fmt(st.totalFunded)}</strong>
          <small class="kpi-sub">${fundParts.length ? esc(fundParts.join(' • ')) : '—'}</small>
        </div>
        <div class="kpi-card expense">
          <span class="kpi-label">${esc(t('kpiActualSpent'))}</span>
          <strong class="kpi-value">${fmt(st.expense)}</strong>
          <small class="kpi-sub">${st.pendingExp > 0 ? `${esc(t('pending'))}: ${fmt(st.pendingExp)}` : `${esc(t('settled'))}: ${fmt(st.settledExp)}`}</small>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">${esc(t('kpiBudgetProgress'))}</span>
          ${st.budgetPlanned > 0 ? `
            <strong class="kpi-value">${st.budgetPct}%</strong>
            <div class="progress-bar" style="height:6px;margin:4px 0"><div class="progress-fill ${barCls}" style="width:${Math.min(100, st.budgetPct)}%"></div></div>
            <small class="kpi-sub">${fmt(st.expense)} / ${fmt(st.budgetPlanned)}</small>
          ` : `
            <div class="muted-note" style="margin:6px 0">${esc(t('noBudgetSet'))}</div>
            <button type="button" class="btn-secondary btn-sm-pad" id="fdSetFirstBudBtn">${esc(t('setBudgetBtn'))}</button>
          `}
        </div>
      </div>

      ${catHtml}
      ${budHtml}

      <div class="card mt-xs">
        <div class="fund-tx-head">
          <span class="fund-sec-title" style="margin:0">${esc(t('navTransactions'))} (${filteredTxs.length})</span>
          <div class="fd-pills-row">
            ${pill('all', t('allFilter'))}
            ${pill('income', t('income'))}
            ${pill('expense', t('expense'))}
            ${fCounts.transfers ? pill('transfers', t('transfersFilter')) : ''}
            ${fCounts.pending ? pill('pending', t('pending')) : ''}
          </div>
        </div>
        <div id="fdTxList" class="tx-list mt-xs">
          ${filteredTxs.length ? filteredTxs.map(renderTxItemHtml).join('') : `<div class="empty-state"><p>${esc(t('fundTxEmpty'))}</p></div>`}
        </div>
      </div>
    `;

    $('fundBackBtn').addEventListener('click', () => {
      activeFundDetailName = '';
      renderFunds(computeMetrics());
    });
    $('fdAddIncBtn').addEventListener('click', () => {
      openTxModal('Income');
      setTimeout(() => { $('txEvent').value = st.event; $('txAmount').focus(); }, 100);
    });
    $('fdAddExpBtn').addEventListener('click', () => {
      openTxModal('Expense');
      setTimeout(() => { $('txEvent').value = st.event; $('txAmount').focus(); }, 100);
    });
    $('fdAllocBtn').addEventListener('click', () => {
      openAllocateModal();
      setTimeout(() => { if ($('allocToFund')) $('allocToFund').value = st.event; }, 100);
    });
    $('fdReportBtn').addEventListener('click', () => {
      if ($('repScope')) $('repScope').value = st.event;
      switchTab('report');
      renderReport(computeMetrics());
    });
    if ($('fdSetFirstBudBtn')) {
      $('fdSetFirstBudBtn').addEventListener('click', () => {
        openBudgetModal(null);
        setTimeout(() => { $('budEvent').value = st.event; }, 100);
      });
    }
    if ($('fdAddBudgetBtn')) {
      $('fdAddBudgetBtn').addEventListener('click', () => {
        openBudgetModal(null);
        setTimeout(() => { $('budEvent').value = st.event; }, 100);
      });
    }
    detailEl.querySelectorAll('[data-fd-edit-bud]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const b = state.budgets.find((x) => x.id === btn.getAttribute('data-fd-edit-bud'));
        if (b) openBudgetModal(b);
      });
    });
    detailEl.querySelectorAll('[data-fd-exp-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.getAttribute('data-fd-exp-cat');
        openTxModal('Expense');
        setTimeout(() => { $('txEvent').value = st.event; $('txCategory').value = cat; $('txAmount').focus(); }, 100);
      });
    });
    detailEl.querySelectorAll('[data-fd-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        fundDetailFilter = btn.getAttribute('data-fd-filter');
        renderFunds(computeMetrics());
      });
    });
    bindTxClicks($('fdTxList'));
  }

  function personInitials(name) {
    const clean = String(name || '').replace(/[()]/g, '').trim();
    if (!clean) return '?';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function renderSettlements(m) {
    $('settleTotalPending').textContent = fmt(m.pendingExpense);
    const allMembers = Object.values(m.byMember).sort((a, b) => b.pending - a.pending || b.spent - a.spent);
    const pendCountMembers = allMembers.filter((x) => x.pending > 0).length;
    const clearCountMembers = allMembers.length - pendCountMembers;

    if ($('duesToolbar')) {
      $('duesToolbar').innerHTML = allMembers.length ? `
        <div class="fd-pills-row">
          <button type="button" class="fd-pill ${duesFilter === 'all' ? 'active' : ''}" data-dues-filter="all">${esc(t('allFilter'))} <span>${allMembers.length}</span></button>
          <button type="button" class="fd-pill ${duesFilter === 'pending' ? 'active' : ''}" data-dues-filter="pending">${esc(t('pending'))} <span>${pendCountMembers}</span></button>
          <button type="button" class="fd-pill ${duesFilter === 'cleared' ? 'active' : ''}" data-dues-filter="cleared">${esc(t('clear'))} <span>${clearCountMembers}</span></button>
        </div>
        <button type="button" class="inline-link-btn people-toggle-all" id="duesToggleAllBtn">${esc(config.lang === 'ml' ? 'എല്ലാം തുറക്കുക' : 'Expand all')}</button>
      ` : '';
      $('duesToolbar').querySelectorAll('[data-dues-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          duesFilter = btn.getAttribute('data-dues-filter');
          renderSettlements(computeMetrics());
        });
      });
      const tBtn = $('duesToggleAllBtn');
      if (tBtn) {
        tBtn.addEventListener('click', () => {
          const cards = [...$('settlementsList').querySelectorAll('details.pcard')];
          const anyClosed = cards.some((d) => !d.open);
          cards.forEach((d) => { d.open = anyClosed; });
          tBtn.textContent = anyClosed ? (config.lang === 'ml' ? 'എല്ലാം അടയ്ക്കുക' : 'Collapse all') : (config.lang === 'ml' ? 'എല്ലാം തുറക്കുക' : 'Expand all');
        });
      }
    }

    const members = allMembers.filter((mb) => {
      if (duesFilter === 'pending') return mb.pending > 0;
      if (duesFilter === 'cleared') return mb.pending <= 0;
      return true;
    });

    if (!members.length) {
      $('settlementsList').innerHTML = `<div class="empty-state"><div class="empty-icon">🤝</div><p>${esc(t('emptySettle'))}</p></div>`;
    } else {
      $('settlementsList').innerHTML = members.map((mb) => {
        const mNameLow = String(mb.name || '').trim().toLowerCase();
        const memberTxs = state.transactions
          .filter((tx) => !isTransferTx(tx) && String(tx.paidBy || '').trim().toLowerCase() === mNameLow)
          .sort((a, b) => {
            const ap = a.type === 'Expense' && a.status === 'Pending' ? 0 : 1;
            const bp = b.type === 'Expense' && b.status === 'Pending' ? 0 : 1;
            if (ap !== bp) return ap - bp;
            return String(b.date || '').localeCompare(String(a.date || ''));
          });

        const settledExps = memberTxs.filter((tx) => tx.type === 'Expense' && tx.status !== 'Pending');
        const reimbRecords = settledExps.map((tx) => {
          const meta = parseReimbMeta(tx);
          return {
            tx,
            amt: num(tx.expense || tx.amount),
            date: meta.reimbDate || tx.date || '',
            sortKey: (meta.hasStamp ? '1_' : '0_') + (tx.updatedAt || meta.reimbDate || tx.date || ''),
            isPartial: meta.isPartial,
            isDonation: meta.isDonation,
            hasStamp: meta.hasStamp,
            mode: tx.paymentMode || 'Cash'
          };
        }).sort((a, b) => String(b.sortKey).localeCompare(String(a.sortKey)));
        const lastReimb = reimbRecords.find((r) => r.hasStamp) || null;
        const hasDue = mb.pending > 0;

        const txRowsHtml = memberTxs.map((tx) => {
          const isInc = tx.type === 'Income';
          const amt = isInc ? num(tx.income || tx.amount) : num(tx.expense || tx.amount);
          const isPend = !isInc && tx.status === 'Pending';
          const meta = (!isInc && !isPend) ? parseReimbMeta(tx) : { hasStamp: false, isPartial: false, isDonation: false, reimbDate: '' };
          const statusCls = isPend ? 'pending' : (meta.isDonation ? 'donated' : (isInc ? 'inc' : 'settled'));
          const statusLbl = isPend
            ? t('pending')
            : (isInc
              ? t('income')
              : (meta.isDonation
                ? (meta.isPartial ? 'Donated (Partial)' : 'Donated')
                : (meta.isPartial ? `${t('settled')} (Partial)` : t('settled'))));
          return `
            <div class="pcard-tx-row" data-tx-id="${esc(tx.id)}">
              <div class="pcard-tx-main">
                <div class="pcard-tx-title">${esc(tx.description || term(tx.category) || '—')}</div>
                <div class="pcard-tx-meta">
                  <span>${esc(tx.date || '—')}</span>
                  <span>• ${esc(term(tx.category))}</span>
                  ${!isInc ? `<span>• ${esc(term(tx.paymentMode || 'Cash'))}</span>` : ''}
                  <span class="settle-st-pill ${statusCls}">${esc(statusLbl)}</span>
                  ${meta.hasStamp && meta.reimbDate ? `<span class="settle-reimb-date">${meta.isDonation ? 'Donated' : 'Paid'} ${esc(meta.reimbDate)}</span>` : ''}
                  ${tx.billPhotoUrl ? `<span class="settle-bill-dot">📎</span>` : ''}
                </div>
              </div>
              <div class="pcard-tx-right">
                <span class="pcard-tx-amt ${isInc ? 'inc-color' : ''}">${isInc ? '+' : ''}${fmt(amt)}</span>
                ${isPend ? `<button type="button" class="btn-mini-settle" data-settle-id="${esc(tx.id)}" data-settle-owner="${esc(mb.name)}">✓ Settle</button>` : ''}
                ${!isInc && !isPend ? `<button type="button" class="btn-mini-undo" data-undo-settle="${esc(tx.id)}" title="Undo / reverse">↩ Undo</button>` : ''}
                <span class="settle-row-chev">›</span>
              </div>
            </div>
          `;
        }).join('');

        return `
          <details class="pcard ${hasDue ? 'due' : 'clear'}">
            <summary class="pcard-head">
              <div class="pcard-top">
                <div class="pcard-id">
                  <div class="pcard-avatar ${hasDue ? 'due' : 'clear'}">${esc(personInitials(mb.name))}</div>
                  <div class="pcard-title-wrap">
                    <div class="pcard-name">${esc(mb.name)}</div>
                    <div class="pcard-sub">${memberTxs.length} ${esc(t('entries'))}${lastReimb ? ` • ${esc(config.lang === 'ml' ? 'അവസാനം' : 'Last')} ${lastReimb.isDonation ? (config.lang === 'ml' ? 'സംഭാവന' : 'donated') : (config.lang === 'ml' ? 'നൽകിയത്' : 'paid')}: <strong>${fmt(lastReimb.amt)}</strong>${lastReimb.date ? ` (${esc(lastReimb.date)})` : ''}` : ''}</div>
                  </div>
                </div>
                <div class="pcard-amt-col">
                  ${hasDue
                    ? `<small class="pcard-amt-lbl due">${esc(config.lang === 'ml' ? 'ബാക്കി' : 'DUE')}</small><strong class="pcard-amt due">${fmt(mb.pending)}</strong>`
                    : `<span class="settle-clear">${esc(t('clear'))} ✓</span>`}
                </div>
                <span class="pcard-chev">▾</span>
              </div>
              <div class="pcard-stats-bar">
                <div class="pcard-stats">
                  <span><small>${esc(t('spent'))}</small><strong>${fmt(mb.spent)}</strong></span>
                  <span><small>${esc(t('settled'))}</small><strong style="color:var(--inc)">${fmt(mb.settled)}</strong></span>
                  ${mb.given > 0 ? `<span><small>${esc(t('contributed'))}</small><strong style="color:var(--inc)">${fmt(mb.given)}</strong></span>` : ''}
                </div>
                ${hasDue ? `<button class="btn-sm pcard-act-btn" type="button" data-settle-member="${esc(mb.name)}">${esc(t('markSettled'))}</button>` : ''}
              </div>
            </summary>
            <div class="pcard-body">
              <div class="pcard-body-head">
                <span>${esc(t('navTransactions'))} (${memberTxs.length})</span>
                <span class="pcard-body-hint">${esc(config.lang === 'ml' ? 'കാണാൻ / മാറ്റാൻ ടാപ്പ് ചെയ്യുക' : 'Tap any row to view / edit')}</span>
              </div>
              ${txRowsHtml}
            </div>
          </details>
        `;
      }).join('');

      $('settlementsList').querySelectorAll('[data-settle-member]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openSettleModal(btn.getAttribute('data-settle-member'));
        });
      });
      $('settlementsList').querySelectorAll('[data-settle-id]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          openSettleModal(btn.getAttribute('data-settle-owner'), btn.getAttribute('data-settle-id'));
        });
      });
      $('settlementsList').querySelectorAll('[data-undo-settle]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          handleUndoReimbursement(btn.getAttribute('data-undo-settle'));
        });
      });
      $('settlementsList').querySelectorAll('.pcard-tx-row').forEach((row) => {
        row.addEventListener('click', () => {
          const tx = state.transactions.find((x) => x.id === row.getAttribute('data-tx-id'));
          if (tx) openTxDetailModal(tx);
        });
      });
    }

    // Donors & Contributions pane (derived from Income transactions with Paid By / Donor name)
    const donorsMap = {};
    let totalDonated = 0;
    for (const tx of state.transactions) {
      if (tx.type !== 'Income') continue;
      const amt = num(tx.income || tx.amount);
      if (amt <= 0) continue;
      const name = String(tx.paidBy || '').trim();
      const cat = String(tx.category || '').trim();
      if (cat === 'Fund Allocation' || String(tx.paidBy || '').trim() === 'Treasury Transfer') continue;
      const isDonation = /donat|sponsor|pledge|tithe|gift/i.test(cat);
      if (!name && !isDonation) continue;
      const key = name || '(Anonymous Donor)';
      if (!donorsMap[key]) donorsMap[key] = { name: key, total: 0, count: 0, events: new Set(), cats: new Set(), txs: [] };
      donorsMap[key].total += amt;
      donorsMap[key].count++;
      donorsMap[key].events.add(tx.event || 'General Fund');
      if (cat) donorsMap[key].cats.add(cat);
      donorsMap[key].txs.push(tx);
      totalDonated += amt;
    }
    const donors = Object.values(donorsMap).sort((a, b) => b.total - a.total);
    if ($('donorsTotalAmt')) $('donorsTotalAmt').textContent = fmt(totalDonated);
    if ($('donorsCountSub')) $('donorsCountSub').textContent = `${donors.length} ${t('donorsCountSuffix')}`;

    if ($('donorsToolbar')) {
      $('donorsToolbar').innerHTML = donors.length ? `
        <span class="muted-note" style="font-weight:600">${donors.length} ${esc(t('donorsCountSuffix'))}</span>
        <button type="button" class="inline-link-btn people-toggle-all" id="donorsToggleAllBtn">${esc(config.lang === 'ml' ? 'എല്ലാം തുറക്കുക' : 'Expand all')}</button>
      ` : '';
      const dtBtn = $('donorsToggleAllBtn');
      if (dtBtn) {
        dtBtn.addEventListener('click', () => {
          const cards = [...$('donorsList').querySelectorAll('details.pcard')];
          const anyClosed = cards.some((d) => !d.open);
          cards.forEach((d) => { d.open = anyClosed; });
          dtBtn.textContent = anyClosed ? (config.lang === 'ml' ? 'എല്ലാം അടയ്ക്കുക' : 'Collapse all') : (config.lang === 'ml' ? 'എല്ലാം തുറക്കുക' : 'Expand all');
        });
      }
    }

    if ($('donorsList')) {
      $('donorsList').innerHTML = !donors.length
        ? `<div class="empty-state"><div class="empty-icon">🙏</div><p>${esc(t('emptyDonors'))}</p></div>`
        : donors.map((d) => {
          const dRows = d.txs
            .slice()
            .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
            .map((tx) => {
              const isFromReimb = String(tx.notes || '').includes('Converted from pending reimbursement');
              return `
                <div class="pcard-tx-row" data-tx-id="${esc(tx.id)}">
                  <div class="pcard-tx-main">
                    <div class="pcard-tx-title">${esc(tx.description || term(tx.category) || '—')}</div>
                    <div class="pcard-tx-meta">
                      <span>${esc(tx.date || '—')}</span>
                      <span>• ${esc(term(tx.event || 'General Fund'))}</span>
                      <span class="settle-st-pill ${isFromReimb ? 'donated' : 'inc'}">${esc(term(tx.category))}</span>
                    </div>
                  </div>
                  <div class="pcard-tx-right">
                    <span class="pcard-tx-amt inc-color">+${fmt(num(tx.income || tx.amount))}</span>
                    <span class="settle-row-chev">›</span>
                  </div>
                </div>
              `;
            }).join('');
          const catSummary = [...d.cats].map(term).map(esc).join(', ');
          const evSummary = [...d.events].map(term).map(esc).join(', ');
          return `
            <details class="pcard donor">
              <summary class="pcard-head">
                <div class="pcard-top">
                  <div class="pcard-id">
                    <div class="pcard-avatar donor">${esc(personInitials(d.name))}</div>
                    <div class="pcard-title-wrap">
                      <div class="pcard-name">${esc(d.name)}</div>
                      <div class="pcard-sub">${d.count} ${esc(t('contributionsWord'))} • ${catSummary}</div>
                    </div>
                  </div>
                  <div class="pcard-amt-col">
                    <small class="pcard-amt-lbl donor">${esc(config.lang === 'ml' ? 'നൽകിയത്' : 'GIVEN')}</small>
                    <strong class="pcard-amt donor">${fmt(d.total)}</strong>
                  </div>
                  <span class="pcard-chev">▾</span>
                </div>
                <div class="pcard-tags-line">${[...d.events].map((ev) => `<span class="fund-mini-pill">${esc(term(ev))}</span>`).join('')}</div>
              </summary>
              <div class="pcard-body">
                <div class="pcard-body-head">
                  <span>${esc(t('contributionsWord'))} (${d.count})</span>
                  <span class="pcard-body-hint">${esc(config.lang === 'ml' ? 'കാണാൻ / മാറ്റാൻ ടാപ്പ് ചെയ്യുക' : 'Tap any row to view / edit')}</span>
                </div>
                ${dRows}
              </div>
            </details>
          `;
        }).join('');
      $('donorsList').querySelectorAll('.pcard-tx-row').forEach((row) => {
        row.addEventListener('click', () => {
          const tx = state.transactions.find((x) => x.id === row.getAttribute('data-tx-id'));
          if (tx) openTxDetailModal(tx);
        });
      });
    }
  }

  const DEFAULT_REPORT_SECS = {
    summary: true, recon: true, pending: true, funds: false, budget: false, donors: false, tx: true, notes: false, sigs: true
  };
  let reportStyle = (config.reportStyle === 'modern') ? 'modern' : 'classic';

  function getReportContext() {
    const scope = ($('repScope') && $('repScope').value) || '';
    const category = ($('repCategory') && $('repCategory').value) || '';
    const tag = ($('repTag') && $('repTag').value) || '';
    const preset = ($('repPreset') && $('repPreset').value) || 'all';
    const from = ($('repFrom') && $('repFrom').value) || '';
    const to = ($('repTo') && $('repTo').value) || '';
    const includeSummary = !$('repIncSummary') || $('repIncSummary').checked;
    const includeRecon = !$('repIncRecon') || $('repIncRecon').checked;
    const includePending = !$('repIncPending') || $('repIncPending').checked;
    const includeFunds = !!($('repIncFunds') && $('repIncFunds').checked);
    const includeBudget = !!($('repIncBudget') && $('repIncBudget').checked);
    const includeDonors = !!($('repIncludeDonors') && $('repIncludeDonors').checked);
    const includeTx = !$('repIncludeTx') || $('repIncludeTx').checked;
    const includeNotes = !!($('repIncludeNotes') && $('repIncludeNotes').checked);
    const includeSigs = !$('repIncSigs') || $('repIncSigs').checked;

    const filteredTx = state.transactions.filter((tx) => {
      if (scope && tx.event !== scope) return false;
      if (category && tx.category !== category) return false;
      if (tag && !splitTags(tx.tags).some((tg) => tg.toLowerCase() === tag.toLowerCase())) return false;
      if (from && tx.date && tx.date < from) return false;
      if (to && tx.date && tx.date > to) return false;
      return true;
    }).sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    const isCombined = !scope && !category && !tag && !from && !to;
    const includeOpening = !scope && !category && !tag && (preset === 'all' || preset === 'settings');
    const periodLabel = (from || to)
      ? `${from || 'Start'} to ${to || 'Present'}`
      : (preset === 'settings' ? `${state.settings.period_from} to ${state.settings.period_to}` : 'All Dates');

    return {
      scope, category, tag, preset, from, to,
      includeSummary, includeRecon, includePending, includeFunds, includeBudget,
      includeDonors, includeTx, includeNotes, includeSigs,
      filteredTx, isCombined, includeOpening, periodLabel
    };
  }

  function saveReportPrefs() {
    config.reportStyle = reportStyle;
    config.reportSections = {
      summary: !!($('repIncSummary') && $('repIncSummary').checked),
      recon: !!($('repIncRecon') && $('repIncRecon').checked),
      pending: !!($('repIncPending') && $('repIncPending').checked),
      funds: !!($('repIncFunds') && $('repIncFunds').checked),
      budget: !!($('repIncBudget') && $('repIncBudget').checked),
      donors: !!($('repIncludeDonors') && $('repIncludeDonors').checked),
      tx: !!($('repIncludeTx') && $('repIncludeTx').checked),
      notes: !!($('repIncludeNotes') && $('repIncludeNotes').checked),
      sigs: !!($('repIncSigs') && $('repIncSigs').checked)
    };
    saveConfig();
  }

  function applyReportPrefsToUI() {
    const secs = { ...DEFAULT_REPORT_SECS, ...(config.reportSections || {}) };
    if ($('repIncSummary')) $('repIncSummary').checked = !!secs.summary;
    if ($('repIncRecon')) $('repIncRecon').checked = !!secs.recon;
    if ($('repIncPending')) $('repIncPending').checked = !!secs.pending;
    if ($('repIncFunds')) $('repIncFunds').checked = !!secs.funds;
    if ($('repIncBudget')) $('repIncBudget').checked = !!secs.budget;
    if ($('repIncludeDonors')) $('repIncludeDonors').checked = !!secs.donors;
    if ($('repIncludeTx')) $('repIncludeTx').checked = !!secs.tx;
    if ($('repIncludeNotes')) $('repIncludeNotes').checked = !!secs.notes;
    if ($('repIncSigs')) $('repIncSigs').checked = !!secs.sigs;
    if ($('repStyleClassicBtn')) $('repStyleClassicBtn').classList.toggle('active', reportStyle === 'classic');
    if ($('repStyleModernBtn')) $('repStyleModernBtn').classList.toggle('active', reportStyle === 'modern');
  }

  function applyReportPreset() {
    const preset = $('repPreset').value;
    const now = new Date();
    const y = now.getFullYear();
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
    if (preset === 'all') {
      $('repFrom').value = '';
      $('repTo').value = '';
    } else if (preset === 'settings') {
      $('repFrom').value = state.settings.period_from || '';
      $('repTo').value = state.settings.period_to || '';
    } else if (preset === 'year') {
      $('repFrom').value = `${y}-01-01`;
      $('repTo').value = `${y}-12-31`;
    } else if (preset === 'month') {
      $('repFrom').value = `${y}-${mo}-01`;
      $('repTo').value = `${y}-${mo}-${String(lastDay).padStart(2, '0')}`;
    }
    renderReport();
  }

  function renderReport() {
    const ctx = getReportContext();
    const m = computeMetrics(ctx.filteredTx, ctx.includeOpening);
    const s = state.settings;
    if ($('repMatchCount')) $('repMatchCount').textContent = `${ctx.filteredTx.length} ${t('entries')}`;

    const churchTitle = s.church_name || 'Church / Parish Name';
    const orgTitle = String(s.movement_name || '').trim();
    const scopeParts = [];
    if (ctx.scope) scopeParts.push(term(ctx.scope));
    if (ctx.category) scopeParts.push(`${t('category')}: ${term(ctx.category)}`);
    if (ctx.tag) scopeParts.push(`#${ctx.tag}`);
    const chipEl = $('repActiveFilterChip');
    if (chipEl) {
      const chipParts = [];
      if (ctx.scope) chipParts.push(term(ctx.scope));
      if (ctx.category) chipParts.push(term(ctx.category));
      if (ctx.tag) chipParts.push(`#${ctx.tag}`);
      if (ctx.from || ctx.to) chipParts.push(ctx.periodLabel);
      chipEl.textContent = chipParts.length ? chipParts.join(' • ') : (config.lang === 'ml' ? 'എല്ലാം' : 'All');
    }
    const reportSubLine = s.report_title || 'Income & Expense Statement';
    const incCats = Object.entries(m.incByCat).sort((a, b) => b[1] - a[1]);
    const expCats = Object.entries(m.expByCat).sort((a, b) => b[1] - a[1]);
    const totalReceipts = m.openingTotal + m.totalIncome;
    const totalPaymentsWithClosing = m.totalExpense + m.netBalance;
    const pendingMembers = Object.values(m.byMember).filter((x) => x.pending > 0);
    const scopedBudgets = ctx.tag ? [] : state.budgets.filter((b) => {
      if (ctx.scope && b.event !== ctx.scope) return false;
      if (!ctx.category) return true;
      if (isAllCatsBudget(b)) return true;
      return splitBudgetCats(b.category).some((c) => c.toLowerCase() === ctx.category.toLowerCase());
    });

    const openFundTag = s.opening_fund ? ` (${esc(term(s.opening_fund))})` : '';
    const openingRows = ctx.includeOpening ? `
      <tr><td>${esc(t('openingBal'))} — ${esc(t('modeCash'))}${openFundTag}</td><td class="num">${fmt(m.openCash)}</td></tr>
      <tr><td>${esc(t('openingBal'))} — ${esc(t('modeGpay'))}${openFundTag}</td><td class="num">${fmt(m.openGpay)}</td></tr>
      <tr><td>${esc(t('openingBal'))} — ${esc(t('modeBank'))}${openFundTag}</td><td class="num">${fmt(m.openBank)}</td></tr>
    ` : '';

    const isClassic = reportStyle === 'classic';
    const paperEl = $('printableReport');
    if (paperEl) paperEl.classList.toggle('classic', isClassic);

    const summarySection = ctx.includeSummary ? (isClassic ? `
      <div class="cl-sec-head">${esc(t('receipts'))} & ${esc(t('payments'))}</div>
      <div class="rep-two-col cl-t-account">
        <table class="rep-table cl-table">
          <thead><tr><th class="th-inc">${esc(t('receipts'))} (Dr.)</th><th class="num th-inc">${esc(t('amount'))}</th></tr></thead>
          <tbody>
            ${openingRows}
            ${incCats.length ? incCats.map(([c, v]) => `<tr><td>${esc(term(c))}</td><td class="num">${fmt(v)}</td></tr>`).join('') : (!ctx.includeOpening ? `<tr><td class="muted-td">—</td><td class="num">${fmt(0)}</td></tr>` : '')}
            <tr class="rep-total"><td>${esc(t('totReceipts'))}</td><td class="num">${fmt(totalReceipts)}</td></tr>
          </tbody>
        </table>
        <table class="rep-table cl-table">
          <thead><tr><th class="th-exp">${esc(t('payments'))} (Cr.)</th><th class="num th-exp">${esc(t('amount'))}</th></tr></thead>
          <tbody>
            ${expCats.length ? expCats.map(([c, v]) => `<tr><td>${esc(term(c))}</td><td class="num">${fmt(v)}</td></tr>`).join('') : `<tr><td class="muted-td">—</td><td class="num">${fmt(0)}</td></tr>`}
            <tr class="cl-bal-row"><td><strong>${esc(t('closingNet'))}</strong></td><td class="num"><strong>${fmt(m.netBalance)}</strong></td></tr>
            <tr class="rep-total"><td>${esc(t('totPayments'))}</td><td class="num">${fmt(totalPaymentsWithClosing)}</td></tr>
          </tbody>
        </table>
      </div>
    ` : `
      <div class="rep-two-col">
        <table class="rep-table">
          <thead><tr><th class="th-inc">${esc(t('receipts'))}</th><th class="num th-inc">${esc(t('amount'))}</th></tr></thead>
          <tbody>
            ${openingRows}
            <tr class="rep-subhdr"><td colspan="2">${esc(t('incByCat'))}</td></tr>
            ${incCats.length ? incCats.map(([c, v]) => `<tr><td>${esc(term(c))}</td><td class="num">${fmt(v)}</td></tr>`).join('') : `<tr><td style="color:#94a3b8">—</td><td class="num">${fmt(0)}</td></tr>`}
            <tr class="rep-total"><td>${esc(t('totReceipts'))}</td><td class="num">${fmt(totalReceipts)}</td></tr>
          </tbody>
        </table>
        <table class="rep-table">
          <thead><tr><th class="th-exp">${esc(t('payments'))}</th><th class="num th-exp">${esc(t('amount'))}</th></tr></thead>
          <tbody>
            <tr class="rep-subhdr"><td colspan="2">${esc(t('expByCat'))}</td></tr>
            ${expCats.length ? expCats.map(([c, v]) => `<tr><td>${esc(term(c))}</td><td class="num">${fmt(v)}</td></tr>`).join('') : `<tr><td style="color:#94a3b8">—</td><td class="num">${fmt(0)}</td></tr>`}
            <tr><td><strong>${esc(t('closingNet'))}</strong></td><td class="num"><strong>${fmt(m.netBalance)}</strong></td></tr>
            <tr class="rep-total"><td>${esc(t('totPayments'))}</td><td class="num">${fmt(totalPaymentsWithClosing)}</td></tr>
          </tbody>
        </table>
      </div>
    `) : '';

    const activeEventRows = Object.values(m.byEvent).filter((e) => e.income > 0 || e.expense > 0 || e.transferIn > 0 || e.transferOut > 0);
    const fundsSection = (ctx.includeFunds && !ctx.scope && !ctx.category && !ctx.tag && activeEventRows.length) ? `
      ${isClassic ? `<div class="cl-sec-head">${esc(t('eventSummary'))}</div>` : ''}
      <div class="rep-table-scroll"><table class="rep-table ${isClassic ? 'cl-table' : ''}">
        <thead><tr><th>${esc(t('eventSummary'))}</th><th class="num">${esc(t('income'))}</th><th class="num">${esc(t('expense'))}</th>${m.totalTransfers > 0 ? `<th class="num">${esc(t('transfersCol'))}</th>` : ''}<th class="num">${esc(t('pending'))}</th><th class="num">${esc(t('bal'))}</th></tr></thead>
        <tbody>
          ${activeEventRows.map((e) => {
            const netTr = e.transferIn - e.transferOut;
            return `<tr><td><strong>${esc(term(e.event))}</strong></td><td class="num"${isClassic ? '' : ' style="color:var(--inc)"'}>${fmt(e.income)}</td><td class="num"${isClassic ? '' : ' style="color:var(--exp)"'}>${fmt(e.expense)}</td>${m.totalTransfers > 0 ? `<td class="num"${isClassic ? '' : ' style="color:var(--bal)"'}>${netTr === 0 ? '—' : (netTr > 0 ? '+' : '') + fmt(netTr)}</td>` : ''}<td class="num">${fmt(e.pendingExp)}</td><td class="num"><strong>${fmt(e.income + netTr - e.expense)}</strong></td></tr>`;
          }).join('')}
          <tr class="rep-total"><td>${esc(t('total'))}</td><td class="num">${fmt(m.totalIncome)}</td><td class="num">${fmt(m.totalExpense)}</td>${m.totalTransfers > 0 ? `<td class="num">${fmt(0)}</td>` : ''}<td class="num">${fmt(m.pendingExpense)}</td><td class="num">${fmt(m.totalIncome - m.totalExpense)}</td></tr>
        </tbody>
      </table></div>
    ` : '';

    const budgetSection = (ctx.includeBudget && scopedBudgets.length) ? `
      ${isClassic ? `<div class="cl-sec-head">${esc(t('eventBudgetTitle'))}</div>` : ''}
      <div class="rep-table-scroll"><table class="rep-table ${isClassic ? 'cl-table' : ''}">
        <thead><tr><th>${esc(t('eventBudgetTitle'))}</th><th class="num">${esc(t('estBudget'))}</th><th class="num">${esc(t('actual'))}</th><th class="num">${esc(t('variance'))}</th><th class="num">%</th></tr></thead>
        <tbody>
          ${scopedBudgets.map((b) => {
            const act = ctx.filteredTx.filter((tx) => budgetMatchesTx(b, tx)).reduce((a, tx) => a + num(tx.expense || tx.amount), 0);
            const est = num(b.estimated);
            const pct = est > 0 ? Math.round((act / est) * 100) + '%' : '—';
            const v = est - act;
            return `<tr><td><strong>${esc(formatBudgetCatsLabel(b.category))}</strong> <small style="color:#555">(${esc(term(b.event))}${b.description ? ` — ${esc(b.description)}` : ''})</small></td><td class="num">${fmt(est)}</td><td class="num">${fmt(act)}</td><td class="num"${isClassic ? '' : ` style="color:${v < 0 ? 'var(--exp)' : 'var(--inc)'};font-weight:700"`}>${fmt(v)}</td><td class="num">${pct}</td></tr>`;
          }).join('')}
        </tbody>
      </table></div>
    ` : '';

    const reconSection = (ctx.includeRecon && ctx.includeOpening) ? `
      ${isClassic ? `<div class="cl-sec-head">${esc(t('reconTitle'))}</div>` : ''}
      <div class="rep-table-scroll"><table class="rep-table ${isClassic ? 'cl-table' : ''}">
        <thead><tr><th colspan="2">${esc(t('reconTitle'))}</th><th class="num">${esc(t('amount'))}</th></tr></thead>
        <tbody>
          ${Object.values(m.byMode).map((md) => `<tr><td colspan="2">${esc(term(md.mode))}</td><td class="num">${fmt(md.fundsInHand)}</td></tr>`).join('')}
          <tr class="rep-subhdr"><td colspan="2">${esc(t('fundsInHandPrefix'))}</td><td class="num">${fmt(m.fundsInHand)}</td></tr>
          <tr><td colspan="2">${esc(t('lessPending'))}</td><td class="num">−${fmt(m.pendingExpense)}</td></tr>
          <tr class="rep-total"><td>${esc(t('netAfterReimb'))}</td><td style="text-align:center"><span class="rep-check-pill ${m.balanced ? 'ok' : 'warn'}">${esc(m.balanced ? t('balanced') : t('checkDiff'))}</span></td><td class="num">${fmt(m.fundsInHand - m.pendingExpense)}</td></tr>
        </tbody>
      </table></div>
    ` : '';

    const pendingSection = (ctx.includePending && pendingMembers.length) ? `
      ${isClassic ? `<div class="cl-sec-head">${esc(t('pendingDuesList'))}</div>` : ''}
      <div class="rep-table-scroll"><table class="rep-table ${isClassic ? 'cl-table' : ''}">
        <thead><tr><th class="th-pend">${esc(t('pendingDuesList'))}</th><th class="num th-pend">${esc(t('amount'))}</th></tr></thead>
        <tbody>
          ${pendingMembers.map((mb) => `<tr><td>${esc(mb.name)}</td><td class="num">${fmt(mb.pending)}</td></tr>`).join('')}
          <tr class="rep-total"><td>${esc(t('total'))}</td><td class="num">${fmt(m.pendingExpense)}</td></tr>
        </tbody>
      </table></div>
    ` : '';

    const donorEntries = ctx.includeDonors ? Object.values(m.byMember).filter((x) => x.given > 0 && x.name !== 'Treasury Transfer').sort((a, b) => b.given - a.given) : [];
    const donorsSection = donorEntries.length ? `
      ${isClassic ? `<div class="cl-sec-head">${esc(t('donorsReportTitle'))}</div>` : ''}
      <div class="rep-table-scroll"><table class="rep-table ${isClassic ? 'cl-table' : ''}">
        <thead><tr><th class="th-inc">${esc(t('donorsReportTitle'))}</th><th class="num th-inc">${esc(t('amount'))}</th></tr></thead>
        <tbody>
          ${donorEntries.map((d) => `<tr><td>${esc(d.name)}</td><td class="num">${fmt(d.given)}</td></tr>`).join('')}
          <tr class="rep-total"><td>${esc(t('total'))} (${donorEntries.length})</td><td class="num">${fmt(donorEntries.reduce((sum, d) => sum + d.given, 0))}</td></tr>
        </tbody>
      </table></div>
    ` : '';

    const itemizedSection = (ctx.includeTx && ctx.filteredTx.length) ? `
      ${isClassic ? `<div class="cl-sec-head">${esc(t('itemizedTxTitle'))}</div>` : ''}
      <div class="rep-table-scroll"><table class="rep-table ${isClassic ? 'cl-table' : ''}">
        <thead><tr>${isClassic ? '<th style="width:28px">#</th>' : ''}<th>${esc(t('date'))}</th><th>${esc(t('itemizedTxTitle'))}</th><th>${esc(t('paidBy'))}</th><th class="num">${esc(t('income'))}</th><th class="num">${esc(t('expense'))}</th></tr></thead>
        <tbody>
          ${ctx.filteredTx.map((tx, idx) => {
            const isTr = isTransferTx(tx);
            const cleanNote = stripClientTag(tx.notes);
            const txTags = splitTags(tx.tags).filter((tg) => !(isTr && tg === 'Internal Transfer')).map((tg) => `#${tg}`).join(' ');
            const noteHtml = (ctx.includeNotes && cleanNote) ? `<span class="note-sub">${esc(cleanNote)}</span>` : '';
            const trBadge = isTr ? ` <small>[⇄ Transfer]</small>` : '';
            const incClr = isClassic ? '' : `color:${isTr ? 'var(--bal)' : 'var(--inc)'}`;
            const expClr = isClassic ? '' : `color:${isTr ? 'var(--bal)' : 'var(--exp)'}`;
            return `
            <tr>
              ${isClassic ? `<td style="color:#555">${idx + 1}</td>` : ''}
              <td style="white-space:nowrap;vertical-align:top">${esc(tx.date)}</td>
              <td>${esc(tx.description || term(tx.category))}${trBadge}${(!isClassic && txTags) ? ` <small style="color:#6d28d9;font-weight:600">${esc(txTags)}</small>` : ''}${tx.billRef ? ` <small style="color:#555">(${esc(tx.billRef)})</small>` : ''}${!isTr && tx.status === 'Pending' ? ` <small style="font-weight:700">[${esc(t('pending'))}]</small>` : ''}${noteHtml}</td>
              <td style="vertical-align:top">${isTr ? '—' : esc(tx.paidBy || '—')}</td>
              <td class="num" style="vertical-align:top;${incClr}">${tx.type === 'Income' ? fmt(tx.income || tx.amount) : '—'}</td>
              <td class="num" style="vertical-align:top;${expClr}">${tx.type === 'Expense' ? fmt(tx.expense || tx.amount) : '—'}</td>
            </tr>`;
          }).join('')}
          <tr class="rep-total">
            <td colspan="${isClassic ? 4 : 3}">${esc(t('total'))} (${ctx.filteredTx.length})</td>
            <td class="num">${fmt(m.totalIncome)}</td>
            <td class="num">${fmt(m.totalExpense)}</td>
          </tr>
        </tbody>
      </table></div>
    ` : '';

    const sigsHtml = ctx.includeSigs ? `
      <div class="rep-sigs">
        <div class="rep-sig-box"><strong>${esc(s.signatory_1_role || 'Vicar / President')}</strong><span>${esc(s.signatory_1_name || '(Signature & Name)')}</span></div>
        <div class="rep-sig-box"><strong>${esc(s.signatory_2_role || 'Secretary')}</strong><span>${esc(s.signatory_2_name || '(Signature & Name)')}</span></div>
        <div class="rep-sig-box"><strong>${esc(s.signatory_3_role || 'Treasurer')}</strong><span>${esc(s.signatory_3_name || '(Signature & Name)')}</span></div>
      </div>
    ` : '';

    $('printableReport').innerHTML = isClassic ? `
      <div class="rep-inner cl-inner">
        <div class="cl-head">
          <div class="cl-church-top">${esc(churchTitle)}</div>
          ${orgTitle ? `<div class="cl-org-sub">${esc(orgTitle)}</div>` : ''}
          <div class="cl-divider"></div>
          <div class="cl-title">${esc(reportSubLine)}</div>
          <div class="cl-meta">
            <span><strong>Period:</strong> ${esc(ctx.periodLabel)}</span>
            ${scopeParts.length ? `<span><strong>Filter:</strong> ${esc(scopeParts.join(' • '))}</span>` : ''}
            <span><strong>Date:</strong> ${todayIso()}</span>
          </div>
        </div>
        ${summarySection}
        ${fundsSection}
        ${budgetSection}
        ${reconSection}
        ${pendingSection}
        ${donorsSection}
        ${itemizedSection}
        ${sigsHtml}
        <div class="rep-foot">${esc(s.church_name || 'Church Accounts Manager')}${orgTitle ? ` • ${esc(orgTitle)}` : ''} • Statement generated on ${todayIso()}</div>
      </div>
    ` : `
      <div class="rep-accent-bar"></div>
      <div class="rep-inner">
        <div class="rep-head">
          <h2 class="rep-church">${esc(churchTitle)}</h2>
          ${orgTitle ? `<div class="rep-org-badge">${esc(orgTitle)}</div>` : ''}
          <div class="rep-title-line">${esc(reportSubLine)}</div>
          <div class="rep-meta-pills">
            <span class="rep-pill">📅 ${esc(ctx.periodLabel)}</span>
            ${scopeParts.length ? `<span class="rep-pill scope">🎯 ${esc(scopeParts.join(' • '))}</span>` : ''}
          </div>
        </div>

        <div class="rep-kpi-strip">
          <div class="rep-kpi-box">
            <small>${esc(t('openingBal'))}</small>
            <strong>${fmt(m.openingTotal)}</strong>
          </div>
          <div class="rep-kpi-box inc">
            <small>${esc(t('kpiTotalIncome'))}</small>
            <strong>${fmt(m.totalIncome)}</strong>
          </div>
          <div class="rep-kpi-box exp">
            <small>${esc(t('kpiTotalExpense'))}</small>
            <strong>${fmt(m.totalExpense)}</strong>
          </div>
          <div class="rep-kpi-box net">
            <small>${esc(t('kpiNetBalance'))}</small>
            <strong>${fmt(m.netBalance)}</strong>
          </div>
        </div>

        ${summarySection}
        ${fundsSection}
        ${budgetSection}
        ${reconSection}
        ${pendingSection}
        ${donorsSection}
        ${itemizedSection}
        ${sigsHtml}
        <div class="rep-foot">${esc(s.church_name || 'Church Accounts Manager')}${orgTitle ? ` • ${esc(orgTitle)}` : ''} • Generated ${todayIso()}</div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // Transaction CRUD
  // -------------------------------------------------------------------------
  function openTxModal(defaultType = 'Expense', existingTx = null) {
    requireEditAccess(() => {
      pendingPhotoFile = null;
      $('photoStatus').textContent = '';
      $('txPhotoInput').value = '';
      populateSelectors();
      if (existingTx) {
        currentTxType = existingTx.type === 'Income' ? 'Income' : 'Expense';
        $('txId').value = existingTx.id;
        $('txModalTitle').textContent = t('editTransaction');
        $('txDate').value = existingTx.date || todayIso();
        $('txAmount').value = currentTxType === 'Income' ? existingTx.income : existingTx.expense;
        const evVal = existingTx.event || state.lists.events[0] || 'General Fund';
        if (!Array.from($('txEvent').options).some((o) => o.value === evVal)) {
          $('txEvent').add(new Option(term(evVal), evVal));
        }
        $('txEvent').value = evVal;
        $('txDescription').value = existingTx.description || '';
        $('txTags').value = existingTx.tags || '';
        $('txPaidBy').value = existingTx.paidBy || '';
        $('txMode').value = existingTx.paymentMode || 'Cash';
        $('txStatus').value = existingTx.status || 'Settled';
        $('txBillRef').value = existingTx.billRef || '';
        $('txBillPhotoUrl').value = existingTx.billPhotoUrl || '';
        $('txNotes').value = stripClientTag(existingTx.notes);
        $('deleteTxBtn').classList.remove('hidden');
      } else {
        currentTxType = defaultType;
        $('txId').value = '';
        $('txModalTitle').textContent = t('addTransaction');
        $('txDate').value = todayIso();
        $('txAmount').value = '';
        $('txEvent').value = state.lists.events[0] || 'General Fund';
        $('txDescription').value = '';
        $('txTags').value = '';
        $('txPaidBy').value = '';
        $('txMode').value = state.lists.paymentModes[0] || 'Cash';
        $('txStatus').value = 'Settled';
        $('txBillRef').value = '';
        $('txBillPhotoUrl').value = '';
        $('txNotes').value = '';
        $('deleteTxBtn').classList.add('hidden');
      }
      document.querySelectorAll('.type-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-type') === currentTxType));
      refreshCategoryOptions(existingTx ? (existingTx.category || '') : '');
      // Keep mobile modal minimal by default; auto-expand only when editing an entry that has extra details
      const moreEl = $('txMoreDetails');
      if (moreEl) {
        const hasExtras = existingTx && (existingTx.tags || existingTx.billRef || existingTx.billPhotoUrl || stripClientTag(existingTx.notes));
        moreEl.open = !!hasExtras;
      }
      $('txModal').classList.remove('hidden');
      setTimeout(() => $('txAmount').focus(), 80);
    });
  }

  async function handleSaveTx(e) {
    e.preventDefault();
    const saveBtn = $('saveTxBtn');
    saveBtn.disabled = true;
    try {
      const id = $('txId').value.trim();
      const amount = num($('txAmount').value);
      if (amount <= 0) { showToast('Enter a valid amount'); return; }

      let photoUrl = $('txBillPhotoUrl').value.trim();
      if (pendingPhotoFile && isLiveConfigured() && navigator.onLine) {
        $('photoStatus').textContent = 'Uploading...';
        const up = await apiPost({
          action: 'uploadBillPhoto',
          base64: pendingPhotoFile.base64,
          mimeType: pendingPhotoFile.mimeType,
          fileName: ($('txBillRef').value.trim() ? `Bill_${$('txBillRef').value.trim()}_` : 'Bill_') + pendingPhotoFile.fileName,
          folderId: extractDriveFolderId(state.settings.drive_folder_id || '')
        });
        if (up.ok && up.file?.url) {
          photoUrl = up.file.url;
          if (up.file.folderName) $('photoStatus').textContent = `Uploaded to "${up.file.folderName}" ✓`;
        } else showToast('Photo upload failed: ' + (up.error || ''), 4200);
      }

      const clientId = id ? '' : ('c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7));
      const tx = {
        id: id || nextId('TXN-', state.transactions, 4),
        clientId,
        date: $('txDate').value || todayIso(),
        type: currentTxType,
        event: $('txEvent').value.trim() || 'General Fund',
        category: $('txCategory').value.trim() || (currentTxType === 'Income' ? 'Other Income' : 'Other Expense'),
        description: $('txDescription').value.trim(),
        tags: splitTags($('txTags').value).join(', '),
        paidBy: $('txPaidBy').value.trim(),
        paymentMode: $('txMode').value || 'Cash',
        income: currentTxType === 'Income' ? amount : 0,
        expense: currentTxType === 'Expense' ? amount : 0,
        billRef: $('txBillRef').value.trim(),
        billPhotoUrl: photoUrl,
        status: $('txStatus').value || 'Settled',
        notes: $('txNotes').value.trim(),
        updatedAt: new Date().toISOString()
      };

      if (id) {
        const idx = state.transactions.findIndex((x) => x.id === id);
        if (idx !== -1) state.transactions[idx] = tx;
      } else state.transactions.push(tx);

      ensureListItem(state.lists.events, tx.event);
      if (tx.type === 'Income') ensureListItem(state.lists.incomeCategories, tx.category);
      else ensureListItem(state.lists.expenseCategories, tx.category);
      if (tx.paidBy) ensureListItem(state.lists.members, tx.paidBy);
      if (!Array.isArray(state.lists.tags)) state.lists.tags = [];
      splitTags(tx.tags).forEach((tg) => ensureListItem(state.lists.tags, tg));
      saveState();
      $('txModal').classList.add('hidden');
      renderAll();
      await syncWrite({ action: id ? 'updateTransaction' : 'addTransaction', transaction: tx });
    } finally {
      saveBtn.disabled = false;
    }
  }

  async function deleteTxById(id) {
    if (!id || !confirm(t('confirmDelete'))) return;
    state.transactions = state.transactions.filter((x) => x.id !== id);
    saveState();
    $('txModal').classList.add('hidden');
    if ($('txDetailModal')) $('txDetailModal').classList.add('hidden');
    activeDetailTxId = '';
    renderAll();
    await syncWrite({ action: 'deleteTransaction', id }, t('deleted'));
  }

  async function handleDeleteTx() {
    await deleteTxById($('txId').value.trim());
  }

  // -------------------------------------------------------------------------
  // Budget CRUD
  // -------------------------------------------------------------------------
  function renderBudCatPicker() {
    const wrap = $('budCatPicker');
    const sumEl = $('budCatSummary');
    if (!wrap) return;
    const allCats = state.lists.expenseCategories.filter((c) => {
      const s = String(c || '').trim();
      return s && !s.includes(',') && s.toLowerCase() !== ALL_CATS_TOKEN.toLowerCase();
    });
    for (const c of budSelectedCats) {
      if (c && !c.includes(',') && c.toLowerCase() !== ALL_CATS_TOKEN.toLowerCase() && !allCats.some((x) => x.toLowerCase() === c.toLowerCase())) {
        allCats.push(c);
      }
    }
    const allLabel = config.lang === 'ml' ? 'എല്ലാ കാറ്റഗറികളും' : 'All Categories';
    wrap.innerHTML = [
      `<button type="button" class="bcat-chip bcat-all ${budAllCatsMode ? 'active' : ''}" data-bcat-all="1">${budAllCatsMode ? '✓ ' : ''}${esc(allLabel)}</button>`,
      ...allCats.map((c) => {
        const active = !budAllCatsMode && budSelectedCats.some((x) => x.toLowerCase() === c.toLowerCase());
        return `<button type="button" class="bcat-chip ${active ? 'active' : ''}" data-bcat="${esc(c)}">${active ? '✓ ' : ''}${esc(term(c))}</button>`;
      })
    ].join('');

    $('budCategory').value = budAllCatsMode ? ALL_CATS_TOKEN : budSelectedCats.join(', ');
    if (sumEl) {
      if (budAllCatsMode) sumEl.textContent = config.lang === 'ml' ? 'ഈ ഫണ്ടിലെ എല്ലാ ചെലവ് കാറ്റഗറികളും എണ്ണും.' : 'Counts every expense in this fund.';
      else if (budSelectedCats.length) sumEl.textContent = `${budSelectedCats.length} selected: ${budSelectedCats.map(term).join(', ')}`;
      else sumEl.textContent = config.lang === 'ml' ? 'കുറഞ്ഞത് ഒരു കാറ്റഗറി തിരഞ്ഞെടുക്കുക.' : 'Tap one or more categories (or All Categories).';
    }

    const allBtn = wrap.querySelector('[data-bcat-all]');
    if (allBtn) {
      allBtn.addEventListener('click', () => {
        budAllCatsMode = !budAllCatsMode;
        if (budAllCatsMode) budSelectedCats = [];
        renderBudCatPicker();
      });
    }
    wrap.querySelectorAll('[data-bcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.getAttribute('data-bcat');
        budAllCatsMode = false;
        const idx = budSelectedCats.findIndex((x) => x.toLowerCase() === c.toLowerCase());
        if (idx === -1) budSelectedCats.push(c);
        else budSelectedCats.splice(idx, 1);
        renderBudCatPicker();
      });
    });
  }

  function openBudgetModal(existing = null, presetCategory = '') {
    requireEditAccess(() => {
      populateSelectors();
      if (existing) {
        $('budId').value = existing.id;
        $('budModalTitle').textContent = t('editBudgetItemTitle');
        $('budEvent').value = existing.event || state.lists.events[0] || 'General Fund';
        const parsed = splitBudgetCats(existing.category);
        if (isAllCatsBudget(existing)) {
          budAllCatsMode = true;
          budSelectedCats = [];
        } else {
          budAllCatsMode = false;
          budSelectedCats = parsed.length ? parsed : [state.lists.expenseCategories[0] || 'Other Expense'];
        }
        $('budDesc').value = existing.description || '';
        $('budEstimated').value = num(existing.estimated);
        $('budNotes').value = existing.notes || '';
        $('deleteBudBtn').classList.remove('hidden');
      } else {
        $('budId').value = '';
        $('budModalTitle').textContent = t('addBudgetItemTitle');
        $('budEvent').value = state.lists.events[0] || 'General Fund';
        budAllCatsMode = false;
        budSelectedCats = presetCategory ? [presetCategory] : [state.lists.expenseCategories[0] || 'Other Expense'];
        $('budDesc').value = '';
        $('budEstimated').value = '';
        $('budNotes').value = '';
        $('deleteBudBtn').classList.add('hidden');
      }
      renderBudCatPicker();
      $('budgetModal').classList.remove('hidden');
      setTimeout(() => $('budEstimated').focus(), 80);
    });
  }

  async function handleSaveBudgetItem(e) {
    e.preventDefault();
    const catVal = budAllCatsMode ? ALL_CATS_TOKEN : budSelectedCats.join(', ');
    if (!catVal) {
      showToast(config.lang === 'ml' ? 'കുറഞ്ഞത് ഒരു കാറ്റഗറി തിരഞ്ഞെടുക്കുക.' : 'Pick at least one category (or All Categories).');
      return;
    }
    const id = $('budId').value.trim();
    const b = {
      id: id || nextId('BUD-', state.budgets, 2),
      event: $('budEvent').value.trim() || 'General Fund',
      category: catVal,
      description: $('budDesc').value.trim(),
      estimated: num($('budEstimated').value),
      notes: $('budNotes').value.trim()
    };
    if (id) {
      const idx = state.budgets.findIndex((x) => x.id === id);
      if (idx !== -1) state.budgets[idx] = { ...state.budgets[idx], ...b };
    } else state.budgets.push(b);

    ensureListItem(state.lists.events, b.event);
    if (!budAllCatsMode) {
      budSelectedCats.forEach((c) => ensureListItem(state.lists.expenseCategories, c));
    }
    saveState();
    $('budgetModal').classList.add('hidden');
    renderAll();
    await syncWrite({ action: id ? 'updateBudget' : 'addBudget', budget: b });
  }

  async function handleDeleteBudgetItem() {
    const id = $('budId').value.trim();
    if (!id || !confirm(t('confirmDeleteBudget'))) return;
    state.budgets = state.budgets.filter((x) => x.id !== id);
    saveState();
    $('budgetModal').classList.add('hidden');
    renderAll();
    await syncWrite({ action: 'deleteBudget', id }, t('deleted'));
  }

  function openManageCatsModal(defaultType = 'expenseCategory') {
    requireEditAccess(() => {
      activeCatListType = defaultType;
      document.querySelectorAll('[data-cat-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-cat-tab') === activeCatListType);
      });
      $('newCatInput').value = '';
      renderManageCatsList();
      $('manageCatsModal').classList.remove('hidden');
    });
  }

  function getListArray(listType) {
    if (listType === 'incomeCategory') return state.lists.incomeCategories;
    if (listType === 'expenseCategory') return state.lists.expenseCategories;
    if (listType === 'tag') {
      if (!Array.isArray(state.lists.tags)) state.lists.tags = [];
      return state.lists.tags;
    }
    return state.lists.events;
  }

  function renderManageCatsList() {
    const arr = getListArray(activeCatListType);
    $('manageCatsList').innerHTML = arr.map((name) => `
      <div class="cat-row">
        <span title="${esc(name)}">${esc(term(name))}${config.lang === 'ml' && TERM_ML[name] ? ` <small class="muted-note">(${esc(name)})</small>` : ''}</span>
        <div class="cat-row-btns">
          <button type="button" class="btn-secondary btn-sm-pad" data-rename-cat="${esc(name)}" style="padding:5px 9px;font-size:11.5px">${esc(t('edit'))}</button>
          <button type="button" class="btn-danger btn-sm-pad" data-del-cat="${esc(name)}" style="padding:5px 9px;font-size:11.5px">&times;</button>
        </div>
      </div>
    `).join('');

    $('manageCatsList').querySelectorAll('[data-rename-cat]').forEach((btn) => {
      btn.addEventListener('click', () => handleRenameListItem(btn.getAttribute('data-rename-cat')));
    });
    $('manageCatsList').querySelectorAll('[data-del-cat]').forEach((btn) => {
      btn.addEventListener('click', () => handleDeleteListItem(btn.getAttribute('data-del-cat')));
    });
  }

  async function handleAddListItem() {
    const val = $('newCatInput').value.trim();
    if (!val) return;
    const arr = getListArray(activeCatListType);
    if (arr.some((x) => x.toLowerCase() === val.toLowerCase())) {
      showToast('Already exists');
      return;
    }
    arr.push(val);
    $('newCatInput').value = '';
    saveState();
    renderManageCatsList();
    renderAll();
    await syncWrite({ action: 'manageList', listType: activeCatListType, op: 'add', newValue: val });
  }

  async function handleRenameListItem(oldVal) {
    const newVal = prompt('Rename "' + oldVal + '" to:', oldVal);
    if (!newVal || !newVal.trim() || newVal.trim() === oldVal) return;
    const nv = newVal.trim();
    const arr = getListArray(activeCatListType);
    const idx = arr.findIndex((x) => x === oldVal);
    if (idx !== -1) arr[idx] = nv;

    for (const tx of state.transactions) {
      if (activeCatListType === 'event' && tx.event === oldVal) tx.event = nv;
      else if (activeCatListType === 'incomeCategory' && tx.type === 'Income' && tx.category === oldVal) tx.category = nv;
      else if (activeCatListType === 'expenseCategory' && tx.type === 'Expense' && tx.category === oldVal) tx.category = nv;
      else if (activeCatListType === 'tag') {
        const list = splitTags(tx.tags);
        if (list.some((x) => x.toLowerCase() === oldVal.toLowerCase())) {
          tx.tags = list.map((x) => x.toLowerCase() === oldVal.toLowerCase() ? nv : x).join(', ');
        }
      }
    }
    for (const b of state.budgets) {
      if (activeCatListType === 'event' && b.event === oldVal) b.event = nv;
      else if (activeCatListType === 'expenseCategory' && !isAllCatsBudget(b)) {
        const bCats = splitBudgetCats(b.category);
        if (bCats.some((c) => c === oldVal)) {
          b.category = bCats.map((c) => (c === oldVal ? nv : c)).join(', ');
        }
      }
    }
    saveState();
    renderManageCatsList();
    renderAll();
    await syncWrite({ action: 'manageList', listType: activeCatListType, op: 'rename', oldValue: oldVal, newValue: nv });
  }

  async function handleDeleteListItem(oldVal) {
    if (!confirm(`Remove "${oldVal}" from dropdown list? (Existing entries stay safe.)`)) return;
    const arr = getListArray(activeCatListType);
    const kept = arr.filter((x) => x !== oldVal);
    if (activeCatListType === 'incomeCategory') state.lists.incomeCategories = kept;
    else if (activeCatListType === 'expenseCategory') state.lists.expenseCategories = kept;
    else if (activeCatListType === 'tag') state.lists.tags = kept;
    else state.lists.events = kept;
    saveState();
    renderManageCatsList();
    renderAll();
    await syncWrite({ action: 'manageList', listType: activeCatListType, op: 'delete', oldValue: oldVal }, t('deleted'));
  }

  function openAllocateModal() {
    requireEditAccess(() => {
      const m = computeMetrics();
      $('allocFundsStrip').innerHTML = Object.values(m.byMode).map((md) =>
        `<div><small>${esc(term(md.mode))}</small><strong>${fmt(md.fundsInHand)}</strong></div>`
      ).join('');
      const evOpts = state.lists.events.map((e) => `<option value="${esc(e)}">${esc(term(e))}</option>`).join('');
      $('allocFromFund').innerHTML = evOpts;
      $('allocToFund').innerHTML = evOpts;
      const openFund = state.settings.opening_fund || state.lists.events[0] || 'General Fund';
      $('allocFromFund').value = state.lists.events.includes(openFund) ? openFund : (state.lists.events[0] || 'General Fund');
      const altFund = state.lists.events.find((e) => e !== $('allocFromFund').value) || $('allocFromFund').value;
      $('allocToFund').value = altFund;
      $('allocMode').innerHTML = state.lists.paymentModes.map((pm) => `<option value="${esc(pm)}">${esc(term(pm))}</option>`).join('');
      $('allocDate').value = todayIso();
      $('allocAmount').value = '';
      $('allocNote').value = '';
      $('allocateModal').classList.remove('hidden');
      setTimeout(() => $('allocAmount').focus(), 80);
    });
  }

  async function handleSaveAllocation(e) {
    e.preventDefault();
    const fromFund = $('allocFromFund').value;
    const toFund = $('allocToFund').value;
    const amount = num($('allocAmount').value);
    const mode = $('allocMode').value || 'Cash';
    const date = $('allocDate').value || todayIso();
    const note = $('allocNote').value.trim();

    if (amount <= 0) { showToast('Enter a valid amount'); return; }
    if (fromFund === toFund) { showToast('Choose two different funds to allocate between.'); return; }

    const m = computeMetrics();
    const avail = (m.byMode[mode] && m.byMode[mode].fundsInHand) || 0;
    if (amount > avail && !confirm(`Selected ${mode} balance is ${fmt(avail)}. Allocate ${fmt(amount)} anyway?`)) return;

    const btn = $('saveAllocBtn');
    btn.disabled = true;
    try {
      const stamp = Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      const outTx = {
        id: nextId('TXN-', state.transactions, 4),
        clientId: 'alloc_out_' + stamp,
        date,
        type: 'Expense',
        event: fromFund,
        category: 'Fund Allocation',
        description: `Allocated to ${toFund}`,
        paidBy: 'Treasury Transfer',
        paymentMode: mode,
        income: 0,
        expense: amount,
        billRef: '',
        billPhotoUrl: '',
        status: 'Settled',
        notes: note || `Internal transfer from ${fromFund} to ${toFund}`,
        tags: 'Internal Transfer',
        updatedAt: new Date().toISOString()
      };
      state.transactions.push(outTx);

      const inTx = {
        id: nextId('TXN-', state.transactions, 4),
        clientId: 'alloc_in_' + stamp,
        date,
        type: 'Income',
        event: toFund,
        category: 'Fund Allocation',
        description: `Allocated from ${fromFund}`,
        paidBy: 'Treasury Transfer',
        paymentMode: mode,
        income: amount,
        expense: 0,
        billRef: '',
        billPhotoUrl: '',
        status: 'Settled',
        notes: note || `Internal transfer from ${fromFund} to ${toFund}`,
        tags: 'Internal Transfer',
        updatedAt: new Date().toISOString()
      };
      state.transactions.push(inTx);

      if (!Array.isArray(state.lists.tags)) state.lists.tags = [];
      ensureListItem(state.lists.tags, 'Internal Transfer');
      saveState();
      $('allocateModal').classList.add('hidden');
      renderAll();

      await syncWrite({ action: 'addTransaction', transaction: outTx });
      await syncWrite({ action: 'addTransaction', transaction: inTx });
    } finally {
      btn.disabled = false;
    }
  }

  function parseReimbMeta(tx) {
    const notes = String((tx && tx.notes) || '');
    const mDonPart = notes.match(/Partial settlement as Donation:\s*[^\n]*?on\s+(\d{4}-\d{2}-\d{2})/i);
    const mDonFull = notes.match(/Settled as Donation on\s+(\d{4}-\d{2}-\d{2})/i);
    const mPart = notes.match(/Partial reimbursement:\s*[^\n]*?on\s+(\d{4}-\d{2}-\d{2})/i);
    const mFull = notes.match(/Reimbursed on\s+(\d{4}-\d{2}-\d{2})/i);
    const mMode = notes.match(/paid shop via\s+([^;,)]+)[;,]\s*reimbursed via/i);
    return {
      hasStamp: !!(mDonPart || mDonFull || mPart || mFull),
      isPartial: !!(mDonPart || mPart),
      isDonation: !!(mDonPart || mDonFull),
      reimbDate: (mDonPart && mDonPart[1]) || (mDonFull && mDonFull[1]) || (mPart && mPart[1]) || (mFull && mFull[1]) || '',
      origMode: mMode ? mMode[1].trim() : ''
    };
  }

  function stripReimbStamps(notes) {
    return stripClientTag(notes)
      .split(/\r?\n/)
      .filter((line) => !/^\s*(?:Partial reimbursement:|Reimbursed on\s+\d{4}-\d{2}-\d{2}|Partial settlement as Donation:|Settled as Donation on\s+\d{4}-\d{2}-\d{2})/i.test(line))
      .join('\n')
      .trim();
  }

  async function handleUndoReimbursement(txId) {
    requireEditAccess(async () => {
      const tx = state.transactions.find((x) => x.id === txId);
      if (!tx || tx.type !== 'Expense') return;
      const meta = parseReimbMeta(tx);
      const paidAmt = round2(num(tx.expense || tx.amount));

      // Check for a linked split "(Balance)" row still sitting Pending
      const linkedBal = state.transactions.find((b) =>
        b.id !== tx.id &&
        b.type === 'Expense' &&
        b.status === 'Pending' &&
        String(b.notes || '').indexOf(`Balance remaining from ${tx.id} (`) === 0
      );
      // Check for any linked Donation Income row created by "Mark as Donation"
      const linkedDon = state.transactions.find((d) =>
        d.id !== tx.id &&
        d.type === 'Income' &&
        String(d.notes || '').indexOf(`Converted from pending reimbursement ${tx.id} `) === 0
      );

      if (linkedBal || linkedDon) {
        const balAmt = linkedBal ? round2(num(linkedBal.expense || linkedBal.amount)) : 0;
        const mergedAmt = round2(paidAmt + balAmt);
        const msgLines = [
          meta.isDonation
            ? `Undo Donation conversion of ${fmt(paidAmt)}?`
            : `Undo partial reimbursement of ${fmt(paidAmt)}?`
        ];
        if (linkedDon) msgLines.push(`• Removes linked Donation entry ${linkedDon.id} (${fmt(num(linkedDon.income || linkedDon.amount))})`);
        if (linkedBal) msgLines.push(`• Merges back with ${linkedBal.id} (${fmt(balAmt)}) into one Pending bill of ${fmt(mergedAmt)}`);
        else msgLines.push(`• Marks ${tx.id} (${fmt(mergedAmt)}) as Pending again`);
        if (!confirm(msgLines.join('\n'))) return;

        tx.expense = mergedAmt;
        tx.income = 0;
        tx.status = 'Pending';
        if (meta.origMode) tx.paymentMode = meta.origMode;
        tx.notes = stripReimbStamps(tx.notes);
        tx.updatedAt = new Date().toISOString();
        const delIds = [];
        if (linkedBal) delIds.push(linkedBal.id);
        if (linkedDon) delIds.push(linkedDon.id);
        state.transactions = state.transactions.filter((x) => !delIds.includes(x.id));
        saveState();
        renderAll();

        const ops = [
          { action: 'updateTransaction', transaction: { ...tx } },
          ...delIds.map((delId) => ({ action: 'deleteTransaction', id: delId }))
        ];
        if (!isLiveConfigured()) {
          showToast(`Undone ✓ Reverted to ${fmt(mergedAmt)} Pending`, 3800);
        } else if (!navigator.onLine) {
          ops.forEach(queueOutbox);
          showToast(t('queuedOffline'), 3800);
        } else {
          setSyncBadge('syncing', t('syncing'));
          let lastData = null;
          let failed = false;
          for (let i = 0; i < ops.length; i++) {
            const res = await apiPost(ops[i]);
            if (!res.ok) {
              for (let j = i; j < ops.length; j++) queueOutbox(ops[j]);
              failed = true;
              showToast('Sync error: ' + (res.error || 'Queued offline'), 4500);
              break;
            }
            if (res.data) lastData = res.data;
          }
          if (!failed && lastData) applyRemoteData(lastData);
          updateSyncUI();
          renderAll();
          if (!failed) showToast(`Undone ✓ Reverted to ${fmt(mergedAmt)} Pending`, 3800);
        }
        return;
      }

      const ok = confirm(`Undo reimbursement of ${fmt(paidAmt)} for "${tx.description || term(tx.category)}" and mark it Pending again?`);
      if (!ok) return;

      tx.status = 'Pending';
      if (meta.origMode) tx.paymentMode = meta.origMode;
      tx.notes = stripReimbStamps(tx.notes);
      tx.updatedAt = new Date().toISOString();
      saveState();
      renderAll();
      await syncWrite({ action: 'updateTransaction', transaction: { ...tx } }, `Reverted ${fmt(paidAmt)} to Pending ✓`);
    });
  }

  const round2 = (v) => Math.round(num(v) * 100) / 100;

  function setSettleKind(kind) {
    settleKind = kind === 'donate' ? 'donate' : 'pay';
    if ($('settleTypePay')) $('settleTypePay').classList.toggle('active', settleKind === 'pay');
    if ($('settleTypeDonate')) $('settleTypeDonate').classList.toggle('active', settleKind === 'donate');
    if ($('settleModeWrap')) $('settleModeWrap').classList.toggle('hidden', settleKind === 'donate');
    if ($('settleDonateCatWrap')) $('settleDonateCatWrap').classList.toggle('hidden', settleKind !== 'donate');
    if ($('settleAmountLbl')) $('settleAmountLbl').textContent = settleKind === 'donate' ? t('donateNowLbl') : t('payNowLbl');
    if ($('confirmSettleBtn')) $('confirmSettleBtn').textContent = settleKind === 'donate' ? t('confirmDonateBtn') : t('confirmSettleBtn');
    if ($('settleHintText')) $('settleHintText').textContent = settleKind === 'donate' ? t('donateSettleHint') : t('partialSettleHint');
    updateSettlePreview();
  }

  function openSettleModal(member, specificTxId = null) {
    requireEditAccess(() => {
      const mLow = String(member || '').trim().toLowerCase();
      const pendingTxs = state.transactions
        .filter((tx) => {
          if (isTransferTx(tx) || tx.type !== 'Expense' || tx.status !== 'Pending') return false;
          if (specificTxId) return tx.id === specificTxId;
          return String(tx.paidBy || '').trim().toLowerCase() === mLow;
        })
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));

      if (!pendingTxs.length) {
        showToast('No pending bills found.');
        return;
      }

      const maxTotal = round2(pendingTxs.reduce((s, tx) => s + num(tx.expense || tx.amount), 0));
      settleContext = { member, specificTxId: specificTxId || null, maxTotal, txIds: pendingTxs.map((x) => x.id) };

      const targetDesc = specificTxId
        ? `<div class="settle-tgt-sub">${esc(pendingTxs[0].description || term(pendingTxs[0].category))} • ${esc(pendingTxs[0].date || '')}</div>`
        : `<div class="settle-tgt-sub">${pendingTxs.length} pending bill(s)</div>`;
      $('settleTargetInfo').innerHTML = `
        <div class="settle-tgt-row">
          <div>
            <strong>${esc(member)}</strong>
            ${targetDesc}
          </div>
          <div class="settle-tgt-amt">${fmt(maxTotal)}</div>
        </div>
      `;

      $('settleAmount').value = maxTotal;
      $('settleAmount').max = String(maxTotal);
      $('settleDate').value = todayIso();
      $('settleNote').value = '';
      const modeSel = $('settleMode');
      modeSel.innerHTML = state.lists.paymentModes.map((mName) => `<option value="${esc(mName)}">${esc(term(mName))}</option>`).join('');
      const defMode = pendingTxs[0].paymentMode || 'Cash';
      if (state.lists.paymentModes.includes(defMode)) modeSel.value = defMode;

      const donCatSel = $('settleDonateCat');
      if (donCatSel) {
        const incCats = state.lists.incomeCategories.length ? state.lists.incomeCategories : ['Donation'];
        donCatSel.innerHTML = incCats.map((c) => `<option value="${esc(c)}">${esc(term(c))}</option>`).join('');
        const best = incCats.find((c) => /donat/i.test(c)) || incCats[0];
        donCatSel.value = best;
      }

      setSettleKind('pay');
      $('settleModal').classList.remove('hidden');
      setTimeout(() => { $('settleAmount').focus(); $('settleAmount').select(); }, 80);
    });
  }

  function updateSettlePreview() {
    if (!settleContext || !$('settlePreviewStrip')) return;
    const payAmt = round2(num($('settleAmount').value));
    const max = settleContext.maxTotal;
    const rem = round2(max - payAmt);
    const overWarn = payAmt > max + 0.009 ? `<div class="settle-warn-line">⚠️ Exceeds pending amount (${fmt(max)})</div>` : '';
    if (settleKind === 'donate') {
      $('settlePreviewStrip').innerHTML = `
        <div class="settle-prev-grid">
          <div><small>Marking as Donation</small><strong style="color:var(--inc)">${fmt(Math.max(0, payAmt))}</strong></div>
          <div><small>Remaining due</small><strong style="color:${rem > 0 ? 'var(--pend)' : 'var(--inc)'}">${fmt(Math.max(0, rem))}</strong></div>
        </div>
        <div class="settle-info-line">Cash/GPay/Bank change: ₹0.00 (Balanced ✓)</div>
        ${overWarn}
      `;
      return;
    }
    const mode = $('settleMode').value || 'Cash';
    const m = computeMetrics();
    const avail = (m.byMode[mode] && m.byMode[mode].fundsInHand) || 0;
    const shortWarn = payAmt > avail && payAmt > 0 ? `<div class="settle-warn-line">⚠️ ${esc(term(mode))} balance is ${fmt(avail)}</div>` : '';
    $('settlePreviewStrip').innerHTML = `
      <div class="settle-prev-grid">
        <div><small>Paying now</small><strong style="color:var(--inc)">${fmt(Math.max(0, payAmt))}</strong></div>
        <div><small>Remaining due</small><strong style="color:${rem > 0 ? 'var(--pend)' : 'var(--inc)'}">${fmt(Math.max(0, rem))}</strong></div>
      </div>
      ${shortWarn}${overWarn}
    `;
  }

  async function handleConfirmSettle(e) {
    e.preventDefault();
    if (!settleContext) return;
    const payAmt = round2(num($('settleAmount').value));
    const max = settleContext.maxTotal;
    if (payAmt <= 0) { showToast('Enter a valid amount.'); return; }
    if (payAmt > max + 0.009) { showToast(`Amount cannot exceed pending ${fmt(max)}.`); return; }

    const isDonate = settleKind === 'donate';
    const mode = $('settleMode').value || 'Cash';
    const donateCat = ($('settleDonateCat') && $('settleDonateCat').value) || 'Donation';
    const settleDate = $('settleDate').value || todayIso();
    const noteExtra = $('settleNote').value.trim();

    const btn = $('confirmSettleBtn');
    btn.disabled = true;
    try {
      const pendingTxs = state.transactions
        .filter((tx) => settleContext.txIds.includes(tx.id) && tx.status === 'Pending')
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.id || '').localeCompare(String(b.id || '')));

      let leftToPay = payAmt;
      const syncOps = [];
      let splitCount = 0;
      let settledCount = 0;

      for (const tx of pendingTxs) {
        if (leftToPay <= 0.009) break;
        const origAmt = round2(num(tx.expense || tx.amount));
        if (origAmt <= 0) continue;
        const cleanOrigNote = stripClientTag(tx.notes);
        const origDesc = String(tx.description || '').trim() || (tx.category || 'Expense');
        const origMode = tx.paymentMode || 'Cash';
        const isFull = leftToPay + 0.009 >= origAmt;
        const appliedAmt = isFull ? origAmt : round2(leftToPay);
        const remPart = isFull ? 0 : round2(origAmt - appliedAmt);

        if (isDonate) {
          tx.expense = appliedAmt;
          tx.income = 0;
          tx.status = 'Settled';
          const donStamp = isFull
            ? `Settled as Donation on ${settleDate}${noteExtra ? ' — ' + noteExtra : ''}`
            : `Partial settlement as Donation: ${fmt(appliedAmt)} of ${fmt(origAmt)} on ${settleDate}${noteExtra ? ' (' + noteExtra + ')' : ''}`;
          tx.notes = cleanOrigNote ? `${cleanOrigNote}\n${donStamp}` : donStamp;
          tx.updatedAt = new Date().toISOString();
          syncOps.push({ action: 'updateTransaction', transaction: { ...tx } });

          const donTx = {
            id: nextId('TXN-', state.transactions, 4),
            clientId: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            date: settleDate,
            type: 'Income',
            event: tx.event || 'General Fund',
            category: donateCat,
            description: `Donation (${origDesc})`,
            tags: tx.tags || '',
            paidBy: tx.paidBy || settleContext.member,
            paymentMode: origMode,
            income: appliedAmt,
            expense: 0,
            billRef: tx.billRef || '',
            billPhotoUrl: '',
            status: 'Settled',
            notes: `Converted from pending reimbursement ${tx.id} on ${settleDate}${noteExtra ? ' — ' + noteExtra : ''}`,
            updatedAt: new Date().toISOString()
          };
          state.transactions.push(donTx);
          syncOps.push({ action: 'addTransaction', transaction: { ...donTx } });

          if (!isFull) {
            const balTx = {
              id: nextId('TXN-', state.transactions, 4),
              clientId: 'c_' + Date.now() + '_b' + Math.random().toString(36).slice(2, 6),
              date: tx.date || settleDate,
              type: 'Expense',
              event: tx.event || 'General Fund',
              category: tx.category || 'Other Expense',
              description: origDesc.includes('(Balance)') ? origDesc : `${origDesc} (Balance)`,
              tags: tx.tags || '',
              paidBy: tx.paidBy || settleContext.member,
              paymentMode: origMode,
              income: 0,
              expense: remPart,
              billRef: tx.billRef || '',
              billPhotoUrl: tx.billPhotoUrl || '',
              status: 'Pending',
              notes: `Balance remaining from ${tx.id} (${fmt(appliedAmt)} marked as Donation on ${settleDate})`,
              updatedAt: new Date().toISOString()
            };
            state.transactions.push(balTx);
            syncOps.push({ action: 'addTransaction', transaction: { ...balTx } });
            splitCount++;
          }
          leftToPay = isFull ? round2(leftToPay - origAmt) : 0;
          settledCount++;
          continue;
        }

        if (isFull) {
          const modeChanged = origMode.toLowerCase() !== mode.toLowerCase();
          tx.status = 'Settled';
          tx.paymentMode = mode;
          const modeNote = modeChanged ? `Paid shop via ${origMode}; reimbursed via ${mode}` : '';
          const parts = [`Reimbursed on ${settleDate}`];
          if (modeNote) parts.push(modeNote);
          if (noteExtra) parts.push(noteExtra);
          const stamp = parts.join(' — ');
          tx.notes = cleanOrigNote ? `${cleanOrigNote}\n${stamp}` : stamp;
          tx.updatedAt = new Date().toISOString();
          syncOps.push({ action: 'updateTransaction', transaction: { ...tx } });
          leftToPay = round2(leftToPay - origAmt);
          settledCount++;
        } else {
          const modeChanged = origMode.toLowerCase() !== mode.toLowerCase();
          tx.expense = appliedAmt;
          tx.income = 0;
          tx.status = 'Settled';
          tx.paymentMode = mode;
          const extraBits = [];
          if (modeChanged) extraBits.push(`paid shop via ${origMode}, reimbursed via ${mode}`);
          if (noteExtra) extraBits.push(noteExtra);
          const paidNote = `Partial reimbursement: ${fmt(appliedAmt)} of ${fmt(origAmt)} on ${settleDate}${extraBits.length ? ' (' + extraBits.join('; ') + ')' : ''}`;
          tx.notes = cleanOrigNote ? `${cleanOrigNote}\n${paidNote}` : paidNote;
          tx.updatedAt = new Date().toISOString();
          syncOps.push({ action: 'updateTransaction', transaction: { ...tx } });

          const balTx = {
            id: nextId('TXN-', state.transactions, 4),
            clientId: 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            date: tx.date || settleDate,
            type: 'Expense',
            event: tx.event || 'General Fund',
            category: tx.category || 'Other Expense',
            description: origDesc.includes('(Balance)') ? origDesc : `${origDesc} (Balance)`,
            tags: tx.tags || '',
            paidBy: tx.paidBy || settleContext.member,
            paymentMode: origMode,
            income: 0,
            expense: remPart,
            billRef: tx.billRef || '',
            billPhotoUrl: tx.billPhotoUrl || '',
            status: 'Pending',
            notes: `Balance remaining from ${tx.id} (${fmt(appliedAmt)} of ${fmt(origAmt)} reimbursed on ${settleDate})`,
            updatedAt: new Date().toISOString()
          };
          state.transactions.push(balTx);
          syncOps.push({ action: 'addTransaction', transaction: { ...balTx } });
          leftToPay = 0;
          splitCount++;
        }
      }

      saveState();
      $('settleModal').classList.add('hidden');
      renderAll();

      const msg = isDonate
        ? (splitCount ? `Marked ${fmt(payAmt)} as Donation ✓ (${fmt(round2(max - payAmt))} still Pending)` : `Marked ${fmt(payAmt)} as Donation ✓`)
        : (splitCount ? `Reimbursed ${fmt(payAmt)} ✓ (${fmt(round2(max - payAmt))} still Pending)` : `Settled ${fmt(payAmt)} (${settledCount} bill${settledCount > 1 ? 's' : ''}) ✓`);

      if (!isLiveConfigured()) {
        showToast(msg, 3800);
      } else if (!navigator.onLine) {
        for (const op of syncOps) queueOutbox(op);
        showToast(t('queuedOffline'), 3800);
      } else {
        setSyncBadge('syncing', t('syncing'));
        let lastData = null;
        let failed = false;
        for (let i = 0; i < syncOps.length; i++) {
          const res = await apiPost(syncOps[i]);
          if (!res.ok) {
            for (let j = i; j < syncOps.length; j++) queueOutbox(syncOps[j]);
            failed = true;
            showToast('Sync error: ' + (res.error || 'Queued offline'), 4500);
            break;
          }
          if (res.data) lastData = res.data;
        }
        if (!failed && lastData) applyRemoteData(lastData);
        updateSyncUI();
        renderAll();
        if (!failed) showToast(msg, 3800);
      }
      settleContext = null;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleMarkSettled(member, specificIds = null) {
    openSettleModal(member, Array.isArray(specificIds) && specificIds.length === 1 ? specificIds[0] : null);
  }

  async function syncWrite(payload, localMsg) {
    if (!isLiveConfigured()) { showToast(localMsg || t('saved')); return; }
    if (!navigator.onLine) { queueOutbox(payload); showToast(t('queuedOffline')); return; }
    setSyncBadge('syncing', t('syncing'));
    try {
      const res = await apiPost(payload);
      if (!res.ok) {
        // Surface real backend errors (e.g., outdated Code.gs deployment or wrong PIN) clearly!
        const errMsg = String(res.error || 'Sync failed');
        updateSyncUI();
        if (/unknown post action/i.test(errMsg)) {
          showToast('Update Code.gs & deploy New version in Google Sheets!', 5200);
        } else {
          showToast('Sync error: ' + errMsg, 4500);
        }
        if (res.code === 'PIN_REQUIRED') {
          state.settings.canEdit = false;
        }
        return;
      }
      if (res.data) applyRemoteData(res.data);
      updateSyncUI();
      renderAll();
      showToast(t('synced'));
    } catch (err) {
      queueOutbox(payload);
      showToast(t('queuedOffline'));
    }
  }

  // -------------------------------------------------------------------------
  // Settings, WhatsApp & Export
  // -------------------------------------------------------------------------
  function extractDriveFolderId(raw) {
    const s = String(raw || '').trim();
    if (!s) return '';
    const m = s.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    if (m) return m[1];
    const q = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (q) return q[1];
    return s;
  }

  function updateDriveFolderLink(raw) {
    const link = $('openDriveFolderLink');
    const moveBtn = $('moveBillsBtn');
    const id = extractDriveFolderId(raw);
    if (link) {
      if (id) {
        link.href = `https://drive.google.com/drive/folders/${encodeURIComponent(id)}`;
        link.classList.remove('hidden');
      } else {
        link.classList.add('hidden');
      }
    }
    if (moveBtn) {
      if (id && isLiveConfigured()) moveBtn.classList.remove('hidden');
      else moveBtn.classList.add('hidden');
    }
  }

  function populateSettingsFields() {
    const s = state.settings;
    $('setNewPin').value = '';
    $('setRequirePinView').value = s.require_pin_for_view ? 'YES' : 'NO';
    const dfId = extractDriveFolderId(s.drive_folder_id || '');
    $('setDriveFolder').value = dfId ? `https://drive.google.com/drive/folders/${dfId}` : '';
    updateDriveFolderLink(dfId);
    $('setChurchName').value = s.church_name || '';
    $('setMovementName').value = s.movement_name || '';
    $('setPeriodFrom').value = s.period_from || '2026-01-01';
    $('setPeriodTo').value = s.period_to || '2026-12-31';
    $('setReportTitle').value = s.report_title || 'Income & Expense Statement';
    $('setOpenCash').value = num(s.opening_cash);
    $('setOpenGpay').value = num(s.opening_gpay);
    $('setOpenBank').value = num(s.opening_bank);
    if ($('setOpeningFund')) {
      const evs = state.lists.events.length ? state.lists.events : ['General Fund'];
      $('setOpeningFund').innerHTML = evs.map((e) => `<option value="${esc(e)}">${esc(term(e))}</option>`).join('');
      const curOF = s.opening_fund || evs[0];
      $('setOpeningFund').value = evs.includes(curOF) ? curOF : evs[0];
    }
    $('setSig1Role').value = s.signatory_1_role || 'Vicar / President';
    $('setSig1Name').value = s.signatory_1_name || '';
    $('setSig2Role').value = s.signatory_2_role || 'Secretary';
    $('setSig2Name').value = s.signatory_2_name || '';
    $('setSig3Role').value = s.signatory_3_role || 'Treasurer';
    $('setSig3Name').value = s.signatory_3_name || '';
  }

  function openSettingsModal() {
    $('cfgScriptUrl').value = config.scriptUrl || '';
    $('cfgPin').value = config.pin || '';
    $('connMsg').textContent = state.syncedAt ? `Last synced: ${new Date(state.syncedAt).toLocaleString()}` : '';
    populateSettingsFields();
    $('settingsModal').classList.remove('hidden');
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    const newUrl = $('cfgScriptUrl').value.trim();
    const newPin = $('cfgPin').value.trim();
    const urlChanged = newUrl && newUrl !== String(config.syncedUrl || '').trim();

    config.scriptUrl = newUrl;
    config.pin = newPin;
    saveConfig();

    // CRITICAL SAFETY: If user pasted a new/unsynced Google Sheet URL (e.g., on a new phone/browser),
    // ALWAYS PULL from Google Sheet first instead of overwriting it with blank local form values!
    if (urlChanged && isLiveConfigured()) {
      $('connMsg').textContent = 'Connecting & loading data from Google Sheet...';
      const syncRes = await syncFromSheet(false);
      if (syncRes && syncRes.ok) {
        populateSettingsFields();
        $('connMsg').textContent = `Connected & loaded! (${state.transactions.length} transactions). Review details & tap "Save Settings" again if you want to edit them.`;
        showToast('Loaded data from Google Sheet! ✓', 3600);
      } else {
        $('connMsg').textContent = '⚠️ Could not load from Sheet: ' + (syncRes?.error || 'Check Web App URL & "Who has access: Anyone".');
      }
      return;
    }

    const updated = {
      church_name: $('setChurchName').value.trim(),
      movement_name: $('setMovementName').value.trim() || 'Parish / Organization',
      period_from: $('setPeriodFrom').value,
      period_to: $('setPeriodTo').value,
      report_title: $('setReportTitle').value.trim() || 'Income & Expense Statement',
      opening_cash: num($('setOpenCash').value),
      opening_gpay: num($('setOpenGpay').value),
      opening_bank: num($('setOpenBank').value),
      opening_fund: ($('setOpeningFund') && $('setOpeningFund').value) || (state.lists.events[0] || 'General Fund'),
      signatory_1_role: $('setSig1Role').value.trim() || 'Vicar / President',
      signatory_1_name: $('setSig1Name').value.trim(),
      signatory_2_role: $('setSig2Role').value.trim() || 'Secretary',
      signatory_2_name: $('setSig2Name').value.trim(),
      signatory_3_role: $('setSig3Role').value.trim() || 'Treasurer',
      signatory_3_name: $('setSig3Name').value.trim(),
      require_pin_for_view: $('setRequirePinView').value === 'YES',
      drive_folder_id: extractDriveFolderId($('setDriveFolder').value)
    };
    const newPinVal = $('setNewPin').value.trim();
    if (newPinVal) updated.new_committee_pin = newPinVal;
    state.settings = { ...state.settings, ...updated };
    saveState();

    if (isLiveConfigured() && navigator.onLine) {
      $('connMsg').textContent = 'Saving to Google Sheet...';
      try {
        const res = await apiPost({ action: 'saveSettings', settings: updated });
        if (!res.ok) throw new Error(res.error || 'Sheet rejected update');
        if (newPinVal) { config.pin = newPinVal; saveConfig(); }
        if (res.data) applyRemoteData(res.data);
        $('connMsg').textContent = 'Saved to Google Sheet ✓';
        $('settingsModal').classList.add('hidden');
        renderAll();
        showToast(t('synced'));
      } catch (err) {
        $('connMsg').textContent = '⚠️ Google Sheet save failed: ' + err.message + ' (Redeploy Code.gs as New version or check Committee PIN.)';
        renderAll();
        showToast('Sheet save failed: ' + err.message, 4200);
      }
    } else {
      $('settingsModal').classList.add('hidden');
      renderAll();
      showToast(t('saved'));
    }
  }

  function copyWhatsappSummary() {
    const ctx = getReportContext();
    const m = computeMetrics(ctx.filteredTx, ctx.includeOpening);
    const s = state.settings, isMl = config.lang === 'ml';
    const title = s.church_name ? `${s.church_name} — ${s.movement_name}` : (s.movement_name || 'Church Accounts');
    const filterParts = [];
    if (ctx.scope) filterParts.push(term(ctx.scope));
    if (ctx.category) filterParts.push(term(ctx.category));
    if (ctx.tag) filterParts.push(`#${ctx.tag}`);
    const scopeLine = filterParts.length ? `\n🎯 *${filterParts.join(' • ')}*` : '';
    const lines = [
      `*${title}*${scopeLine}`,
      `📊 *${isMl ? 'വരവ്-ചെലവ് സംഗ്രഹം' : 'Accounts Summary'}* (${ctx.periodLabel})`,
      `──────────────`,
      ctx.includeOpening ? `• ${isMl ? 'തുടക്ക ബാലൻസ്' : 'Opening Balance'}: ${fmt(m.openingTotal)}` : null,
      `• ${isMl ? 'ആകെ വരവ്' : 'Total Income'}: ${fmt(m.totalIncome)}`,
      `• ${isMl ? 'ആകെ ചെലവ്' : 'Total Expense'}: ${fmt(m.totalExpense)}`,
      `• *${isMl ? 'നീക്കിയിരിപ്പ്' : 'Net Balance'}: ${fmt(m.netBalance)}*`,
      ctx.includeOpening ? `• ${isMl ? 'കയ്യിലുള്ള ആകെ തുക' : 'Funds in Hand'}: ${fmt(m.fundsInHand)}` : null,
      m.pendingExpense > 0 ? `• ${isMl ? 'തിരികെ കൊടുക്കാനുള്ളത്' : 'Pending Reimburse'}: ${fmt(m.pendingExpense)}` : null,
      !filterParts.length ? `` : null,
      !filterParts.length ? `*${isMl ? 'ഫണ്ട് / പ്രോഗ്രാം അനുസരിച്ച്' : 'Fund / Program-wise'}:*` : null,
      ...(!filterParts.length ? Object.values(m.byEvent).filter((e) => e.income > 0 || e.expense > 0).map((e) => `▸ ${term(e.event)}: +${fmt(e.income)} | −${fmt(e.expense)} (${fmt(e.income - e.expense)})`) : []),
      `──────────────`
    ].filter((x) => x !== null);
    navigator.clipboard.writeText(lines.join('\n')).then(() => showToast(t('copiedWa'))).catch(() => showToast('Copy failed'));
  }

  function exportCsv() {
    const ctx = getReportContext();
    const headers = ['ID', 'Date', 'Type', 'Fund / Program', 'Category', 'Description', 'Paid By / From', 'Payment Mode', 'Income', 'Expense', 'Bill Ref', 'Bill Photo URL', 'Status', 'Notes', 'Tags'];
    const c = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = ctx.filteredTx.map((tx) => [
      tx.id, tx.date, tx.type, tx.event, tx.category, tx.description, tx.paidBy, tx.paymentMode,
      tx.income || 0, tx.expense || 0, tx.billRef, tx.billPhotoUrl, tx.status, stripClientTag(tx.notes), tx.tags || ''
    ].map(c).join(','));
    const tagPart = ctx.tag ? '_tag_' + ctx.tag.replace(/[^a-zA-Z0-9]+/g, '_') : '';
    const catPart = ctx.category ? '_' + ctx.category.replace(/[^a-zA-Z0-9]+/g, '_') : '';
    const slug = (ctx.scope ? '_' + ctx.scope.replace(/[^a-zA-Z0-9]+/g, '_') : '') + catPart + tagPart;
    downloadBlob('\uFEFF' + [headers.map(c).join(','), ...rows].join('\r\n'), `Church_Accounts${slug}_${todayIso()}.csv`, 'text/csv;charset=utf-8;');
  }

  function exportJson() {
    downloadBlob(JSON.stringify(state, null, 2), `Church_Accounts_Backup_${todayIso()}.json`, 'application/json');
  }

  function downloadBlob(content, filename, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
  }

  // -------------------------------------------------------------------------
  // Navigation & Bindings
  // -------------------------------------------------------------------------
  function switchTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function downscaleDataUrl(dataUrl, maxW = 900, quality = 0.72) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        let { width: w, height: h } = img;
        if (w <= maxW) { resolve(dataUrl); return; }
        h = Math.round(h * (maxW / w));
        w = maxW;
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    });
  }

  async function handleScanReceipt() {
    if (!isLiveConfigured()) {
      showToast('Connect Google Sheet first (Settings → Web App URL).', 3600);
      return;
    }
    if (!navigator.onLine) {
      showToast(t('offline'));
      return;
    }
    if (!pendingPhotoFile) {
      scanOnPick = true;
      $('txPhotoInput').click();
      return;
    }

    const btn = $('scanReceiptBtn');
    btn.disabled = true;
    const t0 = Date.now();
    $('photoStatus').textContent = t('scanningReceipt');
    const tick = setInterval(() => {
      const secs = Math.floor((Date.now() - t0) / 1000);
      if (secs >= 1) $('photoStatus').textContent = `${t('scanningReceipt')} ${secs}s`;
    }, 1000);
    try {
      const scanBase64 = await downscaleDataUrl(pendingPhotoFile.base64, 900, 0.72);
      const res = await apiPost({
        action: 'parseReceipt',
        base64: scanBase64,
        mimeType: 'image/jpeg'
      });
      if (!res.ok) {
        const msg = String(res.error || 'Scan failed');
        if (/unknown post action/i.test(msg)) {
          throw new Error('Update Code.gs & deploy New version in Google Sheets.');
        }
        throw new Error(msg);
      }
      const r = res.receipt || {};
      if (r.breakdown) {
        const existingNotes = $('txNotes').value.trim();
        $('txNotes').value = existingNotes ? (existingNotes + '\n' + r.breakdown) : r.breakdown;
      }
      if (num(r.total) > 0 && num($('txAmount').value) <= 0) {
        $('txAmount').value = num(r.total);
      }
      if (r.date && !$('txDate').value) {
        $('txDate').value = r.date;
      } else if (r.date && $('txDate').value === todayIso() && r.date !== todayIso()) {
        $('txDate').value = r.date;
      }
      if (r.billRef && !$('txBillRef').value.trim()) {
        $('txBillRef').value = r.billRef;
      }
      if (r.vendor && !$('txDescription').value.trim()) {
        $('txDescription').value = r.vendor;
      }
      if ($('txMoreDetails')) $('txMoreDetails').open = true;
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      const itemCount = Array.isArray(r.items) ? r.items.length : 0;
      $('photoStatus').textContent = itemCount ? `Scanned ${itemCount} item(s) in ${elapsed}s ✓` : `Scanned in ${elapsed}s (no line items found)`;
      showToast(itemCount ? `✨ ${itemCount} item(s) added to Notes!` : 'Receipt scanned!', 3400);
    } catch (err) {
      $('photoStatus').textContent = '⚠️ ' + err.message;
      showToast(err.message, 4800);
    } finally {
      clearInterval(tick);
      btn.disabled = false;
    }
  }

  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => switchTab(b.getAttribute('data-tab'))));
    document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => switchTab(b.getAttribute('data-goto'))));
    document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => $(b.getAttribute('data-close')).classList.add('hidden')));

    $('langToggle').addEventListener('click', () => { config.lang = config.lang === 'en' ? 'ml' : 'en'; saveConfig(); renderAll(); });
    $('settingsBtn').addEventListener('click', openSettingsModal);
    if ($('bottomSettingsBtn')) $('bottomSettingsBtn').addEventListener('click', openSettingsModal);
    $('openSetupBtn').addEventListener('click', openSettingsModal);
    $('syncBtn').addEventListener('click', () => isLiveConfigured() ? syncFromSheet(false) : openSettingsModal());
    $('flushOutboxBtn').addEventListener('click', flushOutbox);

    $('fabAdd').addEventListener('click', () => openTxModal('Expense'));
    $('quickIncomeBtn').addEventListener('click', () => openTxModal('Income'));
    $('quickExpenseBtn').addEventListener('click', () => openTxModal('Expense'));
    $('addBudgetBtn').addEventListener('click', () => openBudgetModal(null));
    if ($('allocateCashBtn')) $('allocateCashBtn').addEventListener('click', openAllocateModal);
    if ($('allocateForm')) $('allocateForm').addEventListener('submit', handleSaveAllocation);
    if ($('settleForm')) $('settleForm').addEventListener('submit', handleConfirmSettle);
    if ($('settleTypePay')) $('settleTypePay').addEventListener('click', () => setSettleKind('pay'));
    if ($('settleTypeDonate')) $('settleTypeDonate').addEventListener('click', () => setSettleKind('donate'));
    if ($('settleAmount')) $('settleAmount').addEventListener('input', updateSettlePreview);
    if ($('settleMode')) $('settleMode').addEventListener('change', updateSettlePreview);
    if ($('settleFullBtn')) $('settleFullBtn').addEventListener('click', () => {
      if (!settleContext) return;
      $('settleAmount').value = settleContext.maxTotal;
      updateSettlePreview();
    });
    if ($('settleHalfBtn')) $('settleHalfBtn').addEventListener('click', () => {
      if (!settleContext) return;
      $('settleAmount').value = round2(settleContext.maxTotal / 2);
      updateSettlePreview();
    });
    $('addDonationBtn').addEventListener('click', () => {
      openTxModal('Income');
      setTimeout(() => {
        $('txCategory').value = state.lists.incomeCategories.find((c) => /donat/i.test(c)) || 'Donation';
        $('txDescription').value = 'Donation';
        $('txPaidBy').focus();
      }, 100);
    });

    if ($('subTabBudgets')) $('subTabBudgets').addEventListener('click', () => switchBudgetSubTab('budgets', false));
    if ($('subTabFunds')) $('subTabFunds').addEventListener('click', () => switchBudgetSubTab('funds', false));
    if ($('fundsAllocateBtn')) $('fundsAllocateBtn').addEventListener('click', openAllocateModal);
    if ($('manageFundsTabBtn')) $('manageFundsTabBtn').addEventListener('click', () => openManageCatsModal('event'));

    $('subTabDues').addEventListener('click', () => {
      $('subTabDues').classList.add('active'); $('subTabDonors').classList.remove('active');
      $('duesPane').classList.remove('hidden'); $('donorsPane').classList.add('hidden');
    });
    $('subTabDonors').addEventListener('click', () => {
      $('subTabDonors').classList.add('active'); $('subTabDues').classList.remove('active');
      $('donorsPane').classList.remove('hidden'); $('duesPane').classList.add('hidden');
    });

    $('manageCatsBudgetBtn').addEventListener('click', () => openManageCatsModal('expenseCategory'));
    $('manageCatsSettingsBtn').addEventListener('click', () => openManageCatsModal('expenseCategory'));
    $('budManageCatsBtn').addEventListener('click', () => openManageCatsModal('expenseCategory'));
    $('budManageFundsBtn').addEventListener('click', () => openManageCatsModal('event'));
    $('txManageCatsBtn').addEventListener('click', () => openManageCatsModal(currentTxType === 'Income' ? 'incomeCategory' : 'expenseCategory'));
    if ($('txManageFundsBtn')) $('txManageFundsBtn').addEventListener('click', () => openManageCatsModal('event'));
    $('txManageTagsBtn').addEventListener('click', () => openManageCatsModal('tag'));
    document.querySelectorAll('[data-cat-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCatListType = btn.getAttribute('data-cat-tab');
        document.querySelectorAll('[data-cat-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        renderManageCatsList();
      });
    });
    $('addCatBtn').addEventListener('click', handleAddListItem);
    $('newCatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddListItem(); } });

    document.querySelectorAll('.type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentTxType = btn.getAttribute('data-type');
        document.querySelectorAll('.type-btn').forEach((b) => b.classList.toggle('active', b === btn));
        refreshCategoryOptions('');
      });
    });

    $('txPhotoInput').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) { scanOnPick = false; return; }
      $('photoStatus').textContent = 'Compressing...';
      try {
        pendingPhotoFile = await compressImage(file);
        $('photoStatus').textContent = isLiveConfigured() ? `Ready: ${pendingPhotoFile.fileName}` : 'Connect Google Sheet to upload photo';
        if (scanOnPick) {
          scanOnPick = false;
          handleScanReceipt();
        }
      } catch {
        scanOnPick = false;
        $('photoStatus').textContent = 'Could not read image';
      }
    });
    if ($('scanReceiptBtn')) $('scanReceiptBtn').addEventListener('click', handleScanReceipt);

    $('txForm').addEventListener('submit', handleSaveTx);
    $('deleteTxBtn').addEventListener('click', handleDeleteTx);
    if ($('detailEditTxBtn')) {
      $('detailEditTxBtn').addEventListener('click', () => {
        const tx = state.transactions.find((x) => x.id === activeDetailTxId);
        $('txDetailModal').classList.add('hidden');
        if (tx) openTxModal(tx.type, tx);
      });
    }
    if ($('detailDeleteTxBtn')) {
      $('detailDeleteTxBtn').addEventListener('click', () => {
        const id = activeDetailTxId;
        requireEditAccess(() => deleteTxById(id));
      });
    }
    $('budgetForm').addEventListener('submit', handleSaveBudgetItem);
    $('deleteBudBtn').addEventListener('click', handleDeleteBudgetItem);
    $('settingsForm').addEventListener('submit', handleSaveSettings);
    $('setDriveFolder').addEventListener('input', () => updateDriveFolderLink($('setDriveFolder').value));
    if ($('moveBillsBtn')) {
      $('moveBillsBtn').addEventListener('click', async () => {
        const folderId = extractDriveFolderId($('setDriveFolder').value);
        if (!folderId) { showToast('Paste a Google Drive folder link first.'); return; }
        if (!isLiveConfigured() || !navigator.onLine) { showToast(t('offline')); return; }
        if (!confirm('Move all existing uploaded bill photos into this Google Drive folder? (Existing links will NOT break.)')) return;
        const btn = $('moveBillsBtn');
        btn.disabled = true;
        $('connMsg').textContent = 'Moving bill photos to folder...';
        try {
          const res = await apiPost({ action: 'moveBillsToFolder', folderId });
          if (!res.ok) {
            if (/unknown post action/i.test(String(res.error || ''))) {
              throw new Error('Update Code.gs & deploy New version in Google Sheets first.');
            }
            throw new Error(res.error || 'Move failed');
          }
          state.settings.drive_folder_id = res.folderId || folderId;
          saveState();
          const summary = `Done ✓ Moved ${res.moved} photo(s) to "${res.folderName}" (${res.alreadyInFolder} already there${res.failed ? `, ${res.failed} failed` : ''}). Links unchanged!`;
          $('connMsg').textContent = summary;
          showToast(summary, 5200);
        } catch (err) {
          $('connMsg').textContent = '⚠️ ' + err.message;
          showToast(err.message, 4800);
        } finally {
          btn.disabled = false;
        }
      });
    }

    $('testSyncBtn').addEventListener('click', async () => {
      const url = $('cfgScriptUrl').value.trim();
      if (!/^https:\/\/script\.google\.com\//i.test(url)) {
        $('connMsg').textContent = 'Please paste a valid https://script.google.com/.../exec URL.';
        return;
      }
      if (url !== config.syncedUrl) config.syncedUrl = '';
      config.scriptUrl = url;
      config.pin = $('cfgPin').value.trim();
      saveConfig();
      const draftChurch = $('setChurchName').value.trim();
      const draftMove = $('setMovementName').value.trim();
      $('connMsg').textContent = 'Connecting & loading data...';
      const syncRes = await syncFromSheet(false);
      if (syncRes && syncRes.ok) {
        // ALWAYS refresh Settings inputs with loaded Sheet values!
        populateSettingsFields();
        if (!state.settings.church_name && draftChurch) $('setChurchName').value = draftChurch;
        if (state.settings.movement_name === 'Parish / Organization' && draftMove) $('setMovementName').value = draftMove;
        $('connMsg').textContent = `Connected! Loaded ${state.transactions.length} transactions & ${state.budgets.length} budgets from Google Sheet.`;
      } else {
        $('connMsg').textContent = '⚠️ Failed: ' + (syncRes?.error || 'Check URL ends with /exec and Who has access is "Anyone".');
      }
    });

    $('disconnectBtn').addEventListener('click', () => {
      config.scriptUrl = ''; config.syncedUrl = ''; config.pin = ''; saveConfig();
      $('cfgScriptUrl').value = ''; $('cfgPin').value = '';
      $('connMsg').textContent = 'Switched to Local Mode.';
      updateSyncUI();
    });

    $('clearLocalBtn').addEventListener('click', () => {
      if (!confirm(t('confirmClear'))) return;
      state = createEmptyState(); config.outbox = []; saveState(); saveConfig();
      $('settingsModal').classList.add('hidden');
      renderAll(); showToast(t('deleted'));
    });

    $('submitPromptPinBtn').addEventListener('click', async () => {
      const pin = $('promptPinInput').value.trim();
      if (!isLiveConfigured()) { $('pinPromptModal').classList.add('hidden'); return; }
      const prevPin = config.pin;
      try {
        config.pin = pin;
        const res = await apiPost({ action: 'verifyPin' });
        if (!res.ok) { config.pin = prevPin; showToast(res.error || 'Wrong PIN'); return; }
        saveConfig();
        state.settings.canEdit = true;
        saveState();
        $('pinPromptModal').classList.add('hidden');
        if (pinPromptCallback) { const cb = pinPromptCallback; pinPromptCallback = null; cb(); }
      } catch (err) {
        config.pin = prevPin;
        showToast('Error: ' + err.message);
      }
    });

    $('unlockViewBtn').addEventListener('click', async () => {
      config.pin = $('viewPinInput').value.trim();
      saveConfig();
      await syncFromSheet(false);
    });

    ['searchInput', 'filterEvent', 'filterTag', 'filterType', 'filterStatus', 'filterMode'].forEach((id) => {
      $(id).addEventListener('input', renderLedger);
      $(id).addEventListener('change', renderLedger);
    });

    $('repScope').addEventListener('change', renderReport);
    $('repCategory').addEventListener('change', renderReport);
    $('repTag').addEventListener('change', renderReport);
    $('repPreset').addEventListener('change', applyReportPreset);
    applyReportPrefsToUI();
    ['repIncSummary', 'repIncRecon', 'repIncPending', 'repIncFunds', 'repIncBudget', 'repIncludeDonors', 'repIncludeTx', 'repIncludeNotes', 'repIncSigs'].forEach((id) => {
      if ($(id)) $(id).addEventListener('change', () => { saveReportPrefs(); renderReport(); });
    });
    if ($('repStyleClassicBtn')) {
      $('repStyleClassicBtn').addEventListener('click', () => {
        reportStyle = 'classic';
        applyReportPrefsToUI();
        saveReportPrefs();
        renderReport();
      });
    }
    if ($('repStyleModernBtn')) {
      $('repStyleModernBtn').addEventListener('click', () => {
        reportStyle = 'modern';
        applyReportPrefsToUI();
        saveReportPrefs();
        renderReport();
      });
    }
    if ($('repPresetMinimalBtn')) {
      $('repPresetMinimalBtn').addEventListener('click', () => {
        $('repIncSummary').checked = true;
        $('repIncRecon').checked = true;
        $('repIncPending').checked = true;
        $('repIncFunds').checked = false;
        $('repIncBudget').checked = false;
        $('repIncludeDonors').checked = false;
        $('repIncludeTx').checked = false;
        $('repIncludeNotes').checked = false;
        $('repIncSigs').checked = true;
        saveReportPrefs();
        renderReport();
      });
    }
    if ($('repPresetFullBtn')) {
      $('repPresetFullBtn').addEventListener('click', () => {
        ['repIncSummary', 'repIncRecon', 'repIncPending', 'repIncFunds', 'repIncBudget', 'repIncludeDonors', 'repIncludeTx', 'repIncludeNotes', 'repIncSigs'].forEach((id) => {
          if ($(id)) $(id).checked = true;
        });
        saveReportPrefs();
        renderReport();
      });
    }
    if ($('repResetBtn')) {
      $('repResetBtn').addEventListener('click', () => {
        $('repScope').value = '';
        $('repCategory').value = '';
        $('repTag').value = '';
        $('repPreset').value = 'all';
        $('repFrom').value = '';
        $('repTo').value = '';
        config.reportSections = { ...DEFAULT_REPORT_SECS };
        applyReportPrefsToUI();
        saveReportPrefs();
        renderReport();
      });
    }
    ['repFrom', 'repTo'].forEach((id) => {
      $(id).addEventListener('change', () => { $('repPreset').value = 'custom'; renderReport(); });
    });

    $('printReportBtn').addEventListener('click', () => window.print());
    $('whatsappBtn').addEventListener('click', copyWhatsappSummary);
    $('exportCsvBtn').addEventListener('click', exportCsv);
    $('exportJsonBtn').addEventListener('click', exportJson);

    $('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || !Array.isArray(parsed.transactions)) throw new Error('Invalid backup file');
          state = { ...createEmptyState(), ...parsed };
          saveState(); renderAll(); showToast('Backup restored!');
        } catch (err) { showToast('Invalid JSON: ' + err.message); }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    window.addEventListener('online', () => { updateSyncUI(); flushOutbox().then(() => syncFromSheet(true)); });
    window.addEventListener('offline', updateSyncUI);

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault(); deferredInstallPrompt = e; $('installBtn').classList.remove('hidden');
    });
    $('installBtn').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null; $('installBtn').classList.add('hidden');
    });
  }

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
  }

  bindEvents();
  renderAll();
  if (isLiveConfigured() && navigator.onLine) {
    flushOutbox().then(() => syncFromSheet(true));
  }
})();
