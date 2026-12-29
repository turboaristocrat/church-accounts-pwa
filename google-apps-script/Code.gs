/**
 * Church Accounts — Google Apps Script Backend API
 * Generic, reusable backend for ANY church, parish, or church wing
 * (Main Church, Youth Movement, Sunday School, Choir, Women's Fellowship, etc.).
 *
 * Connected directly to Church_Accounts.xlsx (imported into Google Sheets).
 *
 * Deploy as Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 *
 * CORS Note:
 *   Frontend sends POST requests with Content-Type: text/plain;charset=utf-8
 *   containing JSON body so browsers skip CORS preflight OPTIONS requests.
 */

var SHEET_NAMES = {
  SETTINGS: 'Settings',
  TRANSACTIONS: 'Transactions',
  BUDGET: 'Budget',
  SETTLEMENTS: 'Settlements',
  SUMMARY: 'Summary',
  REPORT: 'Financial Report'
};

var DEFAULT_FUNDS = [
  'General Fund',
  'Programs & Events',
  'Building & Maintenance',
  'Charity & Welfare'
];
var DEFAULT_INC_CATS = [
  'Offertory / Collection',
  'Tithe / Monthly Pledge',
  'Donation',
  'Sponsorship',
  'Fundraising / Event Income',
  'Membership Fee',
  'Grant / Special Fund',
  'Other Income'
];
var DEFAULT_EXP_CATS = [
  'Programs & Events',
  'Food & Refreshments',
  'Prizes & Gifts',
  'Supplies & Materials',
  'Decorations',
  'Sound & Lighting',
  'Printing & Stationery',
  'Utilities & Maintenance',
  'Charity & Welfare',
  'Transport',
  'Honorarium / Salaries',
  'Other Expense'
];
var DEFAULT_PAY_MODES = ['Cash', 'GPay / UPI', 'Bank'];

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------
function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = params.action || 'getAll';
    var pin = params.pin || '';

    if (action === 'ping') {
      return jsonOut({
        ok: true,
        service: 'Church Accounts API',
        version: '2.0',
        hasPin: !!getConfiguredPin_(),
        requirePinForView: isPinRequiredForView_()
      });
    }

    if (action === 'getAll') {
      if (isPinRequiredForView_() && !verifyPin_(pin)) {
        return jsonOut({ ok: false, code: 'PIN_REQUIRED', error: 'Committee PIN is required to view accounts.' });
      }
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    return jsonOut({ ok: false, error: 'Unknown GET action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var action = body.action || '';
    var pin = body.pin || '';

    if (action === 'verifyPin') {
      var okPin = verifyPin_(pin);
      return jsonOut({
        ok: okPin,
        hasPin: !!getConfiguredPin_(),
        error: okPin ? null : 'Incorrect Committee PIN.'
      });
    }

    if (action === 'getAll') {
      if (isPinRequiredForView_() && !verifyPin_(pin)) {
        return jsonOut({ ok: false, code: 'PIN_REQUIRED', error: 'Committee PIN is required to view accounts.' });
      }
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    if (!verifyPin_(pin)) {
      return jsonOut({ ok: false, code: 'PIN_REQUIRED', error: 'Valid Committee PIN is required to make changes.' });
    }

    if (action === 'parseReceipt') {
      var parsedRec = parseReceipt_(body.base64 || '', body.mimeType || 'image/jpeg');
      return jsonOut({ ok: true, receipt: parsedRec });
    }

    lock.waitLock(15000);
    locked = true;

    if (action === 'addTransaction') {
      var added = addTransaction_(body.transaction || {});
      return jsonOut({ ok: true, transaction: added, data: buildPayload_(pin) });
    }

    if (action === 'updateTransaction') {
      var updated = updateTransaction_(body.transaction || {});
      return jsonOut({ ok: true, transaction: updated, data: buildPayload_(pin) });
    }

    if (action === 'deleteTransaction') {
      deleteTransaction_(body.id || '');
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    if (action === 'markSettled') {
      var count = markSettled_(body.member || '', body.ids || []);
      return jsonOut({ ok: true, updatedCount: count, data: buildPayload_(pin) });
    }

    if (action === 'addBudget' || action === 'updateBudget') {
      var savedBud = upsertBudget_(body.budget || {});
      return jsonOut({ ok: true, budget: savedBud, data: buildPayload_(pin) });
    }

    if (action === 'deleteBudget') {
      deleteBudget_(body.id || '');
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    if (action === 'saveBudget') {
      saveBudgetRows_(body.budgets || []);
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    if (action === 'saveSettings') {
      var sObj = body.settings || {};
      saveSettings_(sObj);
      var effPin = (Object.prototype.hasOwnProperty.call(sObj, 'new_committee_pin') && sObj.new_committee_pin !== undefined && String(sObj.new_committee_pin).trim())
        ? String(sObj.new_committee_pin).trim()
        : pin;
      return jsonOut({ ok: true, settingsUpdated: true, data: buildPayload_(effPin) });
    }

    if (action === 'addListItem') {
      addListItem_(body.listType || '', body.value || '');
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    if (action === 'manageList') {
      manageList_(body.listType || '', body.op || '', body.oldValue || '', body.newValue || '');
      return jsonOut({ ok: true, data: buildPayload_(pin) });
    }

    if (action === 'uploadBillPhoto') {
      var uploaded = uploadBillPhoto_(body.base64 || '', body.mimeType || 'image/jpeg', body.fileName || '', body.folderId || '');
      return jsonOut({ ok: true, file: uploaded });
    }

    if (action === 'moveBillsToFolder') {
      var movedRes = moveBillsToFolder_(body.folderId || '');
      return jsonOut({
        ok: true,
        folderId: movedRes.folderId,
        folderName: movedRes.folderName,
        moved: movedRes.moved,
        alreadyInFolder: movedRes.alreadyInFolder,
        failed: movedRes.failed,
        errors: movedRes.errors
      });
    }

    return jsonOut({ ok: false, error: 'Unknown POST action: ' + action });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    if (locked) lock.releaseLock();
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------------------
// Sheet & Settings Helpers
// ---------------------------------------------------------------------------
function getSS_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getSheet_(name) {
  var sh = getSS_().getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" not found. Please upload Church_Accounts.xlsx first.');
  return sh;
}

function readSettingsMap_() {
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var vals = sh.getRange('A3:B21').getValues();
  var map = {};
  for (var i = 0; i < vals.length; i++) {
    var k = String(vals[i][0] || '').trim();
    if (!k) continue;
    var v = vals[i][1];
    if (v instanceof Date) v = formatDateIso_(v);
    else if (v === null || v === undefined) v = '';
    map[k] = v;
  }
  return map;
}

function getConfiguredPin_() {
  return String(readSettingsMap_().committee_pin || '').trim();
}

function isPinRequiredForView_() {
  return String(readSettingsMap_().require_pin_for_view || '').trim().toUpperCase() === 'YES';
}

function verifyPin_(provided) {
  var configured = getConfiguredPin_();
  if (!configured) return true;
  return String(provided || '').trim() === configured;
}

function formatDateIso_(val) {
  if (!val) return '';
  var tz = getSS_().getSpreadsheetTimeZone() || 'Asia/Kolkata';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  }
  var s = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  var d = new Date(s);
  if (!isNaN(d.getTime())) return Utilities.formatDate(d, tz, 'yyyy-MM-dd');
  return s;
}

function num_(v) {
  var n = parseFloat(v);
  return isNaN(n) ? 0 : n;
}

function readColumnList_(colLetter, startRow, endRow, fallback) {
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var vals = sh.getRange(colLetter + startRow + ':' + colLetter + endRow).getValues();
  var out = [];
  var seen = {};
  for (var i = 0; i < vals.length; i++) {
    var s = String(vals[i][0] || '').trim();
    if (s && !seen[s.toLowerCase()]) {
      seen[s.toLowerCase()] = true;
      out.push(s);
    }
  }
  return out.length ? out : (fallback ? fallback.slice() : []);
}

function addToColumnList_(colLetter, startRow, endRow, newValue) {
  var v = String(newValue || '').trim();
  if (!v) return;
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var vals = sh.getRange(colLetter + startRow + ':' + colLetter + endRow).getValues();
  for (var i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim().toLowerCase() === v.toLowerCase()) return;
  }
  for (var j = 0; j < vals.length; j++) {
    if (!String(vals[j][0] || '').trim()) {
      sh.getRange(colLetter + (startRow + j)).setValue(v);
      return;
    }
  }
}

function addListItem_(listType, value) {
  if (listType === 'event' || listType === 'fund') addToColumnList_('E', 3, 12, value);
  else if (listType === 'incomeCategory') addToColumnList_('F', 3, 14, value);
  else if (listType === 'expenseCategory') addToColumnList_('G', 3, 17, value);
  else if (listType === 'member') addToColumnList_('J', 3, 32, value);
  else if (listType === 'tag') { ensureTagsHeaders_(); addToColumnList_('M', 3, 32, value); }
}

function ensureTagsHeaders_() {
  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  if (!String(txSh.getRange(2, 16).getValue() || '').trim()) {
    txSh.getRange(2, 16).setValue('Tags');
  }
  var setSh = getSheet_(SHEET_NAMES.SETTINGS);
  if (!String(setSh.getRange(2, 13).getValue() || '').trim()) {
    setSh.getRange(2, 13).setValue('Tags (Events / Sub-labels)');
  }
}

function splitTags_(raw) {
  var s = String(raw || '').trim();
  if (!s) return [];
  var parts = s.split(',');
  var out = [];
  var seen = {};
  for (var i = 0; i < parts.length; i++) {
    var t = parts[i].trim().replace(/^#+/, '');
    if (t && !seen[t.toLowerCase()]) {
      seen[t.toLowerCase()] = true;
      out.push(t);
    }
  }
  return out;
}

function syncTagsToSettings_(raw) {
  var arr = splitTags_(raw);
  if (!arr.length) return;
  ensureTagsHeaders_();
  for (var i = 0; i < arr.length; i++) {
    addToColumnList_('M', 3, 32, arr[i]);
  }
}

function getListSpec_(listType) {
  if (listType === 'event' || listType === 'fund') return { col: 'E', start: 3, end: 12, txCol: 4, budCol: 2 };
  if (listType === 'incomeCategory') return { col: 'F', start: 3, end: 14, txCol: 5, budCol: 0 };
  if (listType === 'expenseCategory') return { col: 'G', start: 3, end: 17, txCol: 5, budCol: 3 };
  if (listType === 'tag') return { col: 'M', start: 3, end: 32, txCol: 16, budCol: 0 };
  return null;
}

function manageList_(listType, op, oldValue, newValue) {
  var spec = getListSpec_(listType);
  if (!spec) throw new Error('Invalid list type: ' + listType);
  if (listType === 'tag') ensureTagsHeaders_();
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var oldV = String(oldValue || '').trim();
  var newV = String(newValue || '').trim();

  if (op === 'add') {
    if (!newV) throw new Error('Name cannot be empty.');
    addToColumnList_(spec.col, spec.start, spec.end, newV);
    return;
  }

  var vals = sh.getRange(spec.col + spec.start + ':' + spec.col + spec.end).getValues();
  if (op === 'rename') {
    if (!oldV || !newV) throw new Error('Both old and new names are required.');
    var found = false;
    for (var i = 0; i < vals.length; i++) {
      if (String(vals[i][0] || '').trim().toLowerCase() === oldV.toLowerCase()) {
        sh.getRange(spec.col + (spec.start + i)).setValue(newV);
        found = true;
      }
    }
    if (!found) addToColumnList_(spec.col, spec.start, spec.end, newV);

    // Cascade rename in Transactions
    var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
    var lastTx = txSh.getLastRow();
    if (lastTx >= 3 && spec.txCol) {
      var txRange = txSh.getRange(3, spec.txCol, lastTx - 2, 1);
      var txVals = txRange.getValues();
      var txTypeVals = txSh.getRange(3, 3, lastTx - 2, 1).getValues();
      var changedTx = false;
      for (var t = 0; t < txVals.length; t++) {
        var cur = String(txVals[t][0] || '').trim();
        if (listType === 'tag') {
          var tlist = splitTags_(cur);
          var hit = false;
          for (var k = 0; k < tlist.length; k++) {
            if (tlist[k].toLowerCase() === oldV.toLowerCase()) { tlist[k] = newV; hit = true; }
          }
          if (hit) { txVals[t][0] = tlist.join(', '); changedTx = true; }
          continue;
        }
        var tType = String(txTypeVals[t][0] || '').trim();
        var typeMatch = (listType === 'event' || listType === 'fund') ||
          (listType === 'incomeCategory' && tType === 'Income') ||
          (listType === 'expenseCategory' && tType === 'Expense');
        if (typeMatch && cur.toLowerCase() === oldV.toLowerCase()) {
          txVals[t][0] = newV;
          changedTx = true;
        }
      }
      if (changedTx) txRange.setValues(txVals);
    }

    // Cascade rename in Budget
    if (spec.budCol) {
      var budSh = getSheet_(SHEET_NAMES.BUDGET);
      var budRange = budSh.getRange(8, spec.budCol, 30, 1);
      var budVals = budRange.getValues();
      var changedBud = false;
      for (var b = 0; b < budVals.length; b++) {
        if (String(budVals[b][0] || '').trim().toLowerCase() === oldV.toLowerCase()) {
          budVals[b][0] = newV;
          changedBud = true;
        }
      }
      if (changedBud) budRange.setValues(budVals);
    }
    return;
  }

  if (op === 'delete') {
    if (!oldV) return;
    var kept = [];
    for (var d = 0; d < vals.length; d++) {
      var item = String(vals[d][0] || '').trim();
      if (item && item.toLowerCase() !== oldV.toLowerCase()) kept.push([item]);
    }
    while (kept.length < (spec.end - spec.start + 1)) kept.push(['']);
    sh.getRange(spec.col + spec.start + ':' + spec.col + spec.end).setValues(kept);
    return;
  }
}

// ---------------------------------------------------------------------------
// Read Full Payload
// ---------------------------------------------------------------------------
function buildPayload_(pin) {
  var sm = readSettingsMap_();
  var hasPin = !!String(sm.committee_pin || '').trim();
  var canEdit = !hasPin || String(pin || '').trim() === String(sm.committee_pin || '').trim();

  var safeSettings = {
    church_name: String(sm.church_name || ''),
    movement_name: String(sm.movement_name || 'Parish / Organization'),
    report_title: String(sm.report_title || 'Income & Expense Statement'),
    period_from: formatDateIso_(sm.period_from),
    period_to: formatDateIso_(sm.period_to),
    signatory_1_role: String(sm.signatory_1_role || 'Vicar / President'),
    signatory_1_name: String(sm.signatory_1_name || ''),
    signatory_2_role: String(sm.signatory_2_role || 'Secretary'),
    signatory_2_name: String(sm.signatory_2_name || ''),
    signatory_3_role: String(sm.signatory_3_role || 'Treasurer'),
    signatory_3_name: String(sm.signatory_3_name || ''),
    opening_cash: num_(sm.opening_cash),
    opening_gpay: num_(sm.opening_gpay),
    opening_bank: num_(sm.opening_bank),
    opening_fund: String(sm.opening_fund || '').trim(),
    require_pin_for_view: String(sm.require_pin_for_view || 'NO').toUpperCase() === 'YES',
    drive_folder_id: String(sm.drive_folder_id || '').trim(),
    currency_symbol: String(sm.currency_symbol || '₹'),
    hasPin: hasPin,
    canEdit: canEdit
  };

  var lists = {
    events: readColumnList_('E', 3, 12, DEFAULT_FUNDS),
    incomeCategories: readColumnList_('F', 3, 14, DEFAULT_INC_CATS),
    expenseCategories: readColumnList_('G', 3, 17, DEFAULT_EXP_CATS),
    paymentModes: readColumnList_('H', 3, 6, DEFAULT_PAY_MODES),
    members: readColumnList_('J', 3, 32, []),
    tags: readColumnList_('M', 3, 32, [])
  };

  // Transactions (16 columns: A..P where P = Tags)
  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  var lastTxRow = Math.max(txSh.getLastRow(), 2);
  var txRows = lastTxRow >= 3 ? txSh.getRange(3, 1, lastTxRow - 2, 16).getValues() : [];
  var transactions = [];
  for (var i = 0; i < txRows.length; i++) {
    var r = txRows[i];
    var id = String(r[0] || '').trim();
    var desc = String(r[5] || '').trim();
    var inc = num_(r[8]);
    var exp = num_(r[9]);
    if (!id && !desc && inc <= 0 && exp <= 0) continue;

    var type = String(r[2] || '').trim() || (inc > 0 ? 'Income' : 'Expense');
    transactions.push({
      id: id || ('ROW-' + (i + 3)),
      rowIndex: i + 3,
      date: formatDateIso_(r[1]),
      type: type,
      event: String(r[3] || '').trim() || 'General Fund',
      category: String(r[4] || '').trim() || (type === 'Income' ? 'Other Income' : 'Other Expense'),
      description: desc,
      paidBy: String(r[6] || '').trim(),
      paymentMode: String(r[7] || '').trim() || 'Cash',
      income: inc,
      expense: exp,
      billRef: String(r[10] || '').trim(),
      billPhotoUrl: String(r[11] || '').trim(),
      status: String(r[12] || '').trim() || 'Settled',
      notes: String(r[13] || '').trim(),
      updatedAt: r[14] instanceof Date ? r[14].toISOString() : String(r[14] || ''),
      tags: splitTags_(r[15]).join(', ')
    });
  }

  // Budgets (Budget!A8:I37) — return only populated rows
  var budSh = getSheet_(SHEET_NAMES.BUDGET);
  var budVals = budSh.getRange('A8:I37').getValues();
  var budgets = [];
  for (var b = 0; b < budVals.length; b++) {
    var br = budVals[b];
    var bid = String(br[0] || '').trim();
    var bFund = String(br[1] || '').trim();
    var bCat = String(br[2] || '').trim();
    var bDesc = String(br[3] || '').trim();
    var bEst = num_(br[4]);
    var bNotes = String(br[8] || '').trim();
    if (!bFund && !bCat && !bDesc && bEst === 0) continue;

    budgets.push({
      id: bid || ('BUD-' + (b + 1)),
      rowIndex: 8 + b,
      event: bFund,
      category: bCat,
      description: bDesc,
      estimated: bEst,
      actual: num_(br[5]),
      variance: num_(br[6]),
      notes: bNotes
    });
  }

  return {
    settings: safeSettings,
    lists: lists,
    transactions: transactions,
    budgets: budgets,
    syncedAt: new Date().toISOString()
  };
}

// ---------------------------------------------------------------------------
// Transaction Write Handlers
// ---------------------------------------------------------------------------
function nextTransactionId_(txSh) {
  var lastRow = Math.max(txSh.getLastRow(), 2);
  var maxNum = 0;
  if (lastRow >= 3) {
    var ids = txSh.getRange(3, 1, lastRow - 2, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      var m = String(ids[i][0] || '').match(/(\d+)$/);
      if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
    }
  }
  var next = String(maxNum + 1);
  while (next.length < 4) next = '0' + next;
  return 'TXN-' + next;
}

function findFirstEmptyTxRow_(txSh) {
  var lastRow = Math.max(txSh.getLastRow(), 2);
  if (lastRow >= 3) {
    var vals = txSh.getRange(3, 1, lastRow - 2, 10).getValues();
    for (var i = 0; i < vals.length; i++) {
      if (!String(vals[i][0] || '').trim() && !String(vals[i][5] || '').trim() && num_(vals[i][8]) === 0 && num_(vals[i][9]) === 0) {
        return i + 3;
      }
    }
  }
  return lastRow + 1;
}

function findTxRowById_(txSh, id) {
  var target = String(id || '').trim();
  if (!target) return -1;
  var lastRow = txSh.getLastRow();
  if (lastRow < 3) return -1;
  var ids = txSh.getRange(3, 1, lastRow - 2, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === target) return i + 3;
  }
  return -1;
}

function findTxRowByClientId_(txSh, clientId) {
  var tag = '[cid:' + String(clientId || '').trim() + ']';
  if (!clientId) return -1;
  var lastRow = txSh.getLastRow();
  if (lastRow < 3) return -1;
  var notes = txSh.getRange(3, 14, lastRow - 2, 1).getValues();
  for (var i = 0; i < notes.length; i++) {
    if (String(notes[i][0] || '').indexOf(tag) !== -1) return i + 3;
  }
  return -1;
}

function addTransaction_(tx) {
  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  if (tx.clientId) {
    var existingRow = findTxRowByClientId_(txSh, tx.clientId);
    if (existingRow !== -1) return { id: String(txSh.getRange(existingRow, 1).getValue()) };
  }

  var id = nextTransactionId_(txSh);
  var row = findFirstEmptyTxRow_(txSh);
  var type = tx.type === 'Income' ? 'Income' : 'Expense';
  var amount = num_(tx.amount !== undefined ? tx.amount : (type === 'Income' ? tx.income : tx.expense));
  var inc = type === 'Income' ? amount : '';
  var exp = type === 'Expense' ? amount : '';
  var notes = String(tx.notes || '').trim();
  if (tx.clientId) {
    var tag = '[cid:' + String(tx.clientId).trim() + ']';
    if (notes.indexOf(tag) === -1) notes = notes ? (notes + ' ' + tag) : tag;
  }

  var tagsStr = splitTags_(tx.tags).join(', ');
  var record = [
    id,
    formatDateIso_(tx.date) || formatDateIso_(new Date()),
    type,
    String(tx.event || 'General Fund').trim(),
    String(tx.category || (type === 'Income' ? 'Other Income' : 'Other Expense')).trim(),
    String(tx.description || '').trim(),
    String(tx.paidBy || '').trim(),
    String(tx.paymentMode || 'Cash').trim(),
    inc, exp,
    String(tx.billRef || '').trim(),
    String(tx.billPhotoUrl || '').trim(),
    String(tx.status || 'Settled').trim(),
    notes,
    new Date(),
    tagsStr
  ];
  ensureTagsHeaders_();
  txSh.getRange(row, 1, 1, 16).setValues([record]);

  addToColumnList_('E', 3, 12, record[3]);
  if (type === 'Income') addToColumnList_('F', 3, 14, record[4]);
  else addToColumnList_('G', 3, 17, record[4]);
  if (record[6]) addToColumnList_('J', 3, 32, record[6]);
  syncTagsToSettings_(tagsStr);

  return { id: id, rowIndex: row };
}

function updateTransaction_(tx) {
  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  var row = findTxRowById_(txSh, tx.id);
  if (row === -1) throw new Error('Transaction not found: ' + tx.id);

  var type = tx.type === 'Income' ? 'Income' : 'Expense';
  var amount = num_(tx.amount !== undefined ? tx.amount : (type === 'Income' ? tx.income : tx.expense));
  var tagsStr = splitTags_(tx.tags).join(', ');
  var record = [
    String(tx.id).trim(),
    formatDateIso_(tx.date),
    type,
    String(tx.event || 'General Fund').trim(),
    String(tx.category || (type === 'Income' ? 'Other Income' : 'Other Expense')).trim(),
    String(tx.description || '').trim(),
    String(tx.paidBy || '').trim(),
    String(tx.paymentMode || 'Cash').trim(),
    type === 'Income' ? amount : '',
    type === 'Expense' ? amount : '',
    String(tx.billRef || '').trim(),
    String(tx.billPhotoUrl || '').trim(),
    String(tx.status || 'Settled').trim(),
    String(tx.notes || '').trim(),
    new Date(),
    tagsStr
  ];
  ensureTagsHeaders_();
  txSh.getRange(row, 1, 1, 16).setValues([record]);

  addToColumnList_('E', 3, 12, record[3]);
  if (type === 'Income') addToColumnList_('F', 3, 14, record[4]);
  else addToColumnList_('G', 3, 17, record[4]);
  if (record[6]) addToColumnList_('J', 3, 32, record[6]);
  syncTagsToSettings_(tagsStr);

  return { id: record[0], rowIndex: row };
}

function deleteTransaction_(id) {
  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  var row = findTxRowById_(txSh, id);
  if (row === -1) throw new Error('Transaction not found: ' + id);
  txSh.getRange(row, 1, 1, 16).clearContent();
}

function markSettled_(member, ids) {
  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  var lastRow = txSh.getLastRow();
  if (lastRow < 3) return 0;

  var idSet = {};
  if (ids && ids.length) {
    for (var k = 0; k < ids.length; k++) idSet[String(ids[k]).trim()] = true;
  }
  var targetMember = String(member || '').trim().toLowerCase();

  var rows = txSh.getRange(3, 1, lastRow - 2, 15).getValues();
  var count = 0;
  var now = new Date();
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][12] || '').trim() !== 'Pending') continue;
    var rId = String(rows[i][0] || '').trim();
    var rMember = String(rows[i][6] || '').trim().toLowerCase();
    if ((ids && ids.length && idSet[rId]) || (targetMember && rMember === targetMember)) {
      txSh.getRange(i + 3, 13).setValue('Settled');
      txSh.getRange(i + 3, 15).setValue(now);
      count++;
    }
  }
  return count;
}

// ---------------------------------------------------------------------------
// Budget CRUD Handlers (Budget!A8:I37)
// ---------------------------------------------------------------------------
function upsertBudget_(b) {
  var sh = getSheet_(SHEET_NAMES.BUDGET);
  var vals = sh.getRange('A8:E37').getValues();
  var bid = String(b.id || '').trim();
  var row = -1;

  if (bid) {
    for (var i = 0; i < vals.length; i++) {
      if (String(vals[i][0] || '').trim() === bid) {
        row = 8 + i;
        break;
      }
    }
  }
  if (row === -1) {
    // Find first empty budget row (preserve formula columns F, G, H!)
    for (var j = 0; j < vals.length; j++) {
      if (!String(vals[j][1] || '').trim() && !String(vals[j][2] || '').trim() && !String(vals[j][3] || '').trim() && num_(vals[j][4]) === 0) {
        row = 8 + j;
        bid = String(vals[j][0] || '').trim() || ('BUD-' + String(j + 1).padStart(2, '0'));
        break;
      }
    }
  }
  if (row === -1) throw new Error('Budget sheet is full (30 items max). Delete an unused row in Google Sheets.');

  var fund = String(b.event || 'General Fund').trim();
  var cat = String(b.category || 'Other Expense').trim();
  sh.getRange(row, 1).setValue(bid);
  sh.getRange(row, 2).setValue(fund);
  sh.getRange(row, 3).setValue(cat);
  sh.getRange(row, 4).setValue(String(b.description || '').trim());
  sh.getRange(row, 5).setValue(num_(b.estimated));
  sh.getRange(row, 9).setValue(String(b.notes || '').trim());

  addToColumnList_('E', 3, 12, fund);
  addToColumnList_('G', 3, 17, cat);
  return { id: bid, rowIndex: row };
}

function deleteBudget_(id) {
  var sh = getSheet_(SHEET_NAMES.BUDGET);
  var ids = sh.getRange('A8:A37').getValues();
  var target = String(id || '').trim();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === target) {
      var r = 8 + i;
      // Clear only input columns B..E and I (keep ID in A and formulas in F, G, H!)
      sh.getRange(r, 2, 1, 4).clearContent();
      sh.getRange(r, 9).clearContent();
      return;
    }
  }
  throw new Error('Budget item not found: ' + target);
}

function saveBudgetRows_(budgets) {
  if (!budgets || !budgets.length) return;
  for (var i = 0; i < budgets.length; i++) {
    upsertBudget_(budgets[i]);
  }
}

// ---------------------------------------------------------------------------
// Settings Write Handler
// ---------------------------------------------------------------------------
function findSettingRow_(sh, key, fallbackRow) {
  var lastR = Math.max(sh.getLastRow(), fallbackRow);
  var keys = sh.getRange(1, 1, lastR, 1).getValues();
  for (var i = 0; i < keys.length; i++) {
    if (String(keys[i][0] || '').trim() === key) return i + 1;
  }
  return fallbackRow;
}

function saveSettings_(s) {
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var keyRows = {
    church_name: 3,
    movement_name: 4,
    report_title: 5,
    period_from: 6,
    period_to: 7,
    signatory_1_role: 8,
    signatory_1_name: 9,
    signatory_2_role: 10,
    signatory_2_name: 11,
    signatory_3_role: 12,
    signatory_3_name: 13,
    opening_cash: 14,
    opening_gpay: 15,
    opening_bank: 16,
    require_pin_for_view: 18,
    drive_folder_id: 19,
    currency_symbol: 20,
    opening_fund: 21
  };
  for (var k in keyRows) {
    if (Object.prototype.hasOwnProperty.call(s, k) && s[k] !== undefined) {
      var val = s[k];
      if (k === 'opening_cash' || k === 'opening_gpay' || k === 'opening_bank') val = num_(val);
      else if (k === 'require_pin_for_view') val = (val === true || String(val).toUpperCase() === 'YES') ? 'YES' : 'NO';
      else if (k === 'drive_folder_id') val = extractDriveFolderId_(val);
      var targetRow = findSettingRow_(sh, k, keyRows[k]);
      if (k === 'opening_fund' || k === 'drive_folder_id') sh.getRange(targetRow, 1).setValue(k);
      sh.getRange(targetRow, 2).setValue(val);
    }
  }
  if (Object.prototype.hasOwnProperty.call(s, 'new_committee_pin') && s.new_committee_pin !== undefined) {
    var pinRow = findSettingRow_(sh, 'committee_pin', 17);
    sh.getRange(pinRow, 2).setValue(String(s.new_committee_pin).trim());
  }
}

// ---------------------------------------------------------------------------
// Google Drive Bill Photo Upload
// ---------------------------------------------------------------------------
function extractDriveFolderId_(raw) {
  var s = String(raw || '').trim();
  if (!s) return '';
  var m = s.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  var q = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (q) return q[1];
  return s;
}

function extractDriveFileId_(raw) {
  var s = String(raw || '').trim();
  if (!s) return '';
  var m = s.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  var m2 = s.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m2) return m2[1];
  var q = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (q) return q[1];
  return '';
}

function getOrCreateBillsFolder_(overrideRaw) {
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var row = findSettingRow_(sh, 'drive_folder_id', 19);
  var sheetVal = extractDriveFolderId_(sh.getRange(row, 2).getValue());
  var overrideVal = extractDriveFolderId_(overrideRaw);
  var folderId = sheetVal || overrideVal;

  if (folderId) {
    var targetFolder;
    try {
      targetFolder = DriveApp.getFolderById(folderId);
    } catch (e) {
      throw new Error('Cannot access Google Drive folder (' + folderId + '). Check the folder link and sharing permission. Details: ' + (e && e.message ? e.message : e));
    }
    if (!sheetVal && overrideVal) {
      sh.getRange(row, 1).setValue('drive_folder_id');
      sh.getRange(row, 2).setValue(folderId);
    }
    return targetFolder;
  }

  // Only auto-create when NO folder is configured at all
  var ssName = getSS_().getName() || 'Church Accounts';
  var folder = DriveApp.createFolder(ssName + ' - Bill Photos');
  sh.getRange(row, 1).setValue('drive_folder_id');
  sh.getRange(row, 2).setValue(folder.getId());
  return folder;
}

function uploadBillPhoto_(base64Data, mimeType, fileName, overrideFolderRaw) {
  if (!base64Data) throw new Error('Empty image data.');
  var cleanB64 = String(base64Data);
  var commaIdx = cleanB64.indexOf(',');
  if (commaIdx !== -1) cleanB64 = cleanB64.slice(commaIdx + 1);

  var bytes = Utilities.base64Decode(cleanB64);
  var safeName = String(fileName || ('Bill_' + Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd_HHmmss') + '.jpg'))
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  var blob = Utilities.newBlob(bytes, mimeType || 'image/jpeg', safeName);
  var folder = getOrCreateBillsFolder_(overrideFolderRaw);
  var file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return {
    fileId: file.getId(),
    name: file.getName(),
    url: file.getUrl(),
    folderId: folder.getId(),
    folderName: folder.getName()
  };
}

// Safely MOVE existing uploaded bill photos into the configured folder (file IDs & links stay 100% intact!)
function moveBillsToFolder_(overrideFolderRaw) {
  var sh = getSheet_(SHEET_NAMES.SETTINGS);
  var row = findSettingRow_(sh, 'drive_folder_id', 19);
  var folderId = extractDriveFolderId_(overrideFolderRaw) || extractDriveFolderId_(sh.getRange(row, 2).getValue());
  if (!folderId) throw new Error('Set a Google Drive folder link in Settings first.');

  var targetFolder = DriveApp.getFolderById(folderId);
  var targetId = targetFolder.getId();
  sh.getRange(row, 1).setValue('drive_folder_id');
  sh.getRange(row, 2).setValue(targetId);

  var txSh = getSheet_(SHEET_NAMES.TRANSACTIONS);
  var lastRow = txSh.getLastRow();
  var urls = lastRow >= 3 ? txSh.getRange(3, 12, lastRow - 2, 1).getValues() : [];
  var seen = {};
  var moved = 0, alreadyInFolder = 0, failed = 0;
  var errors = [];

  for (var i = 0; i < urls.length; i++) {
    var fid = extractDriveFileId_(urls[i][0]);
    if (!fid || seen[fid]) continue;
    seen[fid] = true;
    try {
      var file = DriveApp.getFileById(fid);
      var parents = file.getParents();
      var inTarget = false;
      while (parents.hasNext()) {
        if (parents.next().getId() === targetId) { inTarget = true; break; }
      }
      if (inTarget) {
        alreadyInFolder++;
      } else {
        file.moveTo(targetFolder);
        moved++;
      }
    } catch (e) {
      failed++;
      errors.push(fid + ': ' + (e && e.message ? e.message : e));
    }
  }

  return {
    folderId: targetId,
    folderName: targetFolder.getName(),
    moved: moved,
    alreadyInFolder: alreadyInFolder,
    failed: failed,
    errors: errors
  };
}

// One-click helper to run directly from Apps Script editor
function moveExistingBillsToFolder() {
  var res = moveBillsToFolder_('');
  Logger.log('Target folder: ' + res.folderName + ' (' + res.folderId + ')');
  Logger.log('Moved: ' + res.moved + ' | Already in folder: ' + res.alreadyInFolder + ' | Failed: ' + res.failed);
  if (res.errors && res.errors.length) Logger.log('Errors: ' + res.errors.join('; '));
  return res;
}

// ---------------------------------------------------------------------------
// AI Receipt Parsing (Gemini Vision via Script Properties GEMINI_API_KEY)
// ---------------------------------------------------------------------------
function parseReceipt_(base64Data, mimeType) {
  if (!base64Data) throw new Error('Empty receipt image.');
  var props = PropertiesService.getScriptProperties();
  var apiKey = String(props.getProperty('GEMINI_API_KEY') || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY not set. Add it in Apps Script → Project Settings → Script Properties.');
  }

  var cleanB64 = String(base64Data);
  var commaIdx = cleanB64.indexOf(',');
  if (commaIdx !== -1) cleanB64 = cleanB64.slice(commaIdx + 1);

  var customModel = String(props.getProperty('GEMINI_MODEL') || '').trim();
  var cache = CacheService.getScriptCache();
  var cachedModel = cache ? String(cache.get('GEMINI_WORKING_MODEL') || '').trim() : '';
  var defaultModels = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];
  var modelsToTry = [];
  if (customModel) {
    modelsToTry = [customModel];
  } else {
    if (cachedModel) modelsToTry.push(cachedModel);
    for (var m = 0; m < defaultModels.length; m++) {
      if (modelsToTry.indexOf(defaultModels[m]) === -1) modelsToTry.push(defaultModels[m]);
    }
  }

  var prompt = [
    'Extract this Indian receipt/bill (English, Malayalam, printed, or handwritten) as JSON only:',
    '{"vendor":"","date":"YYYY-MM-DD","billRef":"","total":0,"items":[{"name":"","qty":"","unitPrice":0,"amount":0}]}',
    'Rules: exact numbers (no currency symbols); include every visible line item (and tax/discount/delivery if shown); empty string if unclear; concise readable item names.'
  ].join('\n');

  var lastErr = '';
  var rawText = '';
  var usedModel = '';

  for (var i = 0; i < modelsToTry.length; i++) {
    var model = modelsToTry[i];
    var genConfig = {
      responseMimeType: 'application/json',
      temperature: 0.1
    };
    if (model === 'gemini-2.5-flash') {
      genConfig.thinkingConfig = { thinkingBudget: 0 };
    }
    var payload = {
      contents: [{
        parts: [
          { text: prompt },
          { inline_data: { mime_type: mimeType || 'image/jpeg', data: cleanB64 } }
        ]
      }],
      generationConfig: genConfig
    };
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
    var res = UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': apiKey },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });
    var code = res.getResponseCode();
    var bodyText = res.getContentText() || '';
    if (code >= 200 && code < 300) {
      var json = JSON.parse(bodyText);
      var cands = json.candidates || [];
      if (cands.length && cands[0].content && cands[0].content.parts && cands[0].content.parts.length) {
        rawText = String(cands[0].content.parts[0].text || '').trim();
        usedModel = model;
        if (cache && !customModel) cache.put('GEMINI_WORKING_MODEL', model, 21600);
        break;
      }
      lastErr = 'Empty response from ' + model;
    } else if (code === 404 && i < modelsToTry.length - 1) {
      if (cache && model === cachedModel) cache.remove('GEMINI_WORKING_MODEL');
      lastErr = 'Model not found: ' + model;
      continue;
    } else {
      try {
        var eObj = JSON.parse(bodyText);
        lastErr = (eObj.error && eObj.error.message) ? eObj.error.message : ('HTTP ' + code);
      } catch (e) {
        lastErr = 'HTTP ' + code;
      }
      if (code !== 404) break;
    }
  }

  if (!rawText) throw new Error('Receipt scan failed: ' + (lastErr || 'No output'));

  // Strip optional markdown code fences just in case
  rawText = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  var data = JSON.parse(rawText);
  var items = Array.isArray(data.items) ? data.items : [];
  var lines = [];
  for (var j = 0; j < items.length; j++) {
    var it = items[j] || {};
    var name = String(it.name || '').trim();
    if (!name) continue;
    var qty = String(it.qty !== undefined && it.qty !== null ? it.qty : '').trim();
    var unitP = num_(it.unitPrice);
    var amt = num_(it.amount);
    var line = name;
    if (qty && unitP > 0) line += ' (' + qty + ' × ₹' + unitP + ')';
    else if (qty) line += ' (' + qty + ')';
    if (amt > 0) line += ' = ₹' + amt;
    lines.push(line);
  }

  return {
    vendor: String(data.vendor || '').trim(),
    date: formatDateIso_(data.date),
    billRef: String(data.billRef || '').trim(),
    total: num_(data.total),
    items: items,
    breakdown: lines.join('\n'),
    modelUsed: usedModel
  };
}

// One-click helper to trigger Google Apps Script external_request authorization
function authorizeGemini() {
  UrlFetchApp.fetch('https://generativelanguage.googleapis.com/', { muteHttpExceptions: true });
  Logger.log('External request permission OK!');
}
