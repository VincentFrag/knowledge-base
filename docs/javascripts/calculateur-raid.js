(function () {
  // Facteurs de perf et règles : ordres de grandeur courants (non normatifs).
  var LEVELS = [
    { id: "r0", name: "RAID 0", zfs: "stripe", min: 2, data: function (n) { return n; }, tol: function () { return 0; }, tolMax: function () { return 0; },
      rd: function (n) { return n; }, wr: function (n) { return n; } },
    { id: "r1", name: "RAID 1", zfs: "mirror", min: 2, max: 3, data: function () { return 1; }, tol: function (n) { return n - 1; }, tolMax: function (n) { return n - 1; },
      rd: function (n) { return n; }, wr: function () { return 1; } },
    { id: "r5", name: "RAID 5", zfs: "RAIDZ1", min: 3, data: function (n) { return n - 1; }, tol: function () { return 1; }, tolMax: function () { return 1; },
      rd: function (n) { return n - 1; }, wr: function (n) { return n / 4; } },
    { id: "r6", name: "RAID 6", zfs: "RAIDZ2", min: 4, data: function (n) { return n - 2; }, tol: function () { return 2; }, tolMax: function () { return 2; },
      rd: function (n) { return n - 2; }, wr: function (n) { return n / 6; } },
    { id: "r10", name: "RAID 10", zfs: "miroirs agrégés", min: 4, even: true, data: function (n) { return n / 2; }, tol: function () { return 1; }, tolMax: function (n) { return n / 2; },
      rd: function (n) { return n; }, wr: function (n) { return n / 2; } }
  ];
  var RATES = { hdd: 100, ssd: 300, nvme: 800 };
  var WEIGHTS = { secu: [3, 1, 1], equilibre: [2, 2, 2], capa: [1, 3, 1], perf: [1, 1, 3] }; // tol, capa, perf

  function init() {
    var root = document.getElementById("kb-raid-calc");
    if (!root || root.dataset.ready) return;
    root.dataset.ready = "1";
    var out = root.querySelector("#kbr-out");
    function v(id) { return root.querySelector("#" + id).value; }
    function num(id) { return parseFloat(v(id)) || 0; }
    function fmt(x, d) { return x.toLocaleString("fr-FR", { maximumFractionDigits: d === undefined ? 1 : d }); }
    function dur(h) { if (h < 1) return Math.max(1, Math.round(h * 60)) + " min"; if (h < 48) return fmt(h, 0) + " h"; return fmt(h / 24, 1) + " j"; }
    function pill(cls, txt) { return '<span class="kbc-pill ' + cls + '">' + txt + "</span>"; }
    function tile(label, value, sub, state) { return '<div class="kbc-tile ' + (state || "") + '"><span>' + label + "</span><strong>" + value + "</strong><small>" + sub + "</small></div>"; }

    root.querySelector("#kbr-type").addEventListener("change", function () { root.querySelector("#kbr-rate").value = RATES[v("kbr-type")]; });
    root.addEventListener("input", calc);
    root.addEventListener("change", calc);

    function calc() {
      var n = Math.round(num("kbr-n")), size = num("kbr-size"), type = v("kbr-type"), rate = num("kbr-rate") || 1;
      var prio = v("kbr-prio"), load = v("kbr-load"), w = WEIGHTS[prio];
      var rebuildH = size * 1e6 / rate / 3600;
      var rows = "", best = null;
      LEVELS.forEach(function (L) {
        var reason = "";
        if (n < L.min) reason = L.min + " disques minimum";
        else if (L.max && n > L.max) reason = "Au-delà de " + L.max + " disques, préférer RAID 10";
        else if (L.even && n % 2) reason = "Nombre de disques pair requis";
        var r = { L: L, ok: !reason, reason: reason, warn: [] };
        if (r.ok) {
          r.usable = L.data(n) * size; r.pct = L.data(n) / n; r.tol = L.tol(n); r.tolMax = L.tolMax(n);
          r.rd = L.rd(n); r.wr = L.wr(n);
          if (L.id === "r0" && load !== "temp") { r.excluded = true; r.warn.push("Aucune tolérance : seulement pour des données jetables"); }
          if (L.id === "r5" && type === "hdd" && size >= 8) { r.excluded = true; r.warn.push("HDD ≥ 8 To : reconstruction trop longue, préférer RAID 6"); }
          if (L.id === "r5" && n > 8) { r.excluded = true; r.warn.push("Plus de 8 disques avec 1 seule parité : risqué"); }
          if ((L.id === "r5" || L.id === "r6") && load === "vm") r.warn.push("Pénalité d'écriture sous des VM ou une base");
          var perf = load === "vm" ? r.wr : (r.rd + r.wr) / 2;
          var tolScore = load === "temp" ? 1 : Math.min(r.tol, 2) / 2;
          r.score = w[0] * tolScore + w[1] * r.pct + w[2] * Math.min(perf / n, 1) - (r.warn.length && !r.excluded ? 0.6 : 0);
          if (!r.excluded && (!best || r.score > best.score)) best = r;
        }
        rows += "<tr" + (r.ok && !r.excluded ? "" : ' class="kbc-off"') + "><td><strong>" + L.name + "</strong><br><small>ZFS : " + L.zfs + "</small></td>";
        if (!r.ok) { rows += '<td colspan="5">' + pill("ko", reason) + "</td></tr>"; return; }
        rows += "<td>" + fmt(r.usable) + " To <small>(" + Math.round(r.pct * 100) + " %)</small></td><td>" +
          pill(r.tol === 0 ? "ko" : r.tol === 1 ? "warn" : "ok", r.tol + (r.tolMax > r.tol ? " (jusqu'à " + r.tolMax + ")" : "")) + "</td><td>×" + fmt(r.rd) + "</td><td>×" + fmt(r.wr) + "</td><td>" +
          (r.warn.length ? r.warn.map(function (t) { return pill(r.excluded ? "ko" : "warn", t); }).join(" ") : pill("ok", "OK")) + "</td></tr>";
      });
      var html = "";
      if (n < 2) html += '<p class="kbc-summary">' + pill("ko", "Un seul disque : pas de RAID possible") + " Ajoute au moins un disque (miroir).</p>";
      else if (best) {
        var b = best;
        html += '<div class="kbc-tiles">' +
          tile("Recommandé", b.L.name, "ZFS : " + b.L.zfs, "ok") +
          tile("Capacité utile", fmt(b.usable) + " To", Math.round(b.pct * 100) + " % de " + fmt(n * size) + " To bruts") +
          tile("Pannes tolérées", b.tol + (b.tolMax > b.tol ? "–" + b.tolMax : ""), b.tol === 0 ? "aucune" : "disque(s) sans perte", b.tol === 0 ? "ko" : b.tol === 1 ? "warn" : "ok") +
          tile("Reconstruction", "≈ " + dur(rebuildH), "1 disque de " + fmt(size) + " To à " + rate + " Mo/s", rebuildH > 24 ? "warn" : "") +
          tile("Perf. estimées", "×" + fmt(b.rd) + " / ×" + fmt(b.wr), "lecture / écriture vs 1 disque") + "</div>";
        if (b.tol === 1 && rebuildH > 12) html += '<p class="kbc-summary">' + pill("warn", "Fenêtre de risque") + " Pendant ≈ " + dur(rebuildH) + " de reconstruction, une 2ᵉ panne ferait tout perdre. Prévois un disque de secours (<em>hot spare</em>).</p>";
      } else html += '<p class="kbc-summary">' + pill("warn", "Aucun niveau adapté") + " Avec ces disques et cette charge, ajoute des disques ou revois le besoin.</p>";
      html += '<p class="kbc-summary">' + pill("ko", "Le RAID n'est pas une sauvegarde") + ' Garde au moins une copie indépendante et hors site (<a href="../../transverse/concept-sauvegardes/">règle 3-2-1</a>).</p>';
      html += '<div class="kbc-scroll"><table class="kbc-table"><thead><tr><th>Niveau</th><th>Capacité utile</th><th>Pannes tolérées</th><th>Lecture</th><th>Écriture</th><th>Remarques</th></tr></thead><tbody>' + rows + "</tbody></table></div>";
      out.innerHTML = html;
    }
    calc();
  }
  if (typeof document$ !== "undefined") document$.subscribe(init); else document.addEventListener("DOMContentLoaded", init);
})();
