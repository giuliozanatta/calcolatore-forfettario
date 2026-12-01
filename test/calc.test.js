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
assert.strictEqual(r.contributi, 2894.58);            // 18.555 × 24% × 0,65
assert.strictEqual(r.imponibile, 3805.42);

// Taxable income never negative
r = F.calcola({ ricavi: 1000, attivita: "commercio", cassa: "commercianti" });
assert.strictEqual(r.imponibile, 0);
assert.strictEqual(r.imposta, 0);

// Custom contributions and revenue limit
r = F.calcola({ ricavi: 90000, attivita: "professioni", cassa: "nessuna", contributiPersonalizzati: 10000 });
assert.strictEqual(r.contributi, 10000);
assert.strictEqual(r.superaLimite, true);

assert.throws(() => F.calcola({ ricavi: 1, attivita: "boh", cassa: "separata" }));

console.log("All tests passed ✔");
