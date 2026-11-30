---
icon: material/wrench-outline
title: Estimer son plan de sauvegarde PRA/PCA
tags: [transverse, intermediaire, tuto, sauvegarde, pra, pca]
---

# 🛠️ Estimer son plan de sauvegarde PRA/PCA, de A à Z

!!! info "Objectif"
    Partir d'une liste de serveurs et arriver à un **plan chiffré** : RPO/RTO par service, fréquence et rétention, **volume de stockage**, **temps de transfert hors site** et **temps de restauration**, puis le **valider par un test**.

**Niveau :** 🟡 Intermédiaire · **Durée :** 1 h 30 à 2 h (hors test de restauration)

**Prérequis :**

- 🧠 [Les sauvegardes et la règle 3-2-1](concept-sauvegardes.md)
- 🧠 [PRA et PCA](concept-pra-pca.md)
- Un tableur (Excel, LibreOffice Calc) pour reprendre les calculs

Exemple fil rouge : une PME de 25 postes avec `srv-dc01` (AD/DNS), `srv-files01` (fichiers), `srv-web01`/`srv-web02` derrière `srv-lb01`, le tout sur `pve01`.

## Étape 1 : inventorier ce qui doit être protégé

Liste **toutes** les machines et, pour chacune, le service rendu, la taille des données et de qui elle dépend.

=== "Proxmox (pve01)"

    ```bash
    # Liste des VM et taille de leurs disques
    qm list
    # Taille réellement occupée sur les stockages
    pvesm status
    ```

=== "Linux (dans la VM)"

    ```bash
    df -h /              # occupation du disque
    du -sh /srv/partages # taille d'un dossier de données
    ```

=== "Windows Server (PowerShell)"

    ```powershell
    Get-Volume | Select DriveLetter, Size, SizeRemaining
    "{0:N1} Go" -f ((Get-ChildItem D:\Partages -Recurse -File | Measure-Object Length -Sum).Sum / 1GB)
    ```

Résultat attendu (exemple) :

| Machine | Service | Données utiles | Dépend de |
|---|---|---|---|
| `srv-dc01` | AD, DNS | 40 Go | – |
| `srv-files01` | Partages | 500 Go | `srv-dc01` |
| `srv-lb01` | Répartiteur | 10 Go | – |
| `srv-web01/02` | Site web | 2 × 20 Go | `srv-lb01` |

## Étape 2 : faire fixer RPO et RTO par le métier (BIA)

Pose deux questions **aux utilisateurs/direction**, service par service : « Combien de travail pouvez-vous refaire ? » (RPO) et « Combien de temps pouvez-vous attendre ? » (RTO). Ajoute le coût d'une heure d'arrêt si possible.

| Service | Criticité | RPO | RTO | Coût d'1 h d'arrêt (estimé) |
|---|---|---|---|---|
| AD / DNS | Critique | 24 h (peu de changements) | 2 h | Tout le monde bloqué |
| Fichiers | Important | 4 h | 8 h | 25 personnes ralenties |
| Site web | Secondaire | 24 h | 24 h | Image, peu de CA |

!!! tip "Ordre de restauration"
    Déduis-le des dépendances de l'étape 1 : **réseau / pve01 → srv-dc01 → srv-files01 → srv-lb01 → srv-web01/02**.

## Étape 3 : en déduire la fréquence, la rétention et la technique

| RPO demandé | Fréquence minimale | Technique adaptée |
|---|---|---|
| 24 h | 1 sauvegarde par nuit | vzdump / PBS planifié |
| 4 h | Toutes les 4 h (ou instantanés VSS sur le partage) | PBS (incrémental rapide) |
| < 1 h | En continu | Réplication (Proxmox `pvesr`, DFS-R, 2e contrôleur de domaine) **en plus** des sauvegardes |

| RTO demandé | Où doit se trouver la copie pour restaurer à temps ? |
|---|---|
| Quelques minutes | Réplique déjà démarrable (PCA : cluster, 2e DC, 2 serveurs web) |
| Quelques heures | Sauvegarde **locale** (PBS sur une autre machine du site) |
| Plusieurs jours | La copie **hors site** suffit |

Rétention type (à ajuster) : **7 quotidiennes, 4 hebdomadaires, 6 mensuelles** = environ 6 mois d'historique pour détecter un ransomware dormant.

## Étape 4 : estimer le volume de stockage

Il te faut le **taux de changement quotidien** (part des données modifiées par jour). À défaut de mesure, compte **2 à 5 %** pour des fichiers bureautiques ; mesure-le ensuite sur tes premières sauvegardes PBS (taille des nouvelles sauvegardes).

Formule (sauvegardes incrémentales/dédupliquées, type PBS) :

```
Stockage ≈ Volume complet + (Volume × taux de changement × nombre de points conservés)
```

Exemple fil rouge : 610 Go au total, 3 %/jour, 17 points de rétention (7 + 4 + 6) :

```
610 + (610 × 0,03 × 17) ≈ 610 + 311 ≈ 920 Go
+ 30 % de marge (croissance, compression imparfaite) ≈ 1,2 To
```

| Copie (règle 3-2-1) | Support | Capacité visée |
|---|---|---|
| 1 : production | Disques de `pve01` | Existant |
| 2 : sauvegarde locale | PBS sur autre machine / NAS | ≥ 1,2 To |
| 3 : hors site | Disque USB tournant, 2e PBS distant, cloud | ≥ 1,2 To (idéalement immuable ou hors ligne) |

!!! note "Avec vzdump seul (sauvegardes complètes)"
    Pas de déduplication : `Stockage ≈ Volume × nombre de points × taux de compression (≈ 0,5 à 0,7)`. Avec 17 points : 610 × 17 × 0,6 ≈ 6,2 To. C'est souvent ce calcul qui justifie un PBS.

## Étape 5 : vérifier que le transfert hors site tient dans la nuit

```
Temps (heures) = Volume (Go) × 8 / Débit montant (Mbit/s) / 3 600 × 1 000
```

| Transfert | Volume | Débit montant | Durée |
|---|---|---|---|
| Copie **initiale** | 610 Go | 100 Mbit/s | ≈ 13,6 h → à faire sur un week-end ou par disque physique |
| Incrément **quotidien** | 610 × 3 % ≈ 18 Go | 100 Mbit/s | ≈ 25 min ✅ |

Si l'incrément ne tient pas dans la fenêtre (ex. 22 h à 6 h), il faut plus de débit, moins de données, ou une copie physique.

## Étape 6 : estimer le temps de restauration (RTO réel)

```
RTO réel = détection + décision + préparation du matériel + restauration + vérifications
```

| Étape | srv-files01 depuis PBS local | srv-files01 depuis le hors site |
|---|---|---|
| Détection et décision | 30 min | 30 min |
| Préparer l'hôte | 15 min | 15 min |
| Restauration (500 Go à ~150 Mo/s en local, 100 Mbit/s en distant) | ≈ 1 h | ≈ 11 h |
| Vérifications (droits, partages, tests utilisateurs) | 30 min | 30 min |
| **Total** | **≈ 2 h 15 ✅ (RTO 8 h)** | **≈ 12 h 15 ❌** |

Conclusion de l'exemple : le hors site protège du sinistre majeur, mais seul le PBS local tient le RTO. C'est normal : on l'écrit dans le plan (« en cas de perte du site, RTO dégradé à 24 h »).

## Étape 7 : rédiger le plan (le livrable)

Une page par service suffit, avec :

1. Criticité, RPO, RTO, dépendances
2. Ce qui est sauvegardé, quand, où (les 3 copies), rétention
3. Procédure de restauration pas à pas et ordre de redémarrage
4. Contacts (qui décide, qui restaure, fournisseurs)
5. Date et résultat du dernier test

Garde une copie **hors ligne** (papier ou clé USB chez le responsable).

## Étape 8 : tester et mesurer

Restaure une VM sur un ID libre, sans toucher la production, et **chronomètre**.

=== "Proxmox (vzdump)"

    ```bash
    time qmrestore /var/lib/vz/dump/vzdump-qemu-<vmid>-<date>.vma.zst 9020 --storage local-lvm --unique 1
    ```

=== "Proxmox Backup Server"

    ```bash
    pvesm list pbs-store            # repérer le volid de la sauvegarde
    time qmrestore pbs-store:backup/vm/<vmid>/<date> 9020 --unique 1
    ```

=== "Windows Server Backup"

    ```powershell
    wbadmin get versions
    wbadmin start recovery -version:<version> -itemType:File -items:D:\Partages -recoveryTarget:E:\TestRestau -recursive
    ```

| Ce que tu vois | Ce que ça veut dire | Action |
|---|---|---|
| Restauration plus longue que prévu | Débit disque/réseau surestimé | Recalculer l'étape 6 avec le débit mesuré |
| VM restaurée mais service KO | Dépendance oubliée (DNS, AD, IP) | Corriger l'ordre de redémarrage |
| Conflit d'IP / de nom sur le réseau | La copie démarre à côté de l'originale | Restaurer sans carte réseau ou sur un pont isolé |
| Stockage plein avant la fin de la rétention | Taux de changement sous-estimé | Mesurer le vrai taux, ajuster capacité ou rétention |

## Vérification finale

- [ ] Chaque service a un RPO et un RTO **validés par le métier**
- [ ] La fréquence des sauvegardes respecte chaque RPO
- [ ] 3 copies, 2 supports, 1 hors site (et idéalement 1 hors ligne/immuable)
- [ ] Le stockage prévu couvre la rétention + 30 % de marge
- [ ] L'incrément quotidien tient dans la fenêtre de sauvegarde
- [ ] Une restauration a été **testée et chronométrée**, le RTO mesuré est ≤ RTO demandé
- [ ] Le plan existe hors du système qu'il protège

## Dépannage courant

| Problème | Piste |
|---|---|
| Le métier veut « RPO 0, RTO 0 » | Chiffrer le coût (cluster, 2e site) : la réponse change vite |
| Les chiffres de taux de changement sont inconnus | Partir sur 3 %, puis mesurer après 1 à 2 semaines de PBS |
| Budget insuffisant | Réduire la rétention des services secondaires, garder le meilleur niveau pour les critiques |

## Pour aller plus loin

- 🧠 [PRA et PCA](concept-pra-pca.md)
- 🛠️ [Sauvegarder et restaurer ses VM avec Proxmox](tuto-proxmox-backup.md)
- 🛠️ [Planifier une tâche](tuto-taches-planifiees.md)

??? quote "Sources"
    *Les formules de volumétrie et de transfert sont des estimations courantes (calcul d'ordre de grandeur), pas issues d'une norme ; les valeurs de taux de changement (2 à 5 %) sont des hypothèses à remplacer par tes mesures.*

    - [NIST SP 800-34 Rev. 1 : Contingency Planning Guide](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) (BIA, RPO, RTO, tests)
    - [SGDSN : Guide pour réaliser un PCA](https://www.sgdsn.gouv.fr/publications/guide-pour-realiser-un-plan-de-continuite-dactivite)
    - [Proxmox VE : sauvegarde et restauration (vzdump, qmrestore)](https://pve.proxmox.com/pve-docs/chapter-vzdump.html)
    - [Proxmox Backup Server : documentation](https://pbs.proxmox.com/docs/)
    - [Microsoft : wbadmin start recovery](https://learn.microsoft.com/fr-fr/windows-server/administration/windows-commands/wbadmin-start-recovery)
