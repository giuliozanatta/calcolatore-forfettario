// Run with: node test/calc.test.js
const assert = require("assert");
const F = require("../calc.js");

// Professional, Gestione Separata, 15%, €30,000
let r = F.calcola({ ricavi: 30000, attivita: "professioni", cassa: "separata", startup: false });
assert.strictEqual(r.redditoLordo, 23400);
assert.strictEqual(r.contributi, 6100.38);           // 23.400 × 26,07%
assert.strictEqual(r.imponibile, 17299.62);
assert.strictEqual(r.imposta, 2594.94);               // 15%
assert.strictEqual(r.netto, 21304.68);

// Startup 5%
r = F.calcola({ ricavi: 30000, attivita: "professioni", cassa: "separata", startup: true });
assert.strictEqual(r.imposta, 864.98);

// Craftsperson below the minimum pays the fixed amount, with 35% reduction
r = F.calcola({ ricavi: 10000, attivita: "altre", cassa: "artigiani", riduzione35: true });
assert.strictEqual(r.contributi, 2941.49);            // 18,808 × 24% × 0.65 + 7.44 maternity
assert.strictEqual(r.contributiVariabili, 0);
assert.strictEqual(r.imponibile, 3758.51);

// Artigiano above the minimum: variable part, with +1 point above 56,224
r = F.calcola({ ricavi: 100000, attivita: "professioni", cassa: "artigiani" });
assert.strictEqual(r.contributiFissi, 4521.36);       // INPS 2026 official figure
assert.strictEqual(r.contributiVariabili, 14423.84);  // (56,224-18,808)×24% + (78,000-56,224)×25%

// Taxable income never negative
r = F.calcola({ ricavi: 1000, attivita: "commercio", cassa: "commercianti" });
assert.strictEqual(r.imponibile, 0);
assert.strictEqual(r.imposta, 0);

// Custom contributions and revenue limit
r = F.calcola({ ricavi: 90000, attivita: "professioni", cassa: "nessuna", contributiPersonalizzati: 10000 });
assert.strictEqual(r.contributi, 10000);
assert.strictEqual(r.superaLimite, true);

assert.throws(() => F.calcola({ ricavi: 1, attivita: "boh", cassa: "separata" }));

// ---- Two-year payment schedule ----
const fmt = (y) => y.rate.map((x) => `${x.data} ${x.voce} ${x.importo}`);

// Professional, Gestione Separata: 2025 = 30,000 (advances paid 2,000 tax + 5,000 INPS), 2026 = 40,000
let s = F.pianoPagamenti({ anno: 2025, ricavi1: 30000, ricavi2: 40000, attivita: "professioni", cassa: "separata",
  accontiImpostaPagati1: 2000, accontiInpsPagati1: 5000 });
let [y26, y27] = s.pagamenti;
assert.strictEqual(y26.saldoImposta, 594.94);           // 2,594.94 - 2,000
assert.strictEqual(y26.accontiImposta, 2594.94);        // 100% of 2025 tax, 50% + 50%
assert.strictEqual(y26.saldoInps, 1100.38);             // 6,100.38 - 5,000
assert.strictEqual(y26.accontiInps, 4880.3);            // 80% of 6,100.38
assert.deepStrictEqual(fmt(y26), [
  "2026-06-30 Substitute tax balance 2025 594.94",
  "2026-06-30 Substitute tax 1st advance 2026 1297.47",
  "2026-06-30 INPS variable contributions balance 2025 1100.38",
  "2026-06-30 INPS variable contributions 1st advance 2026 2440.15",
  "2026-11-30 Substitute tax 2nd advance 2026 1297.47",
  "2026-11-30 INPS variable contributions 2nd advance 2026 2440.15"
]);
assert.strictEqual(y27.saldoImposta, 864.98);           // 3,459.92 - 2,594.94
assert.strictEqual(y27.saldoInps, 3253.54);             // 8,133.84 - 4,880.30
assert.strictEqual(y27.accontiImposta, 3459.92);

// Artigiano with reduction (2025 fixed part uses the 2025 minimum of 18,555): quarterly fixed instalments, weekend shift, small acconto in one go
s = F.pianoPagamenti({ anno: 2025, ricavi1: 10000, ricavi2: 10000, attivita: "altre", cassa: "artigiani", riduzione35: true,
  startup: true, accontiImpostaPagati1: 0, accontiInpsPagati1: 0 });
y26 = s.pagamenti[0];
assert.deepStrictEqual(fmt(y26), [
  "2026-02-16 INPS fixed contributions, 4th instalment 2025 725.51",
  "2026-05-18 INPS fixed contributions, 1st instalment 2026 735.37",
  "2026-06-30 Substitute tax balance 2025 189.9",
  "2026-06-30 Substitute tax 1st advance 2026 0",
  "2026-08-20 INPS fixed contributions, 2nd instalment 2026 735.37",
  "2026-11-16 INPS fixed contributions, 3rd instalment 2026 735.37",
  "2026-11-30 Substitute tax 2nd advance 2026 189.9"
]);

// Advance overpaid: negative balance = credit
s = F.pianoPagamenti({ anno: 2025, ricavi1: 20000, ricavi2: 20000, attivita: "professioni", cassa: "separata",
  accontiImpostaPagati1: 5000, accontiInpsPagati1: 0 });
assert.ok(s.pagamenti[0].saldoImposta < 0);

console.log("All tests passed ✔");
