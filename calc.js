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
    minimaleArtCom: 18808,          // 2026, INPS circular 14/2026
    minimaliPrecedenti: { 2025: 18555, 2024: 18415 }, // used by the two-year schedule
    sogliaAliquotaMaggiorata: 56224, // above this, artigiani/commercianti rate +1 point
    aliquotaArtigiani: 0.24,
    aliquotaCommercianti: 0.2448,
    maternita: 7.44,                 // yearly maternity contribution (not reduced)
    riduzioneForfettari: 0.35,
    // Advance payments (acconti) of the substitute tax, historical method
    accontoQuotaPrima: 0.5,          // forfettari: 50% June + 50% November
    accontoMinimo: 51.65,            // below this, no acconto is due
    accontoUnicaSoglia: 257.52,      // below this, a single acconto in November
    accontoGestioneSeparata: 0.8,    // Gestione Separata: 80% of previous year, 40% + 40%
    accontoEccedenza: 1.0            // artigiani/commercianti above minimum: 100%, 50% + 50%
  };

  // Profitability coefficients (Annex 4, Law 190/2014)
  var ATTIVITA = [
    { id: "professioni", it: "Professioni, consulenza, scienza, tecnica, sanità, istruzione, finanza", nome: "Professionals, consulting, science, tech, health, education, finance", coeff: 0.78 },
    { id: "altre", it: "Altre attività economiche (es. servizi, artigianato, informatica non professionale)", nome: "Other business activities (e.g. services, crafts, non-professional IT)", coeff: 0.67 },
    { id: "intermediari", it: "Intermediari del commercio (agenti, procacciatori)", nome: "Trade intermediaries (agents, brokers)", coeff: 0.62 },
    { id: "ambulante_altro", it: "Commercio ambulante di altri prodotti", nome: "Street trading, other products", coeff: 0.54 },
    { id: "commercio", it: "Commercio all'ingrosso e al dettaglio", nome: "Wholesale and retail trade", coeff: 0.40 },
    { id: "ambulante_alimentari", it: "Commercio ambulante di alimenti e bevande", nome: "Street trading, food and drinks", coeff: 0.40 },
    { id: "alimentari", it: "Industrie alimentari e delle bevande", nome: "Food and beverage industry", coeff: 0.40 },
    { id: "costruzioni", it: "Costruzioni e attività immobiliari", nome: "Construction and real estate", coeff: 0.86 }
  ];

  function arrotonda(x) {
    return Math.round(x * 100) / 100;
  }

  function coefficiente(idAttivita) {
    for (var i = 0; i < ATTIVITA.length; i++) if (ATTIVITA[i].id === idAttivita) return ATTIVITA[i].coeff;
    throw new Error("Unknown activity: " + idAttivita);
  }

  /*
   * Estimated INPS contributions on gross income (before deduction), split into
   * the fixed part on the minimum income (paid in 4 instalments) and the variable
   * part (paid with the tax balance and advances).
   * cassa: "separata" | "artigiani" | "commercianti" | "nessuna"
   */
  function dettaglioContributi(redditoLordo, cassa, riduzione35, p) {
    p = p || PARAMETRI;
    if (cassa === "nessuna") return { fissi: 0, variabili: 0, totale: 0 };
    if (cassa === "separata") {
      var gs = redditoLordo * p.gestioneSeparata;
      return { fissi: 0, variabili: gs, totale: gs };
    }
    var aliquota = cassa === "artigiani" ? p.aliquotaArtigiani : p.aliquotaCommercianti;
    var fattore = riduzione35 ? 1 - p.riduzioneForfettari : 1;
    var fissi = p.minimaleArtCom * aliquota * fattore + p.maternita;
    var variabili = 0;
    if (redditoLordo > p.minimaleArtCom) {
      var fino = Math.min(redditoLordo, p.sogliaAliquotaMaggiorata) - p.minimaleArtCom;
      var oltre = Math.max(0, redditoLordo - p.sogliaAliquotaMaggiorata);
      variabili = (fino * aliquota + oltre * (aliquota + 0.01)) * fattore;
    }
    return { fissi: fissi, variabili: variabili, totale: fissi + variabili };
  }

  function contributi(redditoLordo, cassa, riduzione35, p) {
    return dettaglioContributi(redditoLordo, cassa, riduzione35, p).totale;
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

    var personalizzati = typeof opzioni.contributiPersonalizzati === "number";
    var det = personalizzati
      ? { fissi: 0, variabili: 0, totale: opzioni.contributiPersonalizzati }
      : dettaglioContributi(redditoLordo, opzioni.cassa, opzioni.riduzione35, p);
    var inps = det.totale;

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
      contributiFissi: arrotonda(det.fissi),
      contributiVariabili: arrotonda(det.variabili),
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

  // Moves a deadline falling on Saturday or Sunday to the next Monday.
  function scadenza(anno, mese, giorno) {
    var d = new Date(Date.UTC(anno, mese - 1, giorno));
    var dow = d.getUTCDay();
    if (dow === 6) d.setUTCDate(d.getUTCDate() + 2);
    if (dow === 0) d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  }

  // Splits the yearly advance of the substitute tax into June and November.
  function accontiImposta(impostaAnnoPrima, p) {
    if (impostaAnnoPrima < p.accontoMinimo) return { giugno: 0, novembre: 0 };
    if (impostaAnnoPrima < p.accontoUnicaSoglia) return { giugno: 0, novembre: impostaAnnoPrima };
    var primo = impostaAnnoPrima * p.accontoQuotaPrima;
    return { giugno: primo, novembre: impostaAnnoPrima - primo };
  }

  // Advances on the variable INPS part (Gestione Separata or above-minimum).
  function accontiInps(variabiliAnnoPrima, cassa, p) {
    var quota = cassa === "separata" ? p.accontoGestioneSeparata
      : (cassa === "artigiani" || cassa === "commercianti") ? p.accontoEccedenza : 0;
    var tot = variabiliAnnoPrima * quota;
    return { giugno: tot / 2, novembre: tot / 2 };
  }

  /*
   * Two-year payment schedule.
   * opzioni: {
   *   anno,                         // first year (year 1), e.g. 2025
   *   ricavi1, ricavi2,             // revenue of year 1 (known) and year 2 (estimate)
   *   attivita, cassa, startup, riduzione35,
   *   accontiImpostaPagati1,        // substitute-tax advances already paid for year 1
   *   accontiInpsPagati1            // INPS advances already paid for year 1 (variable part)
   * }
   * Returns the payments of calendar years anno+1 and anno+2: in each June you pay
   * the balance of the previous year plus the first advance of the current one.
   */
  function pianoPagamenti(opzioni, p) {
    p = p || PARAMETRI;
    var anno = Number(opzioni.anno);
    var base = { attivita: opzioni.attivita, cassa: opzioni.cassa, startup: opzioni.startup, riduzione35: opzioni.riduzione35 };
    // Use the INPS minimum of each year when known, otherwise the current one.
    function parametriAnno(y) {
      var m = p.minimaliPrecedenti && p.minimaliPrecedenti[y];
      return m ? Object.assign({}, p, { minimaleArtCom: m }) : p;
    }
    var r1 = calcola(Object.assign({}, base, { ricavi: opzioni.ricavi1 }), parametriAnno(anno));
    var r2 = calcola(Object.assign({}, base, { ricavi: opzioni.ricavi2 }), parametriAnno(anno + 1));
    var artCom = opzioni.cassa === "artigiani" || opzioni.cassa === "commercianti";

    var pagatiImposta1 = Number(opzioni.accontiImpostaPagati1) || 0;
    var pagatiInps1 = Number(opzioni.accontiInpsPagati1) || 0;

    function annoSolare(y, rPrima, rCorr, pagatiImpostaPrima, pagatiInpsPrima) {
      var rate = [];
      var aI = accontiImposta(rPrima.imposta, p);
      var aC = accontiInps(rPrima.contributiVariabili, opzioni.cassa, p);
      var saldoImposta = rPrima.imposta - pagatiImpostaPrima;
      var saldoInps = rPrima.contributiVariabili - pagatiInpsPrima;
      var trimestre = rCorr.contributiFissi / 4;
      var trimestrePrima = rPrima.contributiFissi / 4;

      if (artCom) rate.push({ data: scadenza(y, 2, 16), voce: "INPS fixed contributions, 4th instalment " + (y - 1), codice: "fisso", n: 4, rif: y - 1, importo: trimestrePrima, tipo: "inps" });
      if (artCom) rate.push({ data: scadenza(y, 5, 16), voce: "INPS fixed contributions, 1st instalment " + y, codice: "fisso", n: 1, rif: y, importo: trimestre, tipo: "inps" });
      rate.push({ data: scadenza(y, 6, 30), voce: "Substitute tax balance " + (y - 1), codice: "saldoImposta", rif: y - 1, importo: saldoImposta, tipo: "saldo" });
      rate.push({ data: scadenza(y, 6, 30), voce: "Substitute tax 1st advance " + y, codice: "accontoImposta", n: 1, rif: y, importo: aI.giugno, tipo: "acconto" });
      if (opzioni.cassa !== "nessuna" && (rPrima.contributiVariabili > 0 || pagatiInpsPrima > 0)) {
        rate.push({ data: scadenza(y, 6, 30), voce: "INPS variable contributions balance " + (y - 1), codice: "saldoInps", rif: y - 1, importo: saldoInps, tipo: "saldo" });
      }
      if (aC.giugno > 0) rate.push({ data: scadenza(y, 6, 30), voce: "INPS variable contributions 1st advance " + y, codice: "accontoInps", n: 1, rif: y, importo: aC.giugno, tipo: "acconto" });
      if (artCom) rate.push({ data: scadenza(y, 8, 20), voce: "INPS fixed contributions, 2nd instalment " + y, codice: "fisso", n: 2, rif: y, importo: trimestre, tipo: "inps" });
      if (artCom) rate.push({ data: scadenza(y, 11, 16), voce: "INPS fixed contributions, 3rd instalment " + y, codice: "fisso", n: 3, rif: y, importo: trimestre, tipo: "inps" });
      if (aI.novembre > 0) rate.push({ data: scadenza(y, 11, 30), voce: "Substitute tax 2nd advance " + y, codice: "accontoImposta", n: 2, rif: y, importo: aI.novembre, tipo: "acconto" });
      if (aC.novembre > 0) rate.push({ data: scadenza(y, 11, 30), voce: "INPS variable contributions 2nd advance " + y, codice: "accontoInps", n: 2, rif: y, importo: aC.novembre, tipo: "acconto" });

      rate.forEach(function (r) { r.importo = arrotonda(r.importo); });
      rate.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
      var totale = rate.reduce(function (s, r) { return s + r.importo; }, 0);
      return {
        anno: y,
        rate: rate,
        totale: arrotonda(totale),
        saldoImposta: arrotonda(saldoImposta),
        saldoInps: arrotonda(saldoInps),
        accontiImposta: arrotonda(aI.giugno + aI.novembre),
        accontiInps: arrotonda(aC.giugno + aC.novembre)
      };
    }

    var y2 = annoSolare(anno + 1, r1, r2, pagatiImposta1, pagatiInps1);
    // Year 3 uses year 2 as "previous year". Its fixed INPS uses the same parameters.
    var y3 = annoSolare(anno + 2, r2, r2, y2.accontiImposta, y2.accontiInps);
    return { anno1: r1, anno2: r2, pagamenti: [y2, y3] };
  }

  return { PARAMETRI: PARAMETRI, ATTIVITA: ATTIVITA, calcola: calcola, contributi: contributi, dettaglioContributi: dettaglioContributi, pianoPagamenti: pianoPagamenti, scadenza: scadenza };
});
