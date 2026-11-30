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

<div id="kb-pra-calc" markdown="0">

<h2>1. Services à protéger</h2>
<table class="kbc-table" id="kbc-services">
<thead><tr><th>Service</th><th>Données (Go)</th><th>RPO visé (h)</th><th>RTO visé (h)</th><th></th></tr></thead>
<tbody></tbody>
</table>
<button type="button" class="md-button" id="kbc-add">+ Ajouter un service</button>

<h2>2. Hypothèses</h2>
<div class="kbc-grid">
<label>Taux de changement quotidien (%)<input type="number" id="kbc-change" value="3" min="0" step="0.5"></label>
<label>Technique<select id="kbc-mode"><option value="pbs">PBS (incrémental dédupliqué)</option><option value="full">vzdump (complètes)</option></select></label>
<label>Compression des complètes (ratio)<input type="number" id="kbc-compr" value="0.6" min="0.1" max="1" step="0.05"></label>
<label>Rétention : quotidiennes<input type="number" id="kbc-kd" value="7" min="0"></label>
<label>Rétention : hebdomadaires<input type="number" id="kbc-kw" value="4" min="0"></label>
<label>Rétention : mensuelles<input type="number" id="kbc-km" value="6" min="0"></label>
<label>Marge de croissance (%)<input type="number" id="kbc-margin" value="30" min="0"></label>
<label>Débit montant vers le hors site (Mbit/s)<input type="number" id="kbc-up" value="100" min="1"></label>
<label>Débit descendant depuis le hors site (Mbit/s)<input type="number" id="kbc-down" value="100" min="1"></label>
<label>Débit de restauration locale (Mo/s)<input type="number" id="kbc-local" value="150" min="1"></label>
<label>Fenêtre de sauvegarde (h)<input type="number" id="kbc-window" value="8" min="1"></label>
<label>Temps humain par incident (h)<br><small>détection, décision, matériel, vérifications</small><input type="number" id="kbc-human" value="1.25" min="0" step="0.25"></label>
</div>

<h2>3. Coût de la copie hors site</h2>
<div class="kbc-grid">
<label>Stockage (€ HT / To / mois)<input type="number" id="kbc-price" value="15" min="0" step="0.5"></label>
<label>Sortie de données (€ HT / To)<input type="number" id="kbc-egress" value="0" min="0"></label>
<label>Forfait fixe : support / contrat HDS (€ HT / mois)<input type="number" id="kbc-fixed" value="250" min="0"></label>
<label>Restaurations complètes de test par an<input type="number" id="kbc-tests" value="1" min="0"></label>
</div>

<h2>4. Résultats</h2>
<div id="kbc-out"></div>
</div>

## Comment lire les résultats

| Indicateur | ✅ signifie | ❌ : que faire ? |
|---|---|---|
| **Fréquence** | Une sauvegarde par nuit suffit pour ce RPO | Sauvegardes plus fréquentes ou réplication |
| **RTO local** | La restauration depuis le PBS local tient l'objectif | Réplique prête à démarrer (PCA), stockage plus rapide |
| **RTO hors site** | Même après perte du site, on tient l'objectif | Souvent normal : l'écrire comme « RTO dégradé en cas de sinistre majeur » |
| **Incrément quotidien** | Le transfert hors site tient dans la fenêtre | Plus de débit, moins de données, ou rotation de disques |

## Pour aller plus loin

- 🛠️ [Estimer son plan de sauvegarde PRA/PCA](tuto-plan-sauvegarde-pra.md) : les formules expliquées
- 🧠 [PRA et PCA](concept-pra-pca.md)

??? quote "Sources"
    *Outil maison : formules d'estimation courantes reprises du tuto, sans norme officielle derrière.*

    - [NIST SP 800-34 Rev. 1](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) (RPO, RTO)
    - [ANS : liste des hébergeurs certifiés HDS](https://esante.gouv.fr/offres-services/hds/liste-des-hebergeurs-certifies)
