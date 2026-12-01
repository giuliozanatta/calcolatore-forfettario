/*
 * Italian Flat-Rate Tax (Regime Forfettario) Calculator — calculation logic.
 * MIT License. No data ever leaves the browser.
 *
 * INPS parameters change every year: update them in PARAMETRI.
 * Sources: Law 190/2014 (art. 1 c. 54-89), yearly INPS circulars.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Forfettario = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var PARAMETRI = {
    anno: 2026,
    limiteRicavi: 85000,
    aliquotaStartup: 0.05,
    aliquotaOrdinaria: 0.15,
    // INPS (check these every year against the INPS circular)
    gestioneSeparata: 0.2607,
    minimaleArtCom: 18555,
    aliquotaArtigiani: 0.24,
    aliquotaCommercianti: 0.2448,
    riduzioneForfettari: 0.35
  };

  // Profitability coefficients (Annex 4, Law 190/2014)
  var ATTIVITA = [
    { id: "professioni", nome: "Professionals, consulting, science, tech, health, education, finance", coeff: 0.78 },
    { id: "altre", nome: "Other business activities (e.g. services, crafts, non-professional IT)", coeff: 0.67 },
    { id: "intermediari", nome: "Trade intermediaries (agents, brokers)", coeff: 0.62 },
    { id: "ambulante_altro", nome: "Street trading, other products", coeff: 0.54 },
    { id: "commercio", nome: "Wholesale and retail trade", coeff: 0.40 },
    { id: "ambulante_alimentari", nome: "Street trading, food and drinks", coeff: 0.40 },
    { id: "alimentari", nome: "Food and beverage industry", coeff: 0.40 },
    { id: "costruzioni", nome: "Construction and real estate", coeff: 0.86 }
  ];

  function arrotonda(x) {
    return Math.round(x * 100) / 100;
  }

  function coefficiente(idAttivita) {
    for (var i = 0; i < ATTIVITA.length; i++) if (ATTIVITA[i].id === idAttivita) return ATTIVITA[i].coeff;
    throw new Error("Unknown activity: " + idAttivita);
  }

  /*
   * Estimated INPS contributions on gross income (before deduction).
   * cassa: "separata" | "artigiani" | "commercianti" | "nessuna"
   */
  function contributi(redditoLordo, cassa, riduzione35, p) {
    p = p || PARAMETRI;
    if (cassa === "nessuna") return 0;
    if (cassa === "separata") return redditoLordo * p.gestioneSeparata;
    var aliquota = cassa === "artigiani" ? p.aliquotaArtigiani : p.aliquotaCommercianti;
    var base = Math.max(redditoLordo, p.minimaleArtCom);
    var c = base * aliquota;
    if (riduzione35) c *= 1 - p.riduzioneForfettari;
    return c;
  }

  /*
   * opzioni: { ricavi, attivita, startup, cassa, riduzione35, contributiPersonalizzati }
   * Stated simplification: deducted contributions are those accrued in the same year
   * (in reality you deduct those actually paid during the year).
   */
  function calcola(opzioni, p) {
    p = p || PARAMETRI;
    var ricavi = Number(opzioni.ricavi) || 0;
    if (ricavi < 0) throw new Error("Revenue cannot be negative");
    var coeff = coefficiente(opzioni.attivita);
    var redditoLordo = ricavi * coeff;

    var inps = typeof opzioni.contributiPersonalizzati === "number"
      ? opzioni.contributiPersonalizzati
      : contributi(redditoLordo, opzioni.cassa, opzioni.riduzione35, p);

    var imponibile = Math.max(0, redditoLordo - inps);
    var aliquota = opzioni.startup ? p.aliquotaStartup : p.aliquotaOrdinaria;
    var imposta = imponibile * aliquota;
    var totale = inps + imposta;
    var netto = ricavi - totale;

    return {
      ricavi: arrotonda(ricavi),
      coefficiente: coeff,
      redditoLordo: arrotonda(redditoLordo),
      contributi: arrotonda(inps),
      imponibile: arrotonda(imponibile),
      aliquota: aliquota,
      imposta: arrotonda(imposta),
      totaleDaPagare: arrotonda(totale),
      netto: arrotonda(netto),
      nettoMensile: arrotonda(netto / 12),
      pressione: ricavi > 0 ? totale / ricavi : 0,
      superaLimite: ricavi > p.limiteRicavi
    };
  }

  return { PARAMETRI: PARAMETRI, ATTIVITA: ATTIVITA, calcola: calcola, contributi: contributi };
});
