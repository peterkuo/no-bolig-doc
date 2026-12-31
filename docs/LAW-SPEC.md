# LAW-SPEC: Norway 2026 Property Transfer Stamp Duty (Dokumentavgift 2.5% & Tinglysingsgebyr) (`no-bolig-doc`)

## 1. Metadata & Effective Window
- **App Slug**: `no-bolig-doc`
- **Jurisdiction**: Norway (NO — Kartverket & Skatteetaten)
- **Statute / Scheme**: Dokumentavgiftsloven — 2.5% Dokumentavgift on Freehold (*Selveier*) Market Value (Exempt for *Borettslag* Co-Op Shares & Statutory Inheritance/Spouse Transfers) + Fixed Kartverket Tinglysingsgebyr
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: NOK (kr); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `DRAFT`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Kartverket (Norwegian Mapping Authority) | Dokumentavgift (2,5 % av markedsverdi for selveier; fritak for borettslag) & Tinglysingsgebyr | https://www.kartverket.no/eiendom/priser-og-gebyr/dokumentavgift |
| S2 | Skatteetaten (Norwegian Tax Administration) | Dokumentavgift — Sats 2,5 % & Lovbestemte fritak (arv, ektefelle, borettslag) | https://www.skatteetaten.no/person/avgifter/dokumentavgift/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `propertyType` | enum | `selveier` \| `borettslag` \| `new_build_selveier` | `selveier` | `selveier`: 2.5% on full purchase price; `borettslag`: `0%` dokumentavgift; `new_build_selveier`: 2.5% on land share (*tomteverdi*) only. |
| `purchasePriceNok` | number | `>= 0` | `5000000` | Market/sales value (*salgsverdi*) in NOK. |
| `landValueShareNok` | number | `>= 0` | `1000000` | Land value share (*tomteverdi*) used when `propertyType == 'new_build_selveier'`. |
| `isExemptTransfer` | boolean | `true` \| `false` | `false` | Statutory exemption (e.g. spouse transfer or statutory inheritance share) -> `NOK 0` dokumentavgift. |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **Dokumentavgift Rate**: **`2.5%`** (`0.025`) of market value (*salgsverdi*) for existing freehold (*selveier*); **`2.5%`** of land value only for newly built freehold; **`0%`** for *borettslag* (housing cooperative shares).
2. **Exempt Transfers**: Spouse-to-spouse transfers and statutory inheritance shares are **`0%`** exempt.

### 3.3 Exact Calculation Algorithm
```text
if isExemptTransfer or propertyType == 'borettslag':
  docTaxBaseNok = 0
elif propertyType == 'new_build_selveier':
  docTaxBaseNok = landValueShareNok
else:
  docTaxBaseNok = purchasePriceNok
dokumentavgiftNok = round2(docTaxBaseNok * 0.025)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Selveier NOK 5,000,000 -> 2.5% = NOK 125,000)**: `propertyType=selveier, purchasePriceNok=5000000, dokumentavgiftNok=125000` (S1).
2. **Case 2 (Selveier NOK 3,200,000 -> 2.5% = NOK 80,000)**: `propertyType=selveier, purchasePriceNok=3200000, dokumentavgiftNok=80000` (S1).
3. **Case 3 (Borettslag NOK 4,500,000 -> exempt NOK 0 dokumentavgift)**: `propertyType=borettslag, purchasePriceNok=4500000, dokumentavgiftNok=0` (S1, S2).
4. **Case 4 (New-build selveier NOK 6,000,000 with NOK 1,200,000 land share -> 2.5% on land share = NOK 30,000)**: `propertyType=new_build_selveier, purchasePriceNok=6000000, landValueShareNok=1200000, dokumentavgiftNok=30000` (S1).
5. **Case 5 (Exempt spouse/inheritance transfer on NOK 5,000,000 selveier -> NOK 0 dokumentavgift)**: `propertyType=selveier, purchasePriceNok=5000000, isExemptTransfer=true, dokumentavgiftNok=0` (S2).

## 5. Uncertainties & Open Questions
- Runtime discrepancy (`MISMATCH`, `MED`): `calc.js` (`evaluateScenario`) implements `2.5%` dokumentavgift, `0%` borettslag, and new-build land-share duty matching Cases 1–4, but omits any `isExemptTransfer` field or spouse/inheritance exemption logic so Case 5 (`5,000,000 NOK` exempt transfer) erroneously returns `125,000 NOK` instead of `0 NOK`.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Norway 2026 Dokumentavgift (2.5% selveier, 2.5% land share new-build, 0% borettslag and exempt transfers) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T3-B11 NL-NO | `implementation-bug` | MISMATCH (MED): calc.js matches 2.5% selveier, 0% borettslag, and new-build land-share (Cases 1-4), but omits isExemptTransfer logic (Case 5 returns 125,000 instead of 0). | S1, S2 |
