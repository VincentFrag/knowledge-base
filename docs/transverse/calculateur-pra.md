---
icon: material/calculator-variant-outline
title: Calculateur de plan de sauvegarde PRA
tags: [transverse, intermediaire, outil, sauvegarde, pra, pca]
---

# 🧮 Calculateur de plan de sauvegarde PRA

!!! info "À quoi ça sert"
    Saisis tes serveurs et tes hypothèses : le calculateur applique les formules du tuto **[Estimer son plan de sauvegarde PRA/PCA](tuto-plan-sauvegarde-pra.md)** (stockage, fenêtre de transfert, RTO réel, coût hors site). Tout est calculé dans ton navigateur, rien n'est envoyé.

!!! warning "Ordres de grandeur"
    Les valeurs par défaut (taux de changement, débits, prix) sont des **hypothèses** : remplace-les par tes mesures et par les grilles tarifaires officielles de ton hébergeur.

<div id="kb-pra-calc" class="kbc-app" markdown="0">

<section class="kbc-card">
<header><span class="kbc-step">1</span><div><h3>Services à protéger</h3><p>Un service par ligne : volume de données et objectifs fixés avec le métier.</p></div></header>
<div class="kbc-scroll"><table class="kbc-table kbc-edit" id="kbc-services">
<thead><tr><th>Service</th><th>Données</th><th>RPO visé</th><th>RTO visé</th><th></th></tr></thead>
<tbody></tbody>
</table></div>
<div class="kbc-actions"><button type="button" class="md-button" id="kbc-add">+ Ajouter un service</button><button type="button" class="kbc-link" id="kbc-reset">Réinitialiser l'exemple</button></div>
</section>

<details class="kbc-card" open>
<summary><span class="kbc-step">2</span><div><h3>Hypothèses techniques</h3><p>Sauvegarde, rétention et débits.</p></div></summary>
<div class="kbc-group"><h4>Sauvegarde</h4><div class="kbc-grid">
<label class="kbc-field"><span>Technique</span><select id="kbc-mode"><option value="pbs">PBS (incrémental dédupliqué)</option><option value="full">vzdump (complètes)</option></select></label>
<label class="kbc-field"><span>Taux de changement quotidien</span><span class="kbc-input"><input type="number" id="kbc-change" value="3" min="0" step="0.5"><em>%</em></span></label><label class="kbc-field"><span>Compression des complètes<small>vzdump uniquement</small></span><span class="kbc-input"><input type="number" id="kbc-compr" value="0.6" min="0.1" max="1" step="0.05"><em>ratio</em></span></label><label class="kbc-field"><span>Marge de croissance</span><span class="kbc-input"><input type="number" id="kbc-margin" value="30" min="0"><em>%</em></span></label></div></div>
<div class="kbc-group"><h4>Rétention</h4><div class="kbc-grid kbc-grid-3">
<label class="kbc-field"><span>Quotidiennes</span><span class="kbc-input"><input type="number" id="kbc-kd" value="7" min="0"><em>points</em></span></label><label class="kbc-field"><span>Hebdomadaires</span><span class="kbc-input"><input type="number" id="kbc-kw" value="4" min="0"><em>points</em></span></label><label class="kbc-field"><span>Mensuelles</span><span class="kbc-input"><input type="number" id="kbc-km" value="6" min="0"><em>points</em></span></label></div></div>
<div class="kbc-group"><h4>Débits et délais</h4><div class="kbc-grid">
<label class="kbc-field"><span>Montant vers le hors site</span><span class="kbc-input"><input type="number" id="kbc-up" value="100" min="1"><em>Mbit/s</em></span></label><label class="kbc-field"><span>Descendant depuis le hors site</span><span class="kbc-input"><input type="number" id="kbc-down" value="100" min="1"><em>Mbit/s</em></span></label><label class="kbc-field"><span>Restauration locale</span><span class="kbc-input"><input type="number" id="kbc-local" value="150" min="1"><em>Mo/s</em></span></label><label class="kbc-field"><span>Fenêtre de sauvegarde</span><span class="kbc-input"><input type="number" id="kbc-window" value="8" min="1"><em>h</em></span></label><label class="kbc-field"><span>Temps humain par incident<small>détection, décision, vérifs</small></span><span class="kbc-input"><input type="number" id="kbc-human" value="1.25" min="0" step="0.25"><em>h</em></span></label></div></div>
</details>

<details class="kbc-card" open>
<summary><span class="kbc-step">3</span><div><h3>Coût de la copie hors site</h3><p>Prix HT de ton hébergeur (HDS si données de santé).</p></div></summary>
<div class="kbc-grid">
<label class="kbc-field"><span>Stockage</span><span class="kbc-input"><input type="number" id="kbc-price" value="15" min="0" step="0.5"><em>€/To/mois</em></span></label><label class="kbc-field"><span>Sortie de données</span><span class="kbc-input"><input type="number" id="kbc-egress" value="0" min="0"><em>€/To</em></span></label><label class="kbc-field"><span>Forfait fixe (support, contrat HDS)</span><span class="kbc-input"><input type="number" id="kbc-fixed" value="250" min="0"><em>€/mois</em></span></label><label class="kbc-field"><span>Restaurations de test</span><span class="kbc-input"><input type="number" id="kbc-tests" value="1" min="0"><em>/ an</em></span></label></div>
</details>

<section class="kbc-card kbc-results">
<header><span class="kbc-step">✓</span><div><h3>Résultats</h3><p>Recalculés à chaque modification.</p></div></header>
<div id="kbc-out"></div>
</section>
</div>

## Comment lire les résultats

| Indicateur | Vert signifie | Rouge ou orange : que faire ? |
|---|---|---|
| **Fréquence** | Une sauvegarde par nuit suffit pour ce RPO | Sauvegardes plus fréquentes ou réplication |
| **RTO local** | La restauration depuis le PBS local tient l'objectif | Réplique prête à démarrer (PCA), stockage plus rapide |
| **RTO hors site** | Même après perte du site, on tient l'objectif | Souvent normal : l'écrire comme « RTO dégradé en cas de sinistre majeur » |
| **Incrément quotidien** | Le transfert hors site tient dans la fenêtre | Plus de débit, moins de données, ou rotation de disques |

## Pour aller plus loin

- 🛠️ [Estimer son plan de sauvegarde PRA/PCA](tuto-plan-sauvegarde-pra.md) : les formules expliquées
- 🧮 [Calculateur PCA](calculateur-pca.md) : comparer le coût des pannes à celui de la redondance
- 🧠 [PRA et PCA](concept-pra-pca.md)

??? quote "Sources"
    *Outil maison : formules d'estimation courantes reprises du tuto, sans norme officielle derrière.*

    - [NIST SP 800-34 Rev. 1](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) (RPO, RTO)
    - [ANS : liste des hébergeurs certifiés HDS](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies)
