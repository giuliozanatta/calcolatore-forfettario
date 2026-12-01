(function () {
  "use strict";
  var F = window.Forfettario;
  var $ = function (id) { return document.getElementById(id); };
  var euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
  var perc = function (x) { return (x * 100).toLocaleString("en-IE", { maximumFractionDigits: 1 }) + "%"; };
  var dataLunga = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

  $("anno").textContent = F.PARAMETRI.anno;
  $("anno1").value = F.PARAMETRI.anno - 1;
  F.ATTIVITA.forEach(function (a) {
    var o = document.createElement("option");
    o.value = a.id;
    o.textContent = a.nome + " — " + Math.round(a.coeff * 100) + "%";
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
    $("r-mese").textContent = euro.format(r.nettoMensile) + " per month (over 12 months)";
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
    if (r.superaLimite) avviso.textContent = "Warning: above " + euro.format(F.PARAMETRI.limiteRicavi) + " in revenue you leave the flat-rate regime (above €100,000 you leave immediately).";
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
      ? "Gestione Separata advances paid in June and November of that year."
      : "Advances on the part of income above the INPS minimum (0 if you stayed under it).";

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
      box.appendChild(el("h3", "Payments in " + y.anno + ": " + euro.format(y.totale)));
      var saldoTxt = y.saldoImposta < 0
        ? "credit of " + euro.format(-y.saldoImposta)
        : euro.format(y.saldoImposta);
      box.appendChild(el("p",
        (y.anno - 1) + " tax " + euro.format(rPrima.imposta) + " − advances paid → balance " + saldoTxt +
        ". Advances for " + y.anno + ": " + euro.format(y.accontiImposta) + ".", "riepilogo"));

      var t = el("table");
      y.rate.forEach(function (r) {
        if (r.importo === 0 && r.tipo === "acconto") return;
        var tr = el("tr", undefined, r.importo < 0 ? "credito" : "");
        tr.appendChild(el("td", dataLunga.format(new Date(r.data + "T00:00:00Z"))));
        tr.appendChild(el("td", r.voce));
        tr.appendChild(el("td", r.importo < 0 ? "credit " + euro.format(-r.importo) : euro.format(r.importo)));
        t.appendChild(tr);
      });
      box.appendChild(t);
    });

    if (cassa === "nessuna") box.appendChild(el("p", "Contributions of other pension funds are not included in the schedule.", "nota"));
    if (s.anno2.imposta < s.pagamenti[0].accontiImposta) {
      box.appendChild(el("p", "Your " + (o.anno + 1) + " advances (" + euro.format(s.pagamenti[0].accontiImposta) +
        ") are higher than the expected " + (o.anno + 1) + " tax (" + euro.format(s.anno2.imposta) +
        "). You could pay less with the forecast method (metodo previsionale), but if you underestimate you pay penalties: ask your accountant.", "avviso"));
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
  }

  $("tab-stima").addEventListener("click", function () { impostaModo("stima"); });
  $("tab-piano").addEventListener("click", function () { impostaModo("piano"); });
  $("form").addEventListener("input", aggiorna);
  $("form").addEventListener("change", aggiorna);
  impostaModo(modo);
})();
