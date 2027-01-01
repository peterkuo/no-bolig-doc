# LAW-SPEC: Norway 2026 Property Transfer Stamp Duty (Dokumentavgift 2.5% & Tinglysingsgebyr) (`no-bolig-doc`)

## 1. Metadata & Effective Window
- **App Slug**: `no-bolig-doc`
- **Jurisdiction**: Norway (NO — Kartverket, Skatteetaten & Finansdepartementet)
- **Statute / Scheme**: Dokumentavgiftsloven (2.5% Dokumentavgift on Freehold *Selveier* Market Value; 2.5% on Land Share *Tomteverdi* for New-Build *Selveier*; 0% Exempt for *Borettslag* Co-Op Shares & Statutory Inheritance/Spouse Transfers) + Fixed 2026 Kartverket *Tinglysingsgebyr* (NOK 545 per document) + *Utlånsforskriften* (10% Minimum Equity / 90% Max LTV & 5× Gross Income Total Debt Cap)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: NOK (kr); exact integer øre (`1 NOK = 100 øre`), rounded half-up to 2 decimal places (`HALF_UP`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Kartverket (Norwegian Mapping Authority) | Dokumentavgift (2,5 % av markedsverdi for selveier; fritak for borettslag) & Tinglysingsgebyr (545 kr per dokument i 2026) | https://www.kartverket.no/eiendom/priser-og-gebyr/dokumentavgift |
| S2 | Skatteetaten (Norwegian Tax Administration) | Dokumentavgift — Sats 2,5 % & Lovbestemte fritak (arv, ektefelle, borettslag) | https://www.skatteetaten.no/person/avgifter/dokumentavgift/ |
| S3 | Finansdepartementet (Ministry of Finance) | Utlånsforskriften (10 % egenkapital / 90 % belåningsgrad fra 2025 & 5× brutto årsinntekt gjeldsgrad) | https://www.regjeringen.no/no/tema/okonomi-og-budsjett/finansmarkedene/utlansforskriften/id2950469/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `propertyType` | enum | `selveier` \| `borettslag` \| `new_build_selveier` | `selveier` | `selveier`: 2.5% on full purchase price; `borettslag`: `0%` dokumentavgift; `new_build_selveier`: 2.5% on land share (*tomteverdi*) only. |
| `isExemptTransfer` | enum | `no` \| `yes` | `no` | Statutory exemption (e.g. spouse-to-spouse transfer or statutory inheritance share *arv / ektefelle*) -> `NOK 0` dokumentavgift. |
| `purchasePriceNok` | money | `0.00` .. `200000000.00` | `5000000.00` | Market/sales value (*salgsverdi*) in NOK (ungrouped, <= 2 decimal places). |
| `landValueShareNok` | money | `0.00` .. `200000000.00` | `1000000.00` | Land value share (*tomteverdi*) used when `propertyType == 'new_build_selveier'`. Must be `<= purchasePriceNok` when `propertyType == 'new_build_selveier'`. |
| `fellesgjeldNok` | money | `0.00` .. `200000000.00` | `0.00` | Co-op shared debt (*fellesgjeld*) in NOK; included in total property value for *Utlånsforskriften* 10% equity / 5× DTI checks when `propertyType == 'borettslag'`, ignored (`0`) otherwise. |
| `mortgageDocs` | enum | `0` \| `1` \| `2` | `1` | Number of mortgage documents (*pantedokumenter*) registered with Kartverket in addition to the 1 deed/share transfer (*skjøte / hjemmelsoverføring*). |
| `grossIncomeNok` | money | `0.00` .. `200000000.00` | `900000.00` | Gross annual household income (*brutto årsinntekt*) in NOK for 5× DTI cap check. |
| `existingDebtNok` | money | `0.00` .. `200000000.00` | `300000.00` | Existing debt & credit limits (student loan, car loan, credit cards) in NOK. |

### 3.2 Core Statutory Constants (2026, S1, S2, S3)
1. **Dokumentavgift Rate (S1, S2)**: **`2.5%`** (`250 / 10000`) of market value (*salgsverdi*) for existing freehold (*selveier*); **`2.5%`** of land value only (*tomteverdi*) for newly built freehold (*new_build_selveier*); **`0%`** for *borettslag* (housing cooperative shares).
2. **Exempt Transfers (S2)**: Spouse-to-spouse transfers (*ektefelle*) and statutory inheritance shares (*arv etter arveloven*) are **`0%`** exempt from *dokumentavgift*.
3. **Kartverket Tinglysingsgebyr (2026, S1)**: **`NOK 545.00`** (`54500 øre`) per registered document for both *fast eiendom* (selveier) and *borettslagsandel*:
   - Deed / share transfer (*skjøte*): `1 × NOK 545 = NOK 545.00`.
   - Mortgage documents (*pantedokument*): `mortgageDocs × NOK 545` (`0` -> `NOK 0`, `1` -> `NOK 545`, `2` -> `NOK 1,090`).
   - Total *tinglysingsgebyr*: `(1 + mortgageDocs) × NOK 545` (`NOK 545`, `NOK 1,090`, or `NOK 1,635`).
4. **Utlånsforskriften (2025–2026, S3)**:
   - **10% Minimum Equity (90% Max LTV)**: Applied to `totalPropertyValueNok = purchasePriceNok + effectiveFellesgjeldNok`.
   - **5× Gross Annual Income Debt Cap**: `maxTotalDebt5xNok = grossIncomeNok × 5`; `maxHousingDebt5xNok = max(0, maxTotalDebt5xNok - existingDebtNok)`.

### 3.3 Exact Calculation Algorithm
```text
effectiveFellesgjeldNok = fellesgjeldNok if propertyType == 'borettslag' else 0
totalPropertyValueNok = purchasePriceNok + effectiveFellesgjeldNok

if isExemptTransfer == 'yes' or propertyType == 'borettslag':
  docTaxBaseNok = 0
elif propertyType == 'new_build_selveier':
  docTaxBaseNok = landValueShareNok
else:
  docTaxBaseNok = purchasePriceNok

dokumentavgiftNok = roundHalfUp(docTaxBaseNok * 250 / 10000)
fullSelveierDutyNok = roundHalfUp(purchasePriceNok * 250 / 10000)
dutySavingsNok = fullSelveierDutyNok - dokumentavgiftNok

deedFeeNok = 545.00
mortgageRegFeeNok = mortgageDocs * 545.00
tinglysingFeeNok = deedFeeNok + mortgageRegFeeNok
totalOmkostningerNok = dokumentavgiftNok + tinglysingFeeNok

minEquity10PctNok = roundHalfUp(totalPropertyValueNok * 10 / 100)
minCashRequiredNok = minEquity10PctNok + totalOmkostningerNok
maxMortgage90LtvNok = max(0, totalPropertyValueNok - minEquity10PctNok - effectiveFellesgjeldNok)

maxTotalDebt5xNok = grossIncomeNok * 5
maxHousingDebt5xNok = max(0, maxTotalDebt5xNok - existingDebtNok)
impliedHousingDebtNok = maxMortgage90LtvNok + effectiveFellesgjeldNok
impliedTotalDebtNok = impliedHousingDebtNok + existingDebtNok
exceeds5xDti = impliedTotalDebtNok > maxTotalDebt5xNok
dtiShortfallNok = max(0, impliedTotalDebtNok - maxTotalDebt5xNok)
```

## 4. Independent Ground-Truth Spot Checks (7 Cases)
1. **Case 1 (Selveier NOK 5,000,000 -> 2.5% = NOK 125,000 + NOK 1,090 tinglysing = NOK 126,090)**: `propertyType=selveier, purchasePriceNok=5000000.00, isExemptTransfer=no, mortgageDocs=1 -> dokumentavgiftNok=125000.00, tinglysingFeeNok=1090.00, totalOmkostningerNok=126090.00` (S1).
2. **Case 2 (Selveier NOK 3,200,000 -> 2.5% = NOK 80,000)**: `propertyType=selveier, purchasePriceNok=3200000.00, isExemptTransfer=no, mortgageDocs=1 -> dokumentavgiftNok=80000.00, totalOmkostningerNok=81090.00` (S1).
3. **Case 3 (Borettslag NOK 4,500,000 -> exempt NOK 0 dokumentavgift)**: `propertyType=borettslag, purchasePriceNok=4500000.00, isExemptTransfer=no, mortgageDocs=1 -> dokumentavgiftNok=0.00, tinglysingFeeNok=1090.00, totalOmkostningerNok=1090.00, dutySavingsNok=112500.00` (S1, S2).
4. **Case 4 (New-build selveier NOK 6,000,000 with NOK 1,200,000 land share -> 2.5% on land share = NOK 30,000)**: `propertyType=new_build_selveier, purchasePriceNok=6000000.00, landValueShareNok=1200000.00, isExemptTransfer=no -> dokumentavgiftNok=30000.00, dutySavingsNok=120000.00` (S1).
5. **Case 5 (Exempt spouse/inheritance transfer on NOK 5,000,000 selveier -> NOK 0 dokumentavgift)**: `propertyType=selveier, purchasePriceNok=5000000.00, isExemptTransfer=yes -> docTaxBaseNok=0.00, dokumentavgiftNok=0.00, dutySavingsNok=125000.00` (S2).
6. **Case 6 (Cash purchase / deed only vs 2 mortgages Kartverket tinglysingsgebyr)**: `mortgageDocs=0 -> tinglysingFeeNok=545.00`; `mortgageDocs=2 -> tinglysingFeeNok=1635.00` (S1).
7. **Case 7 (Utlånsforskriften 10% equity & 5× DTI with Borettslag fellesgjeld)**: `propertyType=borettslag, purchasePriceNok=4000000.00, fellesgjeldNok=500000.00, grossIncomeNok=900000.00, existingDebtNok=300000.00 -> totalPropertyValueNok=4500000.00, minEquity10PctNok=450000.00, maxTotalDebt5xNok=4500000.00, impliedTotalDebtNok=4350000.00, exceeds5xDti=false` (S3).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Norway 2026 Dokumentavgift (2.5% selveier, 2.5% land share new-build, 0% borettslag and exempt transfers) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B11 NL-NO | `implementation-bug` | MISMATCH (MED): calc.js matches 2.5% selveier, 0% borettslag, and new-build land-share (Cases 1-4), but omits isExemptTransfer logic (Case 5 returns 125,000 instead of 0). | S1, S2 |
| 2027-01-01 | T2-MEDIUM #20 v1.2 Upgrade | `verified-enacted-in-force` | Resolved isExemptTransfer (Case 5 -> 0 NOK), verified 2026 Kartverket tinglysingsgebyr (545 NOK/doc) & Utlånsforskriften 10% equity / 5x DTI rules, migrated to calculator-kit v1.2 single-engine descriptor with 34 independent Oracles. | S1, S2, S3 |
