'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "no-bolig-doc",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "NO",
    "jurisdiction": "Norway (Kartverket, Skatteetaten & Finansdepartementet)",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Kartverket, Skatteetaten & Finansdepartementet",
    "officialUrl": "https://www.kartverket.no/eiendom/priser-og-gebyr/dokumentavgift",
    "checkedAt": "2027-01-01",
    "timeZone": "Europe/Oslo",
    "sources": [
      "Kartverket — Dokumentavgift (2.5% of market value for selveier; 2.5% of land value for new-build selveier; 0% for borettslag) & 2026 Tinglysingsgebyr (NOK 545 per document).",
      "Skatteetaten — Dokumentavgift 2.5% rate & statutory exemptions (spouse-to-spouse transfers and statutory inheritance shares = NOK 0).",
      "Finansdepartementet — Utlånsforskriften (10% minimum equity / 90% max LTV & 5x gross annual income total debt cap)."
    ],
    "exclusions": [
      "Does not include real estate broker fees, boligkjøperforsikring (buyer insurance), or borettslag transfer/eierskiftegebyr charged by the housing association.",
      "Does not model bank-specific flexible quota (avvikskvote 10%) or interest-rate stress-test annuity cashflows."
    ],
    "assumptions": [
      "All NOK amounts are computed in exact integer øre (1 NOK = 100 øre) with HALF_UP rounding to 2 decimal places.",
      "2026 Kartverket tinglysingsgebyr is NOK 545 per document (1 deed/share transfer + 0/1/2 mortgage documents); fellesgjeld applies only to borettslag."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "no-bolig-doc-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "no2026"
    }
  ],
  "format": {
    "currency": "NOK",
    "moneyDigits": 2,
    "decimal": ".",
    "group": " ",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "propertyType",
      "type": "enum",
      "options": [
        "selveier",
        "new_build_selveier",
        "borettslag"
      ],
      "default": "selveier",
      "privacy": "private",
      "required": true
    },
    {
      "id": "isExemptTransfer",
      "type": "enum",
      "options": [
        "no",
        "yes"
      ],
      "default": "no",
      "privacy": "private",
      "required": true
    },
    {
      "id": "purchasePriceNok",
      "type": "money",
      "min": "0",
      "max": "20000000000",
      "default": "5000000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "landValueShareNok",
      "type": "money",
      "min": "0",
      "max": "20000000000",
      "default": "1000000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "fellesgjeldNok",
      "type": "money",
      "min": "0",
      "max": "20000000000",
      "default": "0.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "mortgageDocs",
      "type": "enum",
      "options": [
        "0",
        "1",
        "2"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "grossIncomeNok",
      "type": "money",
      "min": "0",
      "max": "20000000000",
      "default": "900000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "existingDebtNok",
      "type": "money",
      "min": "0",
      "max": "20000000000",
      "default": "300000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "params": {
    "no2026": {
      "zero": "0",
      "one": "1",
      "five": "5",
      "ten": "10",
      "hundred": "100",
      "docDutyBps": "250",
      "tenThousand": "10000",
      "tinglysingPerDocOre": "54500",
      "validPropertyTypeTable": {
        "selveier": "1",
        "new_build_selveier": "1",
        "borettslag": "1"
      },
      "isBorettslagTable": {
        "selveier": "0",
        "new_build_selveier": "0",
        "borettslag": "1"
      },
      "isNewBuildTable": {
        "selveier": "0",
        "new_build_selveier": "1",
        "borettslag": "0"
      },
      "validExemptTable": {
        "no": "1",
        "yes": "1"
      },
      "isExemptTable": {
        "no": "0",
        "yes": "1"
      },
      "validMortgageDocsTable": {
        "0": "1",
        "1": "1",
        "2": "1"
      },
      "mortgageDocsCountTable": {
        "0": "0",
        "1": "1",
        "2": "2"
      }
    }
  },
  "nodes": [
    {
      "id": "propValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validPropertyTypeTable",
        "$in.propertyType"
      ]
    },
    {
      "id": "guardPropertyType",
      "op": "round.clamp",
      "args": [
        "$n.propValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "propertyType"
    },
    {
      "id": "exemptValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validExemptTable",
        "$in.isExemptTransfer"
      ]
    },
    {
      "id": "guardExempt",
      "op": "round.clamp",
      "args": [
        "$n.exemptValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "isExemptTransfer"
    },
    {
      "id": "mortValidRaw",
      "op": "lookup.exact",
      "args": [
        "$p.validMortgageDocsTable",
        "$in.mortgageDocs"
      ]
    },
    {
      "id": "guardMortgageDocs",
      "op": "round.clamp",
      "args": [
        "$n.mortValidRaw"
      ],
      "hardMin": "1",
      "hardMax": "1",
      "errorField": "mortgageDocs"
    },
    {
      "id": "guardPrice",
      "op": "round.clamp",
      "args": [
        "$in.purchasePriceNok"
      ],
      "hardMin": "0",
      "hardMax": "20000000000",
      "errorField": "purchasePriceNok"
    },
    {
      "id": "guardLand",
      "op": "round.clamp",
      "args": [
        "$in.landValueShareNok"
      ],
      "hardMin": "0",
      "hardMax": "20000000000",
      "errorField": "landValueShareNok"
    },
    {
      "id": "guardFelles",
      "op": "round.clamp",
      "args": [
        "$in.fellesgjeldNok"
      ],
      "hardMin": "0",
      "hardMax": "20000000000",
      "errorField": "fellesgjeldNok"
    },
    {
      "id": "guardIncome",
      "op": "round.clamp",
      "args": [
        "$in.grossIncomeNok"
      ],
      "hardMin": "0",
      "hardMax": "20000000000",
      "errorField": "grossIncomeNok"
    },
    {
      "id": "guardExistingDebt",
      "op": "round.clamp",
      "args": [
        "$in.existingDebtNok"
      ],
      "hardMin": "0",
      "hardMax": "20000000000",
      "errorField": "existingDebtNok"
    },
    {
      "id": "zeroVal",
      "op": "math.add",
      "args": [
        "$p.zero",
        "$p.zero"
      ]
    },
    {
      "id": "isBorettslagNum",
      "op": "lookup.exact",
      "args": [
        "$p.isBorettslagTable",
        "$in.propertyType"
      ],
      "requires": [
        "$n.guardPropertyType"
      ]
    },
    {
      "id": "isBorettslag",
      "op": "logic.eq",
      "args": [
        "$n.isBorettslagNum",
        "$p.one"
      ]
    },
    {
      "id": "isNewBuildNum",
      "op": "lookup.exact",
      "args": [
        "$p.isNewBuildTable",
        "$in.propertyType"
      ],
      "requires": [
        "$n.guardPropertyType"
      ]
    },
    {
      "id": "isNewBuild",
      "op": "logic.eq",
      "args": [
        "$n.isNewBuildNum",
        "$p.one"
      ]
    },
    {
      "id": "isExemptNum",
      "op": "lookup.exact",
      "args": [
        "$p.isExemptTable",
        "$in.isExemptTransfer"
      ],
      "requires": [
        "$n.guardExempt"
      ]
    },
    {
      "id": "isExempt",
      "op": "logic.eq",
      "args": [
        "$n.isExemptNum",
        "$p.one"
      ]
    },
    {
      "id": "landExcessRaw",
      "op": "math.sub",
      "args": [
        "$in.landValueShareNok",
        "$in.purchasePriceNok"
      ],
      "requires": [
        "$n.guardPrice",
        "$n.guardLand"
      ]
    },
    {
      "id": "landExcessChecked",
      "op": "logic.if",
      "args": [
        "$n.isNewBuild",
        "$n.landExcessRaw",
        "$n.zeroVal"
      ]
    },
    {
      "id": "guardLandWithinPrice",
      "op": "round.clamp",
      "args": [
        "$n.landExcessChecked"
      ],
      "hardMin": "-20000000000",
      "hardMax": "0",
      "errorField": "landValueShareNok"
    },
    {
      "id": "effectiveFellesgjeldNok",
      "op": "logic.if",
      "args": [
        "$n.isBorettslag",
        "$in.fellesgjeldNok",
        "$n.zeroVal"
      ],
      "requires": [
        "$n.guardFelles"
      ]
    },
    {
      "id": "totalPropertyValueNok",
      "op": "math.add",
      "args": [
        "$in.purchasePriceNok",
        "$n.effectiveFellesgjeldNok"
      ],
      "requires": [
        "$n.guardPrice"
      ]
    },
    {
      "id": "isDocDutyZero",
      "op": "logic.or",
      "args": [
        "$n.isExempt",
        "$n.isBorettslag"
      ]
    },
    {
      "id": "nonExemptBaseNok",
      "op": "logic.if",
      "args": [
        "$n.isNewBuild",
        "$in.landValueShareNok",
        "$in.purchasePriceNok"
      ],
      "requires": [
        "$n.guardLandWithinPrice"
      ]
    },
    {
      "id": "docTaxBaseNok",
      "op": "logic.if",
      "args": [
        "$n.isDocDutyZero",
        "$n.zeroVal",
        "$n.nonExemptBaseNok"
      ]
    },
    {
      "id": "dokumentavgiftNok",
      "op": "math.mulDivRound",
      "args": [
        "$n.docTaxBaseNok",
        "$p.docDutyBps",
        "$p.tenThousand"
      ]
    },
    {
      "id": "fullSelveierDutyNok",
      "op": "math.mulDivRound",
      "args": [
        "$in.purchasePriceNok",
        "$p.docDutyBps",
        "$p.tenThousand"
      ],
      "requires": [
        "$n.guardPrice"
      ]
    },
    {
      "id": "dutySavingsNok",
      "op": "math.sub",
      "args": [
        "$n.fullSelveierDutyNok",
        "$n.dokumentavgiftNok"
      ]
    },
    {
      "id": "deedFeeNok",
      "op": "math.add",
      "args": [
        "$p.tinglysingPerDocOre",
        "$p.zero"
      ]
    },
    {
      "id": "mortgageDocsCount",
      "op": "lookup.exact",
      "args": [
        "$p.mortgageDocsCountTable",
        "$in.mortgageDocs"
      ],
      "requires": [
        "$n.guardMortgageDocs"
      ]
    },
    {
      "id": "mortgageRegFeeNok",
      "op": "math.mul",
      "args": [
        "$n.mortgageDocsCount",
        "$p.tinglysingPerDocOre"
      ]
    },
    {
      "id": "tinglysingFeeNok",
      "op": "math.add",
      "args": [
        "$n.deedFeeNok",
        "$n.mortgageRegFeeNok"
      ]
    },
    {
      "id": "totalOmkostningerNok",
      "op": "math.add",
      "args": [
        "$n.dokumentavgiftNok",
        "$n.tinglysingFeeNok"
      ]
    },
    {
      "id": "minEquity10PctNok",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalPropertyValueNok",
        "$p.ten",
        "$p.hundred"
      ]
    },
    {
      "id": "minCashRequiredNok",
      "op": "math.add",
      "args": [
        "$n.minEquity10PctNok",
        "$n.totalOmkostningerNok"
      ]
    },
    {
      "id": "maxHousingDebt90Raw",
      "op": "math.sub",
      "args": [
        "$n.totalPropertyValueNok",
        "$n.minEquity10PctNok"
      ]
    },
    {
      "id": "maxMortgage90Raw",
      "op": "math.sub",
      "args": [
        "$n.maxHousingDebt90Raw",
        "$n.effectiveFellesgjeldNok"
      ]
    },
    {
      "id": "maxMortgage90LtvNok",
      "op": "math.max",
      "args": [
        "$n.zeroVal",
        "$n.maxMortgage90Raw"
      ]
    },
    {
      "id": "impliedHousingDebtNok",
      "op": "math.add",
      "args": [
        "$n.maxMortgage90LtvNok",
        "$n.effectiveFellesgjeldNok"
      ]
    },
    {
      "id": "maxTotalDebt5xNok",
      "op": "math.mul",
      "args": [
        "$in.grossIncomeNok",
        "$p.five"
      ],
      "requires": [
        "$n.guardIncome"
      ]
    },
    {
      "id": "maxHousingDebt5xRaw",
      "op": "math.sub",
      "args": [
        "$n.maxTotalDebt5xNok",
        "$in.existingDebtNok"
      ],
      "requires": [
        "$n.guardExistingDebt"
      ]
    },
    {
      "id": "maxHousingDebt5xNok",
      "op": "math.max",
      "args": [
        "$n.zeroVal",
        "$n.maxHousingDebt5xRaw"
      ]
    },
    {
      "id": "impliedTotalDebtNok",
      "op": "math.add",
      "args": [
        "$n.impliedHousingDebtNok",
        "$in.existingDebtNok"
      ],
      "requires": [
        "$n.guardExistingDebt"
      ]
    },
    {
      "id": "exceeds5xDti",
      "op": "logic.gt",
      "args": [
        "$n.impliedTotalDebtNok",
        "$n.maxTotalDebt5xNok"
      ]
    },
    {
      "id": "dtiShortfallRaw",
      "op": "math.sub",
      "args": [
        "$n.impliedTotalDebtNok",
        "$n.maxTotalDebt5xNok"
      ]
    },
    {
      "id": "dtiShortfallNok",
      "op": "math.max",
      "args": [
        "$n.zeroVal",
        "$n.dtiShortfallRaw"
      ]
    },
    {
      "id": "priceIsPositive",
      "op": "logic.gt",
      "args": [
        "$in.purchasePriceNok",
        "$n.zeroVal"
      ]
    },
    {
      "id": "safePriceDenom",
      "op": "logic.if",
      "args": [
        "$n.priceIsPositive",
        "$in.purchasePriceNok",
        "$p.one"
      ]
    },
    {
      "id": "closingPctBpsRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalOmkostningerNok",
        "$p.tenThousand",
        "$n.safePriceDenom"
      ]
    },
    {
      "id": "closingPctBps",
      "op": "logic.if",
      "args": [
        "$n.priceIsPositive",
        "$n.closingPctBpsRaw",
        "$n.zeroVal"
      ]
    }
  ],
  "outputs": [
    {
      "id": "docTaxBaseNok",
      "ref": "$n.docTaxBaseNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "dokumentavgiftNok",
      "ref": "$n.dokumentavgiftNok",
      "type": "money",
      "primary": true
    },
    {
      "id": "deedFeeNok",
      "ref": "$n.deedFeeNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "mortgageRegFeeNok",
      "ref": "$n.mortgageRegFeeNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "tinglysingFeeNok",
      "ref": "$n.tinglysingFeeNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalOmkostningerNok",
      "ref": "$n.totalOmkostningerNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "dutySavingsNok",
      "ref": "$n.dutySavingsNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "effectiveFellesgjeldNok",
      "ref": "$n.effectiveFellesgjeldNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "totalPropertyValueNok",
      "ref": "$n.totalPropertyValueNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "minEquity10PctNok",
      "ref": "$n.minEquity10PctNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "minCashRequiredNok",
      "ref": "$n.minCashRequiredNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "maxMortgage90LtvNok",
      "ref": "$n.maxMortgage90LtvNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "maxTotalDebt5xNok",
      "ref": "$n.maxTotalDebt5xNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "maxHousingDebt5xNok",
      "ref": "$n.maxHousingDebt5xNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "impliedTotalDebtNok",
      "ref": "$n.impliedTotalDebtNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "dtiShortfallNok",
      "ref": "$n.dtiShortfallNok",
      "type": "money",
      "primary": false
    },
    {
      "id": "exceeds5xDti",
      "ref": "$n.exceeds5xDti",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "isDocDutyZero",
      "ref": "$n.isDocDutyZero",
      "type": "boolean",
      "primary": false
    },
    {
      "id": "closingPctBps",
      "ref": "$n.closingPctBps",
      "type": "integer",
      "primary": false
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ]
  },
  "oracles": {
    "file": "tools/oracles/index.json"
  },
  "acceptance": {
    "desktopMaxWidth": 1280,
    "mobileMinWidth": 360,
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ]
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
