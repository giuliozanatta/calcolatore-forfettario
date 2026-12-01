(function () {
  "use strict";
  var F = window.Forfettario;
  var $ = function (id) { return document.getElementById(id); };
  var IT = document.documentElement.lang === "it";
  var loc = IT ? "it-IT" : "en-IE";
  var euro = new Intl.NumberFormat(loc, { style: "currency", currency: "EUR" });
  var perc = function (x) { return (x * 100).toLocaleString(loc, { maximumFractionDigits: 1 }) + "%"; };
  var dataLunga = new Intl.DateTimeFormat(IT ? "it-IT" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  var T = IT ? {
    perMese: " al mese (su 12 mesi)",
    limite: function (x) { return "Attenzione: oltre " + x + " di ricavi si esce dal regime forfettario (oltre 100.000 € l'uscita è immediata)."; },
    notaGS: "Acconti della Gestione Separata versati a giugno e novembre di quell'anno.",
    notaArtCom: "Acconti sulla parte di reddito oltre il minimale INPS (0 se sei rimasto sotto).",
    pagamentiIn: "Pagamenti nel ",
    credito: "credito di ",
    creditoBreve: "credito ",
    riepilogo: function (a, imp, saldo, y, acc) { return "Imposta " + a + " " + imp + " − acconti versati → saldo " + saldo + ". Acconti per il " + y + ": " + acc + "."; },
    altraCassa: "I contributi di altre casse previdenziali non sono inclusi nel piano.",
    previsionale: function (y, acc, imp) { return "I tuoi acconti " + y + " (" + acc + ") sono più alti dell'imposta " + y + " prevista (" + imp + "). Potresti pagare meno con il metodo previsionale, ma se sottostimi paghi sanzioni: chiedi al commercialista."; },
    voce: function (r) {
      return {
        fisso: "Contributi INPS fissi, " + r.n + "ª rata " + r.rif,
        saldoImposta: "Saldo imposta sostitutiva " + r.rif,
        accontoImposta: r.n + "° acconto imposta sostitutiva " + r.rif,
        saldoInps: "Saldo contributi INPS variabili " + r.rif,
        accontoInps: r.n + "° acconto contributi INPS variabili " + r.rif
      }[r.codice];
    }
  } : {
    perMese: " per month (over 12 months)",
    limite: function (x) { return "Warning: above " + x + " in revenue you leave the flat-rate regime (above €100,000 you leave immediately)."; },
    notaGS: "Gestione Separata advances paid in June and November of that year.",
    notaArtCom: "Advances on the part of income above the INPS minimum (0 if you stayed under it).",
    pagamentiIn: "Payments in ",
    credito: "credit of ",
    creditoBreve: "credit ",
    riepilogo: function (a, imp, saldo, y, acc) { return a + " tax " + imp + " − advances paid → balance " + saldo + ". Advances for " + y + ": " + acc + "."; },
    altraCassa: "Contributions of other pension funds are not included in the schedule.",
    previsionale: function (y, acc, imp) { return "Your " + y + " advances (" + acc + ") are higher than the expected " + y + " tax (" + imp + "). You could pay less with the forecast method (metodo previsionale), but if you underestimate you pay penalties: ask your accountant."; },
    voce: function (r) { return r.voce; }
  };

  $("anno").textContent = F.PARAMETRI.anno;
  $("anno1").value = F.PARAMETRI.anno - 1;
  F.ATTIVITA.forEach(function (a) {
    var o = document.createElement("option");
    o.value = a.id;
    o.textContent = (IT ? a.it : a.nome) + " — " + Math.round(a.coeff * 100) + "%";
    $("attivita").appendChild(o);
  });

  // Restore values from the URL (shareable links)
  var q = new URLSearchParams(location.search);
  ["ricavi", "attivita", "cassa", "anno1", "ricavi1", "ricavi2", "pagImposta1", "pagInps1"].forEach(function (k) {
    if (q.has(k)) $(k).value = q.get(k);
  });
  if (q.get("startup") === "1") $("startup").checked = true;
  if (q.get("rid") === "1") $("riduzione35").checked = true;
  var modo = q.get("mode") === "schedule" ? "piano" : "stima";

  function impostaModo(m) {
    modo = m;
    $("tab-stima").setAttribute("aria-selected", String(m === "stima"));
    $("tab-piano").setAttribute("aria-selected", String(m === "piano"));
    document.querySelectorAll(".solo-stima").forEach(function (el) { el.hidden = m !== "stima"; });
    document.querySelectorAll(".solo-piano").forEach(function (el) { el.hidden = m !== "piano"; });
    aggiorna();
  }

  function opzioniComuni() {
    return {
      attivita: $("attivita").value,
      cassa: $("cassa").value,
      startup: $("startup").checked,
      riduzione35: $("riduzione35").checked
    };
  }

  function aggiornaStima() {
    var o = opzioniComuni();
    o.ricavi = $("ricavi").value;
    if (o.cassa === "nessuna") o.contributiPersonalizzati = Number($("personalizzati").value) || 0;
    var r = F.calcola(o);

    $("r-netto").textContent = euro.format(r.netto);
    $("r-mese").textContent = euro.format(r.nettoMensile) + T.perMese;
    $("r-ricavi").textContent = euro.format(r.ricavi);
    $("r-coeff").textContent = perc(r.coefficiente);
    $("r-lordo").textContent = euro.format(r.redditoLordo);
    $("r-inps").textContent = euro.format(r.contributi);
    $("r-aliq").textContent = perc(r.aliquota);
    $("r-imposta").textContent = euro.format(r.imposta);
    $("r-tot").textContent = euro.format(r.totaleDaPagare);
    $("r-press").textContent = perc(r.pressione);

    var avviso = $("avviso");
    avviso.hidden = !r.superaLimite;
    if (r.superaLimite) avviso.textContent = T.limite(euro.format(F.PARAMETRI.limiteRicavi));
  }

  function el(tag, testo, classe) {
    var e = document.createElement(tag);
    if (testo !== undefined) e.textContent = testo;
    if (classe) e.className = classe;
    return e;
  }

  function aggiornaPiano() {
    var cassa = $("cassa").value;
    $("riga-pagInps1").hidden = cassa === "nessuna";
    $("nota-pagInps1").textContent = cassa === "separata"
      ? T.notaGS
      : T.notaArtCom;

    var o = opzioniComuni();
    o.anno = Number($("anno1").value) || F.PARAMETRI.anno - 1;
    o.ricavi1 = $("ricavi1").value;
    o.ricavi2 = $("ricavi2").value;
    o.accontiImpostaPagati1 = $("pagImposta1").value;
    o.accontiInpsPagati1 = cassa === "nessuna" ? 0 : $("pagInps1").value;
    var s = F.pianoPagamenti(o);

    var box = $("piano");
    box.textContent = "";
    var annoPrima = [s.anno1, s.anno2];
    s.pagamenti.forEach(function (y, i) {
      var rPrima = annoPrima[i];
      box.appendChild(el("h3", T.pagamentiIn + y.anno + ": " + euro.format(y.totale)));
      var saldoTxt = y.saldoImposta < 0
        ? T.credito + euro.format(-y.saldoImposta)
        : euro.format(y.saldoImposta);
      box.appendChild(el("p", T.riepilogo(y.anno - 1, euro.format(rPrima.imposta), saldoTxt, y.anno, euro.format(y.accontiImposta)), "riepilogo"));

      var t = el("table");
      y.rate.forEach(function (r) {
        if (r.importo === 0 && r.tipo === "acconto") return;
        var tr = el("tr", undefined, r.importo < 0 ? "credito" : "");
        tr.appendChild(el("td", dataLunga.format(new Date(r.data + "T00:00:00Z"))));
        tr.appendChild(el("td", T.voce(r)));
        tr.appendChild(el("td", r.importo < 0 ? T.creditoBreve + euro.format(-r.importo) : euro.format(r.importo)));
        t.appendChild(tr);
      });
      box.appendChild(t);
    });

    if (cassa === "nessuna") box.appendChild(el("p", T.altraCassa, "nota"));
    if (s.anno2.imposta < s.pagamenti[0].accontiImposta) {
      box.appendChild(el("p", T.previsionale(o.anno + 1, euro.format(s.pagamenti[0].accontiImposta), euro.format(s.anno2.imposta)), "avviso"));
    }
  }

  function aggiorna() {
    var cassa = $("cassa").value;
    $("riga-riduzione").hidden = !(cassa === "artigiani" || cassa === "commercianti");
    $("riga-personalizzati").hidden = cassa !== "nessuna" || modo === "piano";

    if (modo === "stima") aggiornaStima(); else aggiornaPiano();

    var p = new URLSearchParams({
      attivita: $("attivita").value, cassa: cassa,
      startup: $("startup").checked ? "1" : "0", rid: $("riduzione35").checked ? "1" : "0"
    });
    if (modo === "stima") p.set("ricavi", $("ricavi").value);
    else {
      p.set("mode", "schedule");
      ["anno1", "ricavi1", "ricavi2", "pagImposta1", "pagInps1"].forEach(function (k) { p.set(k, $(k).value); });
    }
    history.replaceState(null, "", "?" + p.toString());
    var sw = $("lingua");
    if (sw) sw.href = sw.getAttribute("href").split("?")[0] + "?" + p.toString();
  }

  $("tab-stima").addEventListener("click", function () { impostaModo("stima"); });
  $("tab-piano").addEventListener("click", function () { impostaModo("piano"); });
  $("form").addEventListener("input", aggiorna);
  $("form").addEventListener("change", aggiorna);
  impostaModo(modo);
})();
