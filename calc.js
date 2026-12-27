'use strict';

// Norway Home Buying Calculator:
// 1. Selveier 2.5% Dokumentavgift vs Borettslag (0% stamp duty + fellesgjeld)
// 2. Utlånsforskriften (2025-2026): 10% equity (90% max LTV), 5x gross income total debt cap,
//    and +3 percentage points / min 7.0% interest rate stress test.
// 3. Kartverket tinglysingsgebyr (545 NOK per document in 2026).
// All monetary values are integer NOK for zero rounding drift.

const LAW_META = Object.freeze({
  region: 'NO',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Finansdepartementet (Utlånsforskriften) & Kartverket (Dokumentavgift)',
  officialUrl: 'https://www.regjeringen.no/no/tema/okonomi-og-budsjett/finansmarkedene/utlansforskriften/id2950469/'
});

const DOKUMENTAVGIFT_BPS = 250; // 2.5%
const TINGLYSING_PER_DOC_NOK = 545; // 2026 Kartverket fee per document (skjøte/andel + pantedokument)
const TINGLYSING_DOCS = 2;
const EQUITY_MIN_PCT = 10; // 2025 Utlånsforskriften: 10% equity / 90% max LTV
const LTV_MAX_PCT = 90;
const DTI_MAX_CAP = 5; // 5x gross annual income
const STRESS_ADD_PCT = 3;
const STRESS_FLOOR_PCT = 7;
const MAX_NOK = 200_000_000;

const DEFAULT_CONFIG = Object.freeze({
  schemaVersion: 1,
  ownership: 'selveier',
  price: 4_500_000,
  equity: 750_000,
  income: 850_000,
  existingDebt: 350_000,
  fellesgjeld: 500_000,
  isNewBuild: false,
  landValue: 1_200_000,
  includeTinglysing: true,
  interestRate: 5.25,
  termYears: 25
});

function clampNok(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_NOK, Math.max(0, Math.round(n)));
}

function clampRate(val, fallback = 5.25) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(20, Math.max(0, Math.round(n * 100) / 100));
}

function clampYears(val, fallback = 25) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(40, Math.max(5, Math.round(n)));
}

function normalizeConfig(input = {}) {
  const ownership = input.ownership === 'borettslag' ? 'borettslag' : 'selveier';
  const price = clampNok(input.price, DEFAULT_CONFIG.price);
  const equity = clampNok(input.equity, DEFAULT_CONFIG.equity);
  const income = clampNok(input.income, DEFAULT_CONFIG.income);
  const existingDebt = clampNok(input.existingDebt, DEFAULT_CONFIG.existingDebt);
  const fellesgjeld = clampNok(input.fellesgjeld, DEFAULT_CONFIG.fellesgjeld);
  const isNewBuild = Boolean(input.isNewBuild);
  const landValue = clampNok(input.landValue, DEFAULT_CONFIG.landValue);
  const includeTinglysing = input.includeTinglysing === undefined ? true : Boolean(input.includeTinglysing);
  const interestRate = clampRate(input.interestRate, DEFAULT_CONFIG.interestRate);
  const termYears = clampYears(input.termYears, DEFAULT_CONFIG.termYears);

  return {
    schemaVersion: 1,
    ownership,
    price,
    equity,
    income,
    existingDebt,
    fellesgjeld,
    isNewBuild,
    landValue,
    includeTinglysing,
    interestRate,
    termYears
  };
}

function parseUtcDateMs(ymd) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(referenceDate = new Date()) {
  const dueMs = parseUtcDateMs(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(d.getTime())) return false;
  const todayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtcMs > dueMs;
}

function monthlyAnnuityNok(principalNok, annualRatePct, years) {
  if (principalNok <= 0 || years <= 0) return 0;
  const months = years * 12;
  const r = annualRatePct / 100 / 12;
  if (r <= 0) return Math.round(principalNok / months);
  const factor = Math.pow(1 + r, months);
  return Math.round((principalNok * r * factor) / (factor - 1));
}

function evaluateScenario(cfg, kind) {
  const isBorettslag = kind === 'borettslag';
  const purchasePrice = cfg.price;
  const fellesgjeld = isBorettslag ? cfg.fellesgjeld : 0;
  const totalPropertyValue = purchasePrice + fellesgjeld;

  const docDutyBasis = isBorettslag
    ? 0
    : (cfg.isNewBuild ? Math.min(purchasePrice, cfg.landValue) : purchasePrice);
  const dokumentavgift = isBorettslag ? 0 : Math.round((docDutyBasis * DOKUMENTAVGIFT_BPS) / 10000);
  const tinglysing = cfg.includeTinglysing ? TINGLYSING_PER_DOC_NOK * TINGLYSING_DOCS : 0;
  const omkostninger = dokumentavgift + tinglysing;

  const totalCashAndLoanNeeded = purchasePrice + omkostninger;
  const bankLoanNeeded = Math.max(0, totalCashAndLoanNeeded - cfg.equity);
  const equityUsedForPurchase = totalCashAndLoanNeeded - bankLoanNeeded;
  const leftoverEquity = Math.max(0, cfg.equity - totalCashAndLoanNeeded);

  const totalHousingDebt = bankLoanNeeded + fellesgjeld;
  const totalDebtAfter = totalHousingDebt + cfg.existingDebt;

  // Utlånsforskriften 10% equity / 90% LTV rule (on property price + fellesgjeld)
  const minEquity10Pct = Math.round((totalPropertyValue * EQUITY_MIN_PCT) / 100);
  const minCashRequired = minEquity10Pct + omkostninger;
  const equityShortfall = Math.max(0, minCashRequired - cfg.equity);
  const ltvPct = totalPropertyValue > 0 ? (totalHousingDebt / totalPropertyValue) * 100 : 0;
  const passesEquity = cfg.equity >= minCashRequired && ltvPct <= LTV_MAX_PCT + 1e-9;

  // Utlånsforskriften 5x gross income total debt cap
  const maxTotalDebt5x = cfg.income * DTI_MAX_CAP;
  const maxHousingDebt5x = Math.max(0, maxTotalDebt5x - cfg.existingDebt);
  const dtiRatio = cfg.income > 0 ? totalDebtAfter / cfg.income : (totalDebtAfter > 0 ? Infinity : 0);
  const dtiHeadroom = maxTotalDebt5x - totalDebtAfter;
  const dtiShortfall = Math.max(0, totalDebtAfter - maxTotalDebt5x);
  const passesDti = totalDebtAfter <= maxTotalDebt5x;

  // Max affordable purchase price under both 5x DTI and 10% equity rules
  let maxPriceByDti;
  let maxPriceByEquity;
  if (isBorettslag) {
    const maxBankLoanDti = Math.max(0, maxTotalDebt5x - cfg.existingDebt - fellesgjeld);
    maxPriceByDti = Math.max(0, maxBankLoanDti + cfg.equity - tinglysing);
    const equityForPriceAndFelles = cfg.equity - tinglysing;
    maxPriceByEquity = Math.max(0, Math.floor((equityForPriceAndFelles * 100) / EQUITY_MIN_PCT) - fellesgjeld);
  } else if (cfg.isNewBuild) {
    const fixedDocDuty = Math.round((cfg.landValue * DOKUMENTAVGIFT_BPS) / 10000);
    maxPriceByDti = Math.max(0, maxHousingDebt5x + cfg.equity - tinglysing - fixedDocDuty);
    maxPriceByEquity = Math.max(0, Math.floor(((cfg.equity - tinglysing - fixedDocDuty) * 100) / EQUITY_MIN_PCT));
  } else {
    // (1 + 0.025) * price <= maxHousingDebt5x + equity - tinglysing
    maxPriceByDti = Math.max(0, Math.floor(((maxHousingDebt5x + cfg.equity - tinglysing) * 10000) / (10000 + DOKUMENTAVGIFT_BPS)));
    // (0.10 + 0.025) * price <= equity - tinglysing
    maxPriceByEquity = Math.max(0, Math.floor(((cfg.equity - tinglysing) * 10000) / (EQUITY_MIN_PCT * 100 + DOKUMENTAVGIFT_BPS)));
  }

  const maxAffordablePrice = Math.max(0, Math.min(maxPriceByDti, maxPriceByEquity));
  const stressRatePct = Math.max(STRESS_FLOOR_PCT, Math.round((cfg.interestRate + STRESS_ADD_PCT) * 100) / 100);
  const monthlyCurrent = monthlyAnnuityNok(bankLoanNeeded, cfg.interestRate, cfg.termYears);
  const monthlyStress = monthlyAnnuityNok(bankLoanNeeded, stressRatePct, cfg.termYears);
  const monthlyStressDelta = monthlyStress - monthlyCurrent;

  let bottleneck = 'ok';
  if (!passesDti && !passesEquity) bottleneck = 'both';
  else if (!passesDti) bottleneck = 'dti';
  else if (!passesEquity) bottleneck = 'equity';

  return {
    kind,
    purchasePrice,
    fellesgjeld,
    totalPropertyValue,
    docDutyBasis,
    dokumentavgift,
    tinglysing,
    omkostninger,
    totalCashAndLoanNeeded,
    bankLoanNeeded,
    equityUsedForPurchase,
    leftoverEquity,
    totalHousingDebt,
    totalDebtAfter,
    minEquity10Pct,
    minCashRequired,
    equityShortfall,
    ltvPct,
    passesEquity,
    maxTotalDebt5x,
    maxHousingDebt5x,
    dtiRatio,
    dtiHeadroom,
    dtiShortfall,
    passesDti,
    maxPriceByDti,
    maxPriceByEquity,
    maxAffordablePrice,
    stressRatePct,
    monthlyCurrent,
    monthlyStress,
    monthlyStressDelta,
    qualified: passesDti && passesEquity,
    bottleneck
  };
}

function evaluateCalculation(input) {
  const config = normalizeConfig(input);
  const selveier = evaluateScenario(config, 'selveier');
  const borettslag = evaluateScenario(config, 'borettslag');
  const active = config.ownership === 'borettslag' ? borettslag : selveier;
  const stampDutySaved = selveier.dokumentavgift - borettslag.dokumentavgift;
  const cashSaved = selveier.omkostninger - borettslag.omkostninger;

  return {
    config,
    selveier,
    borettslag,
    active,
    stampDutySaved,
    cashSaved
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    DOKUMENTAVGIFT_BPS,
    TINGLYSING_PER_DOC_NOK,
    TINGLYSING_DOCS,
    EQUITY_MIN_PCT,
    LTV_MAX_PCT,
    DTI_MAX_CAP,
    STRESS_ADD_PCT,
    STRESS_FLOOR_PCT,
    MAX_NOK,
    DEFAULT_CONFIG,
    clampNok,
    clampRate,
    clampYears,
    normalizeConfig,
    parseUtcDateMs,
    isLawReviewDue,
    monthlyAnnuityNok,
    evaluateScenario,
    evaluateCalculation
  };
}
