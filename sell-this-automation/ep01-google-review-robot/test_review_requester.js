// Mock Google Apps Script runtime to test review_requester.gs without a Google account.
// Run: node test_review_requester.js
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

function makeEnv(rows, { quota = 100 } = {}) {
  const grid = [[]].concat(rows.map(r => r.slice()));   // row 0 = header placeholder
  const sent = [];
  let clock = new Date('2026-11-13T10:00:00Z');
  const sheet = {
    getName: () => 'Customers',
    getLastRow: () => grid.length,
    getMaxRows: () => 1000,
    getRange: (r, c, nr = 1, nc = 1) => ({
      getValues: () => { const out = []; for (let i = 0; i < nr; i++) { const row = grid[r - 1 + i] || []; out.push(Array.from({ length: nc }, (_, j) => row[c - 1 + j] ?? '')); } return out; },
      getValue: () => (grid[r - 1] || [])[c - 1] ?? '',
      setValue: v => { while (grid.length < r) grid.push([]); grid[r - 1][c - 1] = v; },
      setValues: v => { v.forEach((row, i) => row.forEach((x, j) => { while (grid.length < r + i) grid.push([]); grid[r - 1 + i][c - 1 + j] = x; })); return { setFontWeight: () => {} }; },
      setDataValidation: () => {}, insertCheckboxes: () => {}, getRow: () => r, getColumn: () => c, getSheet: () => sheet,
    }),
    setFrozenRows: () => {},
  };
  const triggers = [];
  const ctx = {
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({ getSheetByName: () => sheet, insertSheet: () => sheet }),
      newDataValidation: () => ({ requireValueInList: () => ({ build: () => ({}) }) }),
    },
    MailApp: { sendEmail: o => { if (quota < 1) throw new Error('quota'); quota--; sent.push(o); }, getRemainingDailyQuota: () => quota },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
    ScriptApp: {
      getProjectTriggers: () => triggers,
      deleteTrigger: t => triggers.splice(triggers.indexOf(t), 1),
      newTrigger: fn => ({ timeBased: () => ({ everyHours: () => ({ create: () => triggers.push({ getHandlerFunction: () => fn }) }) }) }),
    },
    Logger: { log: () => {} },
    encodeURIComponent, Date, isNaN, String, Math,
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(__dirname + '/review_requester.gs', 'utf8'), ctx);
  vm.runInContext('now_ = () => __clock()', Object.assign(ctx, { __clock: () => new Date(clock) }));
  vm.runInContext('CONFIG.REVIEW_LINK = "https://g.page/r/TEST/review"; CONFIG.BUSINESS_NAME = "Test Salon";', ctx);
  return {
    ctx, grid, sent, triggers,
    run: () => vm.runInContext('runRequests()', ctx),
    advance: h => { clock = new Date(clock.getTime() + h * 3600000); },
    now: () => new Date(clock),
    setQuota: q => { quota = q; },
  };
}

const H = (env, h) => new Date(env.now().getTime() - h * 3600000);
// columns: Name, Email, Phone, Status, Paid at, Request sent, Reminder sent, Reviewed?, Opted out?, WA link
let pass = 0;
function test(name, fn) { fn(); pass++; console.log('ok -', name); }

test('setup creates headers and one hourly trigger (idempotent)', () => {
  const e = makeEnv([]);
  vm.runInContext('setup(); setup();', e.ctx);
  assert.strictEqual(e.grid[0][0], 'Name');
  assert.strictEqual(e.triggers.length, 1);
});

test('paid 1h ago: nothing sent yet', () => {
  const e = makeEnv([]); e.grid.push(['Priya', 'priya@example.com', '', 'Paid', H(e, 1), '', '', false, false, '']);
  e.run(); assert.strictEqual(e.sent.length, 0);
});

test('paid 3h ago: one request, with name, business and link; not repeated', () => {
  const e = makeEnv([]); e.grid.push(['Priya', 'priya@example.com', '', 'Paid', H(e, 3), '', '', false, false, '']);
  e.run(); e.run();
  assert.strictEqual(e.sent.length, 1);
  assert.ok(e.sent[0].body.includes('Hi Priya') && e.sent[0].body.includes('Test Salon') && e.sent[0].body.includes('https://g.page/r/TEST/review'));
  assert.ok(e.grid[1][5] instanceof Date);
});

test('reminder after 3 days, only once', () => {
  const e = makeEnv([]); e.grid.push(['Ravi', 'ravi@example.com', '', 'Paid', H(e, 100), H(e, 73), '', false, false, '']);
  e.run(); e.run(); e.advance(200); e.run();
  assert.strictEqual(e.sent.length, 1);
  assert.ok(e.sent[0].body.includes('last reminder'));
});

test('no reminder before 3 days', () => {
  const e = makeEnv([]); e.grid.push(['Ravi', 'ravi@example.com', '', 'Paid', H(e, 50), H(e, 48), '', false, false, '']);
  e.run(); assert.strictEqual(e.sent.length, 0);
});

test('reviewed or opted out: nothing sent', () => {
  const e = makeEnv([]);
  e.grid.push(['A', 'a@example.com', '', 'Paid', H(e, 100), H(e, 80), '', true, false, '']);
  e.grid.push(['B', 'b@example.com', '', 'Paid', H(e, 10), '', '', false, true, '']);
  e.run(); assert.strictEqual(e.sent.length, 0);
});

test('pending status, bad email, missing paid time: skipped', () => {
  const e = makeEnv([]);
  e.grid.push(['C', 'c@example.com', '', 'Pending', H(e, 10), '', '', false, false, '']);
  e.grid.push(['D', 'not-an-email', '', 'Paid', H(e, 10), '', '', false, false, '']);
  e.grid.push(['E', 'e@example.com', '', 'Paid', '', '', '', false, false, '']);
  e.run(); assert.strictEqual(e.sent.length, 0);
});

test('quota exhausted: stops sending, no crash', () => {
  const e = makeEnv([], { quota: 1 });
  e.grid.push(['F', 'f@example.com', '', 'Paid', H(e, 10), '', '', false, false, '']);
  e.grid.push(['G', 'g@example.com', '', 'Paid', H(e, 10), '', '', false, false, '']);
  e.run(); assert.strictEqual(e.sent.length, 1); assert.strictEqual(e.grid[2][5], '');
});

test('WhatsApp link built from phone with country code', () => {
  const e = makeEnv([]); e.grid.push(['Asha', '', '+91 98765-43210', 'Paid', H(e, 10), '', '', false, false, '']);
  e.run();
  const link = e.grid[1][9];
  assert.ok(link.startsWith('https://wa.me/919876543210?text='), link);
  assert.ok(decodeURIComponent(link.split('text=')[1]).includes('Hi Asha'));
  assert.strictEqual(e.sent.length, 0);
});

test('onEdit stamps Paid at once', () => {
  const e = makeEnv([]); e.grid.push(['Neha', 'n@example.com', '', 'Paid', '', '', '', false, false, '']);
  const sheet = vm.runInContext('SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Customers")', e.ctx);
  e.ctx.__ev = { range: sheet.getRange(2, 4), value: 'Paid' };
  vm.runInContext('onEdit(__ev)', e.ctx);
  const first = e.grid[1][4]; assert.ok(first instanceof Date);
  e.advance(5); vm.runInContext('onEdit(__ev)', e.ctx);
  assert.strictEqual(e.grid[1][4], first);
});

console.log(`\n${pass} tests passed`);
