import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createCalculatorEngine } from './calculator-kit/runtime/engine.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const calc = require(path.join(root, 'calc.js'));
const shell = require(path.join(root, 'calc-shell.js'));
const descriptor = require(path.join(root, 'calc-descriptor.js'));
const descriptorJson = JSON.parse(read('tools/calculator-kit/descriptor.json'));
const oracles = JSON.parse(read('tools/oracles/index.json'));
const { messages } = require(path.join(root, 'locales.js'));

const BASE_DEFAULTS = Object.fromEntries(descriptor.inputs.map(f => [f.id, String(f.default)]));

test('R219 test scope is versioned, linked and confirmed', () => {
  const profile = JSON.parse(read('tools/test-profile.json'));
  assert.equal(profile.status, 'confirmed');
  assert.equal(profile.checkedVersion, 'v003');
  assert.ok(Array.isArray(profile.tasks) && profile.tasks.length >= 1);
  assert.match(read('docs/HANDOFF.md'), /test-profile\.json/);
  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
});

test('HTML invariants, zero inline styles, mobile first-screen 3 metrics, manual copy box, and SHA-256 CSP offline bundle', () => {
  const html = read('index.html');
  assert.match(html, /<html\b[^>]*\blang="nb"[^>]*\bdata-region="NO"/);
  assert.doesNotMatch(html, /\sstyle="/);
  assert.match(html, /<dialog\b[^>]*\bid="aboutDialog"[^>]*\baria-labelledby="aboutTitle"/);
  assert.match(html, /id="msDutyVal"/);
  assert.match(html, /id="msCostsVal"/);
  assert.match(html, /id="msCashVal"/);
  assert.match(html, /id="manualCopyBox"/);
  const offline = read('offline.html');
  assert.match(offline, /Content-Security-Policy/);
  assert.match(offline, /sha256-/);
  assert.doesNotMatch(offline, /unsafe-inline/i);
  assert.deepStrictEqual(descriptor, descriptorJson);
});

test('Trilingual nb + en + zh-TW dictionary completeness (including update & recovery keys)', () => {
  const nbKeys = Object.keys(messages.nb).sort();
  const enKeys = Object.keys(messages.en).sort();
  const zhKeys = Object.keys(messages['zh-TW']).sort();
  assert.deepStrictEqual(enKeys, nbKeys);
  assert.deepStrictEqual(zhKeys, nbKeys);
  const html = read('index.html');
  for (const [, field] of html.matchAll(/data-text="([^"]+)"/g)) {
    assert.ok(messages.nb[field], `Missing nb.${field}`);
    assert.ok(messages.en[field], `Missing en.${field}`);
    assert.ok(messages['zh-TW'][field], `Missing zh-TW.${field}`);
  }
  for (const k of ['checking', 'latest', 'updated', 'updateFailed', 'conflictNotice', 'corruptNotice', 'clearFailedNotice', 'clearCorruptOnly', 'manualCopyLabel']) {
    assert.ok(messages.nb[k] && messages.en[k] && messages['zh-TW'][k], `missing key ${k}`);
  }
});

test('T2-MEDIUM statutory regression guards: isExemptTransfer=yes -> NOK 0, Borettslag -> NOK 0, New-build land share, and 2026 NOK 545 tinglysingsgebyr', () => {
  const exempt = calc.computeNoBoligDoc({ ...BASE_DEFAULTS, propertyType: 'selveier', purchasePriceNok: '5000000.00', isExemptTransfer: 'yes' }, { evaluationDate: '2026-06-01' });
  assert.equal(exempt.ok, true);
  assert.equal(exempt.docTaxBaseNok, 0);
  assert.equal(exempt.dokumentavgiftNok, 0, 'Case 5 exempt spouse/inheritance transfer must return NOK 0 dokumentavgift');
  assert.equal(exempt.isDocDutyZero, true);

  const borettslag = calc.computeNoBoligDoc({ ...BASE_DEFAULTS, propertyType: 'borettslag', purchasePriceNok: '4500000.00' }, { evaluationDate: '2026-06-01' });
  assert.equal(borettslag.ok, true);
  assert.equal(borettslag.dokumentavgiftNok, 0);
  assert.equal(borettslag.dutySavingsNok, 11250000);

  const newBuild = calc.computeNoBoligDoc({ ...BASE_DEFAULTS, propertyType: 'new_build_selveier', purchasePriceNok: '6000000.00', landValueShareNok: '1200000.00' }, { evaluationDate: '2026-06-01' });
  assert.equal(newBuild.ok, true);
  assert.equal(newBuild.dokumentavgiftNok, 3000000);
  assert.equal(newBuild.tinglysingFeeNok, 109000);
});

test('All 34 independent-hand-calculation Oracles match BOTH computeNoBoligDoc AND native descriptor engine', () => {
  const engine = createCalculatorEngine(descriptor);
  assert.ok(oracles.cases.length >= 34);
  for (const c of oracles.cases) {
    assert.equal(c.origin, 'independent-hand-calculation');
    const opt = { evaluationDate: c.evaluationDate };
    const a = calc.computeNoBoligDoc(c.input, opt);
    assert.equal(a.ok, true, `calc.js failed on ${c.id}: ${a.reason}`);
    const bRes = engine.evaluate(c.input, opt);
    assert.ok(bRes && bRes.snapshot && bRes.snapshot.outputs, `descriptor engine failed on ${c.id}`);
    const b = bRes.snapshot.outputs;
    for (const [k, exp] of Object.entries(c.expected)) {
      if (typeof exp === 'number') {
        assert.strictEqual(typeof a[k], 'number', `calc.js type mismatch ${c.id}.${k} (got ${typeof a[k]})`);
        assert.strictEqual(a[k], exp, `calc.js mismatch ${c.id}.${k}`);
        assert.strictEqual(Number(b[k]), exp, `descriptor mismatch ${c.id}.${k}`);
      } else {
        assert.strictEqual(a[k], exp, `calc.js mismatch ${c.id}.${k}`);
        assert.strictEqual(b[k], exp, `descriptor mismatch ${c.id}.${k}`);
      }
    }
  }
});

test('Dual-layer input validation rejects malformed dates, out-of-window dates, grouped/3-decimal NOK, land > price on new-build, and invalid enums', () => {
  const engine = createCalculatorEngine(descriptor);

  const badCases = [
    [{ ...BASE_DEFAULTS, purchasePriceNok: '-1.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, purchasePriceNok: '200000000.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, purchasePriceNok: '5,000,000.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, purchasePriceNok: '5000000.123' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, propertyType: 'new_build_selveier', purchasePriceNok: '2000000.00', landValueShareNok: '2000000.01' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, propertyType: 'aksje' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, isExemptTransfer: 'true' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, mortgageDocs: '3' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, grossIncomeNok: '-100.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS, existingDebtNok: '-1.00' }, '2026-06-01'],
    [{ ...BASE_DEFAULTS }, '2026-02-30'],
    [{ ...BASE_DEFAULTS }, '2025-12-31'],
    [{ ...BASE_DEFAULTS }, '2027-01-01']
  ];

  for (const [inp, dt] of badCases) {
    assert.equal(calc.computeNoBoligDoc(inp, { evaluationDate: dt }).ok, false, `calc.js should reject ${JSON.stringify(inp)} @ ${dt}`);
    assert.equal(engine.evaluate(inp, { evaluationDate: dt }).actionsAllowed, false, `native engine should reject ${JSON.stringify(inp)} @ ${dt}`);
  }
});

test('Shell CSV formula-injection guard, clean share URL, and V2 storage opt-in/clear invariants', () => {
  assert.equal(shell.escapeCsvCell('=1+1'), `"'=1+1"`);
  assert.equal(shell.escapeCsvCell('+SUM(A1)'), `"'+SUM(A1)"`);
  assert.equal(shell.getCleanShareUrl('no-bolig-doc', { protocol: 'file:', origin: 'null', pathname: '/x' }), 'https://peterkuo.github.io/no-bolig-doc/');
  assert.equal(shell.getCleanShareUrl('no-bolig-doc', { protocol: 'https:', origin: 'https://example.test', pathname: '/no-bolig-doc/' }), 'https://example.test/no-bolig-doc/');
  assert.equal(calc.isValidStateV2(null), false);
  assert.equal(calc.isValidStateV2({ ...BASE_DEFAULTS, propertyType: 'invalid' }), false);
  assert.equal(calc.isValidStateV2(BASE_DEFAULTS), true);
  assert.equal(Object.keys(calc.PRESETS).length, 4);
  for (const [k, p] of Object.entries(calc.PRESETS)) {
    assert.equal(calc.computeNoBoligDoc(p).ok, true, `Preset ${k} must evaluate cleanly`);
  }
});
