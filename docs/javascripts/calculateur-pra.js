(function () {
  var DEFAULTS = [["srv-dc01 (AD/DNS)", 40, 24, 2], ["srv-files01 (fichiers)", 500, 4, 8],
                  ["srv-lb01 (répartiteur)", 10, 24, 24], ["srv-web01/02 (web)", 40, 24, 24]];
  function init() {
    var root = document.getElementById("kb-pra-calc");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    var tbody = root.querySelector("#kbc-services tbody");
    function cell(type, val, unit, step) {
      return '<td><span class="kbc-input"><input type="' + type + '"' + (type === "number" ? ' min="0" step="' + (step || 1) + '"' : "") + '>' + (unit ? "<em>" + unit + "</em>" : "") + "</span></td>";
    }
    function addRow(v) {
      var tr = document.createElement("tr");
      tr.innerHTML = cell("text") + cell("number", 0, "Go") + cell("number", 0, "h", 0.5) + cell("number", 0, "h", 0.5) +
        '<td><button type="button" class="kbc-del" title="Supprimer ce service" aria-label="Supprimer ce service">✕</button></td>';
      var ins = tr.querySelectorAll("input");
      for (var i = 0; i < 4; i++) ins[i].value = v[i];
      tr.querySelector("button").onclick = function () { tr.remove(); calc(); };
      tbody.appendChild(tr);
      return tr;
    }
    DEFAULTS.forEach(addRow);
    root.querySelector("#kbc-add").onclick = function () { addRow(["Nouveau service", 50, 24, 24]).querySelector("input").select(); calc(); };
    root.querySelector("#kbc-reset").onclick = function () { tbody.innerHTML = ""; DEFAULTS.forEach(addRow); calc(); };
    root.addEventListener("input", calc);
    root.addEventListener("change", calc);

    function n(id) { return parseFloat(root.querySelector("#" + id).value) || 0; }
    function h(x) { if (!isFinite(x)) return "–"; if (x < 1) return Math.round(x * 60) + " min"; var hh = Math.floor(x), m = Math.round((x - hh) * 60); if (m === 60) { hh++; m = 0; } return hh + " h" + (m ? " " + String(m).padStart(2, "0") : ""); }
    function fmt(x, d) { return x.toLocaleString("fr-FR", { maximumFractionDigits: d === undefined ? 0 : d }); }
    function pill(ok, txt, warn) { return '<span class="kbc-pill ' + (ok ? "ok" : warn ? "warn" : "ko") + '">' + txt + "</span>"; }
    function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
    function tile(label, value, sub, state) { return '<div class="kbc-tile ' + (state || "") + '"><span>' + label + "</span><strong>" + value + "</strong><small>" + sub + "</small></div>"; }

    function calc() {
      var change = n("kbc-change") / 100, points = n("kbc-kd") + n("kbc-kw") + n("kbc-km");
      var margin = 1 + n("kbc-margin") / 100, human = n("kbc-human");
      var up = n("kbc-up"), down = n("kbc-down"), local = n("kbc-local"), win = n("kbc-window");
      var rows = "", total = 0, alerts = 0;
      tbody.querySelectorAll("tr").forEach(function (tr) {
        var i = tr.querySelectorAll("input");
        var name = i[0].value, gb = parseFloat(i[1].value) || 0, rpo = parseFloat(i[2].value) || 0, rto = parseFloat(i[3].value) || 0;
        total += gb;
        var perDay = rpo > 0 ? Math.ceil(24 / rpo) : Infinity;
        var tLocal = human + gb * 1000 / local / 3600, tRemote = human + gb * 8000 / down / 3600;
        if (perDay > 1 || tLocal > rto) alerts++;
        rows += "<tr><td>" + esc(name) + "</td><td>" +
          (perDay <= 1 ? pill(true, "1 / nuit suffit") : pill(false, perDay === Infinity ? "Réplication continue" : perDay + " / jour", true)) + "</td><td>" +
          pill(tLocal <= rto, h(tLocal)) + "</td><td>" + pill(tRemote <= rto, h(tRemote), true) + "</td></tr>";
      });
      var pbs = root.querySelector("#kbc-mode").value === "pbs";
      root.querySelector("#kbc-compr").closest("label").classList.toggle("kbc-off", pbs);
      var storage = pbs ? (total + total * change * points) * margin : total * points * n("kbc-compr") * margin;
      var tb = storage / 1000;
      var initial = total * 8000 / up / 3600, daily = total * change * 8000 / up / 3600;
      var cost = tb * n("kbc-price") * 12 + n("kbc-fixed") * 12 + n("kbc-tests") * (total / 1000) * n("kbc-egress");
      root.querySelector("#kbc-out").innerHTML =
        '<div class="kbc-tiles">' +
        tile("Stockage par copie", fmt(tb, 2) + " To", fmt(total) + " Go protégés · " + points + " points", "") +
        tile("Coût annuel hors site", fmt(cost) + " €", "HT · " + fmt(cost / 12) + " €/mois", "") +
        tile("Incrément quotidien", h(daily), fmt(total * change, 1) + " Go · fenêtre " + h(win), daily <= win ? "ok" : "ko") +
        tile("Copie initiale", h(initial), initial > win ? "à étaler (week-end, disque)" : "tient dans la fenêtre", initial > win ? "warn" : "ok") +
        "</div>" +
        '<p class="kbc-summary">' + (alerts ? pill(false, alerts + " service(s) à revoir", true) + " Fréquence ou RTO local non tenu." : pill(true, "Tous les services tiennent leurs objectifs en local")) + "</p>" +
        '<div class="kbc-scroll"><table class="kbc-table"><thead><tr><th>Service</th><th>Fréquence nécessaire</th><th>RTO réel · PBS local</th><th>RTO réel · hors site</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
    }
    calc();
  }
  if (typeof document$ !== "undefined") document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
