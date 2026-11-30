---
icon: material/book-open-variant
title: Le RAID (niveaux 0, 1, 5, 6, 10)
tags: [systeme, bases, concept, stockage, raid, zfs]
---

# 🧠 Le RAID : combiner des disques

!!! abstract "En une phrase"
    Le **RAID** regroupe plusieurs disques pour qu'ils se comportent comme un seul, afin d'aller **plus vite**, de **survivre à la panne d'un disque**, ou les deux. Il protège contre une panne **matérielle**, pas contre une erreur, un virus ou un incendie : **ce n'est pas une sauvegarde**.

Niveau : 🟢 Bases

## L'analogie

Tu dois recopier un gros livre. **RAID 0** : deux copistes se partagent les pages, ça va deux fois plus vite, mais si l'un perd ses feuilles, le livre est incomplet. **RAID 1** : deux copistes recopient chacun le livre en entier, aucun gain de vitesse, mais un des deux peut tout perdre sans dommage. **RAID 5** : trois copistes se partagent les pages, et chacun note en plus un « total de contrôle » des pages des autres : si l'un disparaît, on recalcule ses pages à partir des totaux.

## Les niveaux à connaître

Avec *n* disques de même taille *T* :

| Niveau | Principe | Disques mini | Capacité utile | Pannes tolérées | Lecture | Écriture | Usage typique |
|---|---|---|---|---|---|---|---|
| **RAID 0** | Bandes (*striping*) réparties sur tous les disques | 2 | *n* × *T* (100 %) | **0** : un disque perdu = tout perdu | ⬆⬆ | ⬆⬆ | Scratch, cache, données jetables |
| **RAID 1** | Miroir : chaque disque a la copie complète | 2 | *T* (50 % avec 2 disques) | *n* − 1 | ⬆ | = | Système, petit serveur, 2 disques |
| **RAID 5** | Bandes + **1 parité** répartie | 3 | (*n* − 1) × *T* | **1** | ⬆ | ⬇ (pénalité de parité) | NAS de fichiers avec peu de disques, SSD |
| **RAID 6** | Bandes + **2 parités** | 4 | (*n* − 2) × *T* | **2** | ⬆ | ⬇⬇ | Gros disques HDD, archives, NAS |
| **RAID 10** | Miroirs (RAID 1) assemblés en bandes (RAID 0) | 4 (pair) | *n* / 2 × *T* (50 %) | 1 garantie, jusqu'à 1 par miroir | ⬆⬆ | ⬆ | Bases de données, VM, forte charge |

!!! note "La pénalité d'écriture"
    En RAID 5, modifier un petit bloc oblige à **lire** l'ancien bloc et l'ancienne parité, puis à **écrire** les deux nouveaux : 4 opérations au lieu d'une. En RAID 6 : 6 opérations. C'est pourquoi on évite RAID 5/6 sous des VM ou des bases très sollicitées en écriture, et qu'on préfère RAID 10.

## Logiciel, matériel ou ZFS ?

| Type | Qui calcule | Exemples | ✅ Points forts | ⚠️ Limites |
|---|---|---|---|---|
| **RAID matériel** | Une carte contrôleur dédiée | Cartes PERC, Smart Array, MegaRAID | Transparent pour l'OS, cache protégé par batterie | Dépend de la carte : si elle meurt, il faut la même pour relire les disques |
| **RAID logiciel** | Le système d'exploitation | **mdadm** (Linux), **Espaces de stockage** (Windows) | Gratuit, indépendant du matériel, disques relisibles sur une autre machine | Utilise un peu de CPU, cache d'écriture non protégé |
| **ZFS** | Le système de fichiers lui-même | **OpenZFS** (Proxmox, TrueNAS) : *mirror*, *RAIDZ1/2/3* | Sommes de contrôle sur chaque bloc (détecte et répare la corruption silencieuse), snapshots, reconstruit seulement les données utilisées | Gourmand en RAM, à ne **pas** mettre derrière un contrôleur RAID matériel |

Équivalences ZFS : *mirror* ≈ RAID 1, **RAIDZ1** ≈ RAID 5, **RAIDZ2** ≈ RAID 6, **RAIDZ3** = 3 parités, plusieurs *mirror* dans un même pool ≈ RAID 10.

## La reconstruction : le moment dangereux

Quand un disque meurt, la grappe passe en mode **dégradé** : elle fonctionne encore, mais sans filet (RAID 5) ou avec un filet réduit (RAID 6). Le remplacement déclenche une **reconstruction** (*rebuild*, *resync*, *resilver* en ZFS) qui relit **tous** les autres disques.

| Ce qui joue | Pourquoi |
|---|---|
| **Taille des disques** | Un disque de 16 To se reconstruit en une journée ou plus : autant de temps exposé |
| **Charge du serveur** | La production ralentit la reconstruction (et inversement) |
| **Disques du même lot** | Achetés ensemble, ils vieillissent ensemble : une 2ᵉ panne pendant la reconstruction est plus probable |
| **Erreur de lecture** | En RAID 5 dégradé, un secteur illisible sur un autre disque peut faire perdre des données |

C'est la raison pour laquelle on recommande **RAID 6 / RAIDZ2** pour les gros disques mécaniques, et un **disque de secours** (*hot spare*) qui démarre la reconstruction sans attendre une intervention.

## À quoi ça sert concrètement

- Un serveur de fichiers `srv-files01` qui continue à servir les partages pendant qu'on remplace un disque mort, sans restauration.
- L'hôte `pve01` installé sur un **miroir ZFS** de deux SSD : une panne de SSD n'arrête pas les VM.
- Un NAS de sauvegarde en **RAIDZ2** : 2 disques peuvent lâcher sans perdre les sauvegardes.

!!! danger "Le RAID n'est pas une sauvegarde"
    Un fichier supprimé, chiffré par un rançongiciel ou écrasé par erreur l'est **instantanément sur tous les disques** de la grappe. Le RAID améliore la **disponibilité** ; seules des copies indépendantes, dont une hors site, protègent les **données**. Voir [la règle 3-2-1](../transverse/concept-sauvegardes.md).

!!! warning "Pièges fréquents"
    - **Mélanger des tailles de disques** : chaque disque est compté à la taille du plus petit.
    - **Ne pas surveiller la grappe** : un RAID dégradé qui tourne des mois sans que personne ne le voie, puis le 2ᵉ disque lâche. Configurer les alertes (mail de `mdadm`, ZED pour ZFS, supervision).
    - **RAID 5 avec de gros disques HDD** : reconstruction très longue et risque d'erreur de lecture. Préférer RAID 6 / RAIDZ2.
    - **ZFS sur un contrôleur RAID matériel** : ZFS doit voir les disques directement (mode HBA / IT).
    - **RAID 0 pour « gagner de la place »** : un seul disque mort et tout le volume est perdu.

## Pour aller plus loin

- 🛠️ [Créer un RAID avec mdadm, ZFS et les Espaces de stockage](tuto-creer-raid.md)
- 🧮 [Outil : quel niveau de RAID choisir ?](calculateur-raid.md)
- 🧠 [Les sauvegardes et la règle 3-2-1](../transverse/concept-sauvegardes.md)
- 🧠 [PRA et PCA](../transverse/concept-pra-pca.md) : le RAID est une brique de continuité, pas un plan de reprise

??? quote "Sources"
    - [Linux kernel : RAID arrays (md)](https://docs.kernel.org/admin-guide/md.html)
    - [mdadm(8), page de manuel](https://man7.org/linux/man-pages/man8/mdadm.8.html)
    - [OpenZFS : documentation de zpool et des vdev (RAIDZ, mirror)](https://openzfs.github.io/openzfs-docs/man/master/7/zpoolconcepts.7.html)
    - [Proxmox VE : ZFS on Linux](https://pve.proxmox.com/wiki/ZFS_on_Linux)
    - [Microsoft : Espaces de stockage, résilience (miroir, parité)](https://learn.microsoft.com/fr-fr/windows-server/storage/storage-spaces/storage-spaces-fault-tolerance)

    *Les flèches de performance et la « pénalité d'écriture » (4 E/S en RAID 5, 6 en RAID 6) sont des ordres de grandeur couramment admis, pas une valeur normative : les performances réelles dépendent du contrôleur, du cache et de la charge.*
