(function () {
  var DEFAULTS = [["srv-dc01 (AD/DNS)", 800, 2, 2.25, 0, 900], ["srv-files01 (fichiers)", 400, 2, 2.25, 15, 2500],
                  ["Site web (srv-web01/02)", 100, 3, 1.5, 0, 600], ["Lien Internet", 600, 2, 8, 2, 720]];
  function init() {
    var root = document.getElementById("kb-pca-calc");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    var tbody = root.querySelector("#kbc-pca-services");
    var FIELDS = [["Coût d'1 h d'arrêt", "€/h", 50], ["Pannes par an", "/an", 1], ["Arrêt sans PCA", "h", 0.25], ["Bascule avec PCA", "min", 1], ["Coût de la redondance", "€/an", 100]];
    function addRow(v) {
      var tr = document.createElement("div");
      tr.className = "kbc-svc";
      var html = '<div class="kbc-svc-head"><span class="kbc-input kbc-name"><input type="text" aria-label="Nom du service"></span>' +
        '<button type="button" class="kbc-del" title="Supprimer ce service" aria-label="Supprimer ce service">✕</button></div><div class="kbc-svc-fields">';
      FIELDS.forEach(function (f) {
        html += '<label class="kbc-field"><span>' + f[0] + '</span><span class="kbc-input"><input type="number" min="0" step="' + f[2] + '"><em>' + f[1] + "</em></span></label>";
      });
      tr.innerHTML = html + "</div>";
      var ins = tr.querySelectorAll("input");
      for (var i = 0; i < 6; i++) ins[i].value = v[i];
      tr.querySelector("button").onclick = function () { tr.remove(); calc(); };
      tbody.appendChild(tr);
      return tr;
    }
    DEFAULTS.forEach(addRow);
    root.querySelector("#kbc-pca-add").onclick = function () { addRow(["Nouveau service", 200, 1, 4, 5, 500]).querySelector("input").select(); calc(); };
    root.querySelector("#kbc-pca-reset").onclick = function () { tbody.innerHTML = ""; DEFAULTS.forEach(addRow); calc(); };
    root.addEventListener("input", calc);
    root.addEventListener("change", calc);

    function h(x) { if (x < 1) return Math.round(x * 60) + " min"; var hh = Math.floor(x), m = Math.round((x - hh) * 60); if (m === 60) { hh++; m = 0; } return hh + " h" + (m ? " " + String(m).padStart(2, "0") : ""); }
    function fmt(x, d) { return x.toLocaleString("fr-FR", { maximumFractionDigits: d === undefined ? 0 : d }); }
    function pct(x) { return fmt(x * 100, 3) + " %"; }
    function pill(state, txt) { return '<span class="kbc-pill ' + state + '">' + txt + "</span>"; }
    function esc(s) { var d = document.createElement("div"); d.textContent = s; return d.innerHTML; }
    function tile(label, value, sub, state) { return '<div class="kbc-tile ' + (state || "") + '"><span>' + label + "</span><strong>" + value + "</strong><small>" + sub + "</small></div>"; }

    function calc() {
      var sla = parseFloat(root.querySelector("#kbc-pca-sla").value) / 100;
      var hours = parseFloat(root.querySelector("#kbc-pca-hours").value) || 8760;
      var maxDown = (1 - sla) * hours;
      var rows = "", bars = [], lossBefore = 0, lossAfter = 0, redund = 0, okCount = 0, count = 0;
      tbody.querySelectorAll(".kbc-svc").forEach(function (tr) {
        var v = Array.prototype.map.call(tr.querySelectorAll("input"), function (x, i) { return i ? parseFloat(x.value) || 0 : x.value; });
        var downBefore = v[2] * v[3], downAfter = v[2] * v[4] / 60;
        var lb = downBefore * v[1], la = downAfter * v[1], net = lb - la - v[5];
        var availB = 1 - downBefore / hours, availA = 1 - downAfter / hours;
        bars.push([v[0], lb, v[5] + la]);
        lossBefore += lb; lossAfter += la; redund += v[5]; count++;
        if (availA >= sla) okCount++;
        rows += "<tr><td>" + esc(v[0]) + "</td><td>" + pill(availB >= sla ? "ok" : "ko", pct(availB)) + "<br><small>" + h(downBefore) + " / an</small></td><td>" +
          pill(availA >= sla ? "ok" : "ko", pct(availA)) + "<br><small>" + h(downAfter) + " / an</small></td><td>" +
          fmt(lb) + " €</td><td>" + pill(net >= 0 ? "ok" : "warn", (net >= 0 ? "+" : "") + fmt(net) + " €") + "</td></tr>";
      });
      var net = lossBefore - lossAfter - redund;
      var mx = Math.max.apply(null, bars.map(function (b) { return Math.max(b[1], b[2]); }).concat([1]));
      function barsHtml() {
        return bars.map(function (b) {
          return '<div class="kbc-bar"><span class="kbc-bar-name">' + esc(b[0]) + '</span><div class="kbc-bar-track">' +
            '<div class="b" style="width:' + (b[1] / mx * 100) + '%"><em>' + fmt(b[1]) + ' €</em></div>' +
            '<div class="a" style="width:' + (b[2] / mx * 100) + '%"><em>' + fmt(b[2]) + ' €</em></div></div></div>';
        }).join("");
      }
      root.querySelector("#kbc-pca-out").innerHTML =
        '<div class="kbc-tiles">' +
        tile("Arrêt max autorisé", h(maxDown), "par an pour " + pct(sla).replace(",000", "") + " sur " + fmt(hours) + " h", "") +
        tile("Pertes sans PCA", fmt(lossBefore) + " €", "par an, tous services", "ko") +
        tile("Coût de la redondance", fmt(redund) + " €", "par an · pertes résiduelles " + fmt(lossAfter) + " €", "") +
        tile("Gain net du PCA", (net >= 0 ? "+" : "") + fmt(net) + " €", net >= 0 ? "la redondance est rentable" : "un PRA seul coûte moins cher", net >= 0 ? "ok" : "warn") +
        "</div>" +
        '<p class="kbc-summary">' + (okCount === count ? pill("ok", "Tous les services atteignent l'objectif avec le PCA") : pill("warn", (count - okCount) + " service(s) sous l'objectif") + " même avec la redondance : bascule trop lente ou pannes trop fréquentes.") + "</p>" +
        '<h4>Coût annuel : sans PCA ou avec PCA</h4><div class="kbc-bars">' + barsHtml() +
        '<p class="kbc-legend"><i class="b"></i>Pertes sans PCA <i class="a"></i>Redondance + pertes résiduelles</p></div>' +
        '<h4>Détail par service</h4><div class="kbc-scroll"><table class="kbc-table"><thead><tr><th>Service</th><th>Disponibilité sans PCA</th><th>Disponibilité avec PCA</th><th>Pertes sans PCA</th><th>Gain net</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
    }
    calc();
  }
  if (typeof document$ !== "undefined") document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
