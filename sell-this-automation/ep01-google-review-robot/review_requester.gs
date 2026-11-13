/**
 * Google Review Requester (Google Sheets + Apps Script) - free to run.
 * Sell This Automation, episode 1 - by @aipranjal
 *
 * What it does
 *  - You mark a customer "Paid" in the sheet.
 *  - WAIT_HOURS later it emails them a short thank-you with your Google review link.
 *  - If they have not reviewed after REMINDER_DAYS days, it sends ONE polite reminder, then stops.
 *  - Every row also gets a WhatsApp click-to-chat link with the same message, so you can send it by hand.
 *
 * Google's rules (please keep them): ask every customer, not only happy ones; never offer a discount,
 * gift or anything else in exchange for a review. https://support.google.com/contributionpolicy/answer/7400114
 *
 * Setup: paste this file in Extensions > Apps Script, fill CONFIG, run setup() once, then test with your own email.
 */

const CONFIG = {
  BUSINESS_NAME: 'Your Business Name',
  REVIEW_LINK: 'https://g.page/r/YOUR-REVIEW-LINK/review', // Business Profile > Read reviews > Get more reviews > share link
  SENDER_NAME: 'Your Business Name',
  WAIT_HOURS: 2,       // hours after "Paid" before the first message
  REMINDER_DAYS: 3,    // days after the first message before the single reminder
  SHEET_NAME: 'Customers',
  SUBJECT: 'Thank you for visiting {business}!',
  REMINDER_SUBJECT: 'A quick favour, {name}?',
  MESSAGE:
    'Hi {name},\n\nThank you for choosing {business}! If you have a minute, we would love to hear how it went. ' +
    'Your honest review helps other people find us:\n{link}\n\nThank you!\n{business}',
  REMINDER:
    'Hi {name},\n\nJust a gentle reminder in case you missed our last message. If you have a minute, ' +
    'an honest review of your visit would mean a lot to us:\n{link}\n\nThanks again,\n{business}\n\n' +
    '(This is our last reminder. Reply STOP and we will not email you again.)',
};

const HEADERS = ['Name', 'Email', 'WhatsApp (country code + number)', 'Status', 'Paid at',
                 'Request sent', 'Reminder sent', 'Reviewed?', 'Opted out?', 'WhatsApp link'];
const COL = { NAME: 1, EMAIL: 2, PHONE: 3, STATUS: 4, PAID_AT: 5, SENT: 6, REMINDED: 7, REVIEWED: 8, OPTOUT: 9, WA: 10 };

/** Run once: creates the sheet layout and the hourly trigger. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.SHEET_NAME) || ss.insertSheet(CONFIG.SHEET_NAME);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  const rows = Math.max(sheet.getMaxRows() - 1, 1);
  sheet.getRange(2, COL.STATUS, rows, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['Pending', 'Paid'], true).build());
  sheet.getRange(2, COL.REVIEWED, rows, 2).insertCheckboxes();
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'runRequests')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('runRequests').timeBased().everyHours(1).create();
  Logger.log('Setup done. Mark a customer "Paid" to start.');
}

/** Simple trigger: stamps "Paid at" and refreshes the WhatsApp link when you edit a row. */
function onEdit(e) {
  const sheet = e.range.getSheet();
  if (sheet.getName() !== CONFIG.SHEET_NAME) return;
  const row = e.range.getRow();
  if (row < 2) return;
  const col = e.range.getColumn();
  if (col === COL.STATUS && e.value === 'Paid' && !sheet.getRange(row, COL.PAID_AT).getValue()) {
    sheet.getRange(row, COL.PAID_AT).setValue(now_());
  }
  if (col === COL.NAME || col === COL.PHONE || col === COL.STATUS) {
    sheet.getRange(row, COL.WA).setValue(whatsappLink_(sheet.getRange(row, COL.NAME).getValue(),
                                                        sheet.getRange(row, COL.PHONE).getValue()));
  }
}

/** Runs every hour: sends due first messages and the single reminder. Safe to run by hand too. */
function runRequests() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.SHEET_NAME);
    if (!sheet) throw new Error('Run setup() first: sheet "' + CONFIG.SHEET_NAME + '" not found.');
    const last = sheet.getLastRow();
    if (last < 2) return;
    const data = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
    const time = now_();
    let sent = 0;
    data.forEach((r, i) => {
      const row = i + 2;
      const name = String(r[COL.NAME - 1] || '').trim();
      const email = String(r[COL.EMAIL - 1] || '').trim();
      const paidAt = toDate_(r[COL.PAID_AT - 1]);
      const sentAt = toDate_(r[COL.SENT - 1]);
      const remindedAt = toDate_(r[COL.REMINDED - 1]);
      const reviewed = r[COL.REVIEWED - 1] === true;
      const optedOut = r[COL.OPTOUT - 1] === true;
      if (!r[COL.WA - 1] && r[COL.PHONE - 1]) sheet.getRange(row, COL.WA).setValue(whatsappLink_(name, r[COL.PHONE - 1]));
      if (r[COL.STATUS - 1] !== 'Paid' || !paidAt || reviewed || optedOut || !isEmail_(email)) return;
      if (MailApp.getRemainingDailyQuota() < 1) return;
      if (!sentAt && hoursBetween_(paidAt, time) >= CONFIG.WAIT_HOURS) {
        send_(email, CONFIG.SUBJECT, CONFIG.MESSAGE, name);
        sheet.getRange(row, COL.SENT).setValue(time);
        sent++;
      } else if (sentAt && !remindedAt && hoursBetween_(sentAt, time) >= CONFIG.REMINDER_DAYS * 24) {
        send_(email, CONFIG.REMINDER_SUBJECT, CONFIG.REMINDER, name);
        sheet.getRange(row, COL.REMINDED).setValue(time);
        sent++;
      }
    });
    Logger.log('Messages sent this run: ' + sent + '. Emails left today: ' + MailApp.getRemainingDailyQuota());
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------- helpers
function fill_(text, name) {
  return text.split('{name}').join(name || 'there')
             .split('{business}').join(CONFIG.BUSINESS_NAME)
             .split('{link}').join(CONFIG.REVIEW_LINK);
}

function send_(email, subject, body, name) {
  MailApp.sendEmail({ to: email, subject: fill_(subject, name), body: fill_(body, name), name: CONFIG.SENDER_NAME });
}

function whatsappLink_(name, phone) {
  const digits = String(phone || '').replace(/\D/g, '').replace(/^00/, '');
  if (digits.length < 8) return '';
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(fill_(CONFIG.MESSAGE, name));
}

function isEmail_(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }
function toDate_(v) { if (!v) return null; const d = v instanceof Date ? v : new Date(v); return isNaN(d) ? null : d; }
function hoursBetween_(a, b) { return (b.getTime() - a.getTime()) / 3600000; }
function now_() { return new Date(); }
