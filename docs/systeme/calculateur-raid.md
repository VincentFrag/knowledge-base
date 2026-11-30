---
icon: material/calculator-variant-outline
title: Outil de choix du niveau de RAID
tags: [systeme, intermediaire, outil, stockage, raid, zfs]
---

# 🧮 Quel niveau de RAID choisir ?

!!! info "À quoi ça sert"
    Indique tes disques et ta priorité : l'outil compare RAID 0, 1, 5, 6 et 10 (et leurs équivalents ZFS), calcule la **capacité utile**, les **pannes tolérées**, une **estimation des performances** et du **temps de reconstruction**, puis recommande un niveau. Tout est calculé dans ton navigateur. Les notions sont expliquées dans **[Le RAID](concept-raid.md)**.

!!! warning "Estimations, pas une norme"
    Capacités et tolérances suivent les définitions officielles des niveaux. Les facteurs de performance, la pénalité d'écriture et les débits de reconstruction sont des **ordres de grandeur** courants : mesure toujours sur ton matériel.

<div id="kb-raid-calc" class="kbc-app" markdown="0">

<section class="kbc-card">
<header><span class="kbc-step">1</span><div><h3>Tes disques</h3><p>Des disques de même taille (sinon, compte la taille du plus petit).</p></div></header>
<div class="kbc-grid">
<label class="kbc-field"><span>Nombre de disques</span><span class="kbc-input"><input type="number" id="kbr-n" value="4" min="1" max="24"><em>disques</em></span></label>
<label class="kbc-field"><span>Taille d'un disque</span><span class="kbc-input"><input type="number" id="kbr-size" value="4" min="0.1" step="0.5"><em>To</em></span></label>
<label class="kbc-field"><span>Type de disques</span><select id="kbr-type"><option value="hdd">HDD (mécanique)</option><option value="ssd">SSD SATA</option><option value="nvme">SSD NVMe</option></select></label>
<label class="kbc-field"><span>Débit de reconstruction<small>sous charge, par disque</small></span><span class="kbc-input"><input type="number" id="kbr-rate" value="100" min="1"><em>Mo/s</em></span></label>
</div>
</section>

<section class="kbc-card">
<header><span class="kbc-step">2</span><div><h3>Ta priorité</h3><p>Ce qui compte le plus pour ce stockage.</p></div></header>
<div class="kbc-grid">
<label class="kbc-field"><span>Priorité</span><select id="kbr-prio"><option value="secu">Sécurité des données (tolérance)</option><option value="equilibre" selected>Équilibre</option><option value="capa">Capacité utile</option><option value="perf">Performances (VM, bases de données)</option></select></label>
<label class="kbc-field"><span>Charge principale</span><select id="kbr-load"><option value="files">Fichiers, archives, sauvegardes</option><option value="vm">VM, bases de données (écritures aléatoires)</option><option value="temp">Données jetables (cache, scratch)</option></select></label>
</div>
</section>

<section class="kbc-card kbc-results">
<header><span class="kbc-step">✓</span><div><h3>Recommandation</h3><p>Recalculée à chaque modification.</p></div></header>
<div id="kbr-out"></div>
</section>
</div>

## Comment l'outil choisit

| Règle | Pourquoi |
|---|---|
| RAID 0 seulement pour des données **jetables** | Aucune tolérance : un disque perdu = tout perdu |
| Pas de RAID 5 sur des **HDD de 8 To ou plus**, ni au-delà de 8 disques | Reconstruction longue, risque d'une 2ᵉ panne ou d'une erreur de lecture |
| RAID 10 favorisé pour les **VM et bases** | Pas de pénalité de parité sur les petites écritures aléatoires |
| RAID 6 favorisé pour la **capacité avec sécurité** | 2 pannes tolérées, seulement 2 disques « perdus » en parité |

Ensuite, chaque niveau possible reçoit un score selon ta priorité (tolérance, part de capacité utile, performances en écriture), et le meilleur est recommandé.

## Pour aller plus loin

- 🧠 [Le RAID](concept-raid.md)
- 🛠️ [Créer un RAID avec mdadm, ZFS et les Espaces de stockage](tuto-creer-raid.md)
- 🧠 [Les sauvegardes et la règle 3-2-1](../transverse/concept-sauvegardes.md) : quel que soit le niveau choisi, le RAID ne remplace pas une sauvegarde

??? quote "Sources"
    *Outil maison : la logique de recommandation est une synthèse de bonnes pratiques, pas une norme.*

    - [Linux kernel : RAID arrays (md)](https://docs.kernel.org/admin-guide/md.html) (niveaux, capacité, reconstruction)
    - [OpenZFS : zpoolconcepts(7)](https://openzfs.github.io/openzfs-docs/man/master/7/zpoolconcepts.7.html) (mirror, RAIDZ1/2/3)
    - [Microsoft : tolérance de panne des Espaces de stockage](https://learn.microsoft.com/fr-fr/windows-server/storage/storage-spaces/storage-spaces-fault-tolerance)
