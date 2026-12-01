(function () {
  "use strict";
  var F = window.Forfettario;
  var $ = function (id) { return document.getElementById(id); };
  var euro = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
  var perc = function (x) { return (x * 100).toLocaleString("en-IE", { maximumFractionDigits: 1 }) + "%"; };

  $("anno").textContent = F.PARAMETRI.anno;
  F.ATTIVITA.forEach(function (a) {
    var o = document.createElement("option");
    o.value = a.id;
    o.textContent = a.nome + " — " + Math.round(a.coeff * 100) + "%";
    $("attivita").appendChild(o);
  });

  // Restore values from the URL (shareable links)
  var q = new URLSearchParams(location.search);
  ["ricavi", "attivita", "cassa"].forEach(function (k) { if (q.has(k)) $(k).value = q.get(k); });
  if (q.get("startup") === "1") $("startup").checked = true;
  if (q.get("rid") === "1") $("riduzione35").checked = true;

  function aggiorna() {
    var cassa = $("cassa").value;
    $("riga-riduzione").hidden = !(cassa === "artigiani" || cassa === "commercianti");
    $("riga-personalizzati").hidden = cassa !== "nessuna";

    var r = F.calcola({
      ricavi: $("ricavi").value,
      attivita: $("attivita").value,
      cassa: cassa,
      startup: $("startup").checked,
      riduzione35: $("riduzione35").checked,
      contributiPersonalizzati: cassa === "nessuna" ? Number($("personalizzati").value) || 0 : undefined
    });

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

    var p = new URLSearchParams({
      ricavi: $("ricavi").value, attivita: $("attivita").value, cassa: cassa,
      startup: $("startup").checked ? "1" : "0", rid: $("riduzione35").checked ? "1" : "0"
    });
    history.replaceState(null, "", "?" + p.toString());
  }

  $("form").addEventListener("input", aggiorna);
  $("form").addEventListener("change", aggiorna);
  aggiorna();
})();
