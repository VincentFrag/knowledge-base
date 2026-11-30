(function () {
  function init() {
    var root = document.getElementById("kb-pra-calc");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    var tbody = root.querySelector("#kbc-services tbody");
    var defaults = [["srv-dc01 (AD/DNS)", 40, 24, 2], ["srv-files01 (fichiers)", 500, 4, 8],
                    ["srv-lb01 (répartiteur)", 10, 24, 24], ["srv-web01/02 (web)", 40, 24, 24]];
    function addRow(v) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td><input type="text"></td><td><input type="number" min="0"></td>' +
        '<td><input type="number" min="0" step="0.5"></td><td><input type="number" min="0" step="0.5"></td>' +
        '<td><button type="button" title="Supprimer">✕</button></td>';
      var ins = tr.querySelectorAll("input");
      for (var i = 0; i < 4; i++) ins[i].value = v[i];
      tr.querySelector("button").onclick = function () { tr.remove(); calc(); };
      tbody.appendChild(tr);
    }
    defaults.forEach(addRow);
    root.querySelector("#kbc-add").onclick = function () { addRow(["Nouveau service", 50, 24, 24]); calc(); };
    root.addEventListener("input", calc);
    root.addEventListener("change", calc);

    function n(id) { return parseFloat(root.querySelector("#" + id).value) || 0; }
    function h(x) { if (x < 1) return Math.round(x * 60) + " min"; var hh = Math.floor(x), m = Math.round((x - hh) * 60); return hh + " h" + (m ? " " + String(m).padStart(2, "0") : ""); }
    function fmt(x, d) { return x.toLocaleString("fr-FR", { maximumFractionDigits: d === undefined ? 0 : d }); }
    function ok(b) { return b ? "✅" : "❌"; }
    function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

    function calc() {
      var change = n("kbc-change") / 100, points = n("kbc-kd") + n("kbc-kw") + n("kbc-km");
      var margin = 1 + n("kbc-margin") / 100, human = n("kbc-human");
      var up = n("kbc-up"), down = n("kbc-down"), local = n("kbc-local");
      var rows = "", total = 0;
      tbody.querySelectorAll("tr").forEach(function (tr) {
        var i = tr.querySelectorAll("input");
        var name = i[0].value, gb = parseFloat(i[1].value) || 0, rpo = parseFloat(i[2].value) || 0, rto = parseFloat(i[3].value) || 0;
        total += gb;
        var perDay = rpo > 0 ? Math.ceil(24 / rpo) : Infinity;
        var tLocal = human + gb * 1000 / local / 3600;
        var tRemote = human + gb * 8000 / down / 3600;
        rows += "<tr><td>" + esc(name) + "</td><td>" + (perDay === Infinity ? "réplication continue" : perDay + " / jour") + " " + ok(perDay <= 1) +
          "</td><td>" + h(tLocal) + " " + ok(tLocal <= rto) + "</td><td>" + h(tRemote) + " " + ok(tRemote <= rto) + "</td></tr>";
      });
      var storage = root.querySelector("#kbc-mode").value === "pbs"
        ? (total + total * change * points) * margin
        : total * points * n("kbc-compr") * margin;
      var tb = storage / 1000;
      var initial = total * 8000 / up / 3600, daily = total * change * 8000 / up / 3600;
      var cost = tb * n("kbc-price") * 12 + n("kbc-fixed") * 12 + n("kbc-tests") * (total / 1000) * n("kbc-egress");
      root.querySelector("#kbc-out").innerHTML =
        '<table class="kbc-table"><thead><tr><th>Service</th><th>Fréquence nécessaire</th><th>RTO réel (PBS local)</th><th>RTO réel (hors site)</th></tr></thead><tbody>' + rows + "</tbody></table>" +
        '<table class="kbc-table"><tbody>' +
        "<tr><th>Volume total à protéger</th><td>" + fmt(total) + " Go</td></tr>" +
        "<tr><th>Points de restauration conservés</th><td>" + points + "</td></tr>" +
        "<tr><th>Stockage par copie (local et hors site), marge incluse</th><td><strong>" + fmt(tb, 2) + " To</strong></td></tr>" +
        "<tr><th>Copie initiale vers le hors site</th><td>" + h(initial) + (initial > n("kbc-window") ? " ⚠️ à faire sur un week-end ou par disque physique" : " ✅") + "</td></tr>" +
        "<tr><th>Incrément quotidien vers le hors site</th><td>" + fmt(total * change, 1) + " Go, " + h(daily) + " " + ok(daily <= n("kbc-window")) + "</td></tr>" +
        "<tr><th>Coût annuel estimé de la copie hors site</th><td><strong>" + fmt(cost) + " € HT</strong> (" + fmt(cost / 12) + " €/mois)</td></tr>" +
        "</tbody></table>";
    }
    calc();
  }
  if (typeof document$ !== "undefined") document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
