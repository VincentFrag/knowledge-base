---
icon: material/calculator-variant-outline
title: Calculateur PCA (continuité d'activité)
tags: [transverse, intermediaire, outil, pca, continuite]
---

# 🧮 Calculateur PCA : la redondance vaut-elle son prix ?

!!! info "À quoi ça sert"
    Le PCA évite l'arrêt grâce à la **redondance** (2e contrôleur de domaine, cluster, 2 serveurs web derrière un répartiteur, 2e lien Internet…). Ce calculateur compare, service par service, **ce que coûtent les pannes** sans continuité et **ce que coûte la redondance**, et vérifie la **disponibilité** obtenue par rapport à ton objectif. Tout est calculé dans ton navigateur.

!!! warning "Ordres de grandeur"
    Le coût d'une heure d'arrêt et le nombre de pannes par an sont des **estimations à faire valider par le métier** (BIA). Les valeurs par défaut sont un exemple fictif.

<div id="kb-pca-calc" class="kbc-app" markdown="0">

<section class="kbc-card">
<header><span class="kbc-step">1</span><div><h3>Services et solutions de continuité</h3><p>Sans PCA : durée d'un arrêt (ton RTO réel du calculateur PRA). Avec PCA : durée de la bascule automatique ou manuelle.</p></div></header>
<div class="kbc-scroll"><table class="kbc-table kbc-edit" id="kbc-pca-services">
<thead><tr><th>Service</th><th>Coût d'1 h d'arrêt</th><th>Pannes par an</th><th>Arrêt sans PCA</th><th>Bascule avec PCA</th><th>Coût de la redondance</th><th></th></tr></thead>
<tbody></tbody>
</table></div>
<div class="kbc-actions"><button type="button" class="md-button" id="kbc-pca-add">+ Ajouter un service</button><button type="button" class="kbc-link" id="kbc-pca-reset">Réinitialiser l'exemple</button></div>
</section>

<details class="kbc-card" open>
<summary><span class="kbc-step">2</span><div><h3>Objectif de disponibilité</h3><p>Le taux promis aux utilisateurs (SLA interne) et la période où le service doit tourner.</p></div></summary>
<div class="kbc-grid">
<label class="kbc-field"><span>Disponibilité visée</span><select id="kbc-pca-sla"><option value="99">99 %</option><option value="99.5">99,5 %</option><option value="99.9" selected>99,9 %</option><option value="99.95">99,95 %</option><option value="99.99">99,99 %</option></select></label>
<label class="kbc-field"><span>Heures d'ouverture par an<small>24/7 = 8 760 · bureau ≈ 2 500</small></span><span class="kbc-input"><input type="number" id="kbc-pca-hours" value="8760" min="1"><em>h/an</em></span></label>
</div>
</details>

<section class="kbc-card kbc-results">
<header><span class="kbc-step">✓</span><div><h3>Résultats</h3><p>Recalculés à chaque modification.</p></div></header>
<div id="kbc-pca-out"></div>
</section>
</div>

## Comment lire les résultats

| Indicateur | Formule | Lecture |
|---|---|---|
| **Perte annuelle** | pannes/an × durée d'arrêt × coût d'1 h | Ce que l'arrêt coûte en moyenne chaque année |
| **Gain net** | perte évitée − coût de la redondance | Positif : la redondance est rentable. Négatif : un bon PRA suffit peut-être |
| **Disponibilité** | 1 − (pannes × durée) / heures d'ouverture | À comparer à l'objectif ; 99,9 % en 24/7 = 8 h 46 d'arrêt max par an |

!!! tip "Un gain négatif n'est pas forcément un « non »"
    Certains arrêts ont un coût difficile à chiffrer (image, sécurité des patients, obligation réglementaire). Le calcul sert à **éclairer** la décision de la direction, pas à la remplacer.

## Pour aller plus loin

- 🧮 [Calculateur de plan de sauvegarde PRA](calculateur-pra.md) : pour obtenir la durée d'arrêt sans PCA (RTO réel)
- 🧠 [PRA et PCA](concept-pra-pca.md)
- 🧠 [La répartition de charge](../systeme/concept-repartition-charge.md) : une brique de continuité

??? quote "Sources"
    *Outil maison : calculs d'ordre de grandeur (perte annuelle attendue, disponibilité), sans norme officielle derrière.*

    - [NIST SP 800-34 Rev. 1](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) (BIA, MTD, stratégies de continuité)
    - [SGDSN : Guide pour réaliser un PCA](https://www.sgdsn.gouv.fr/publications/guide-pour-realiser-un-plan-de-continuite-dactivite)
