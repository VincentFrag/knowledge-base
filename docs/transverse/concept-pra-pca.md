---
icon: material/book-open-variant
title: PRA et PCA (continuité et reprise d'activité)
tags: [transverse, intermediaire, concept, sauvegarde, pra, pca]
---

# 🧠 PRA et PCA : continuer ou redémarrer après un sinistre

🟡 Intermédiaire · Prérequis : [Les sauvegardes et la règle 3-2-1](concept-sauvegardes.md)

!!! abstract "En une phrase"
    Le **PCA** organise comment l'entreprise **continue de tourner pendant** un incident ; le **PRA** organise comment elle **redémarre après** un sinistre. Les deux se dimensionnent avec deux chiffres fixés par le métier : le **RPO** et le **RTO**.

## L'analogie

Une boulangerie. Le **PCA**, c'est avoir un deuxième four et un groupe électrogène : si un four tombe en panne, on continue à cuire sans fermer. Le **PRA**, c'est savoir, si la boutique brûle, où louer un local, qui appeler, où sont les recettes, et en combien de jours on rouvre. Les **sauvegardes**, ce sont les recettes rangées chez un ami : sans elles, aucun plan ne marche.

## PCA, PRA, sauvegarde : qui fait quoi ?

| | Sauvegarde | PRA (reprise) | PCA (continuité) |
|---|---|---|---|
| **Question** | Ai-je une copie de mes données ? | En combien de temps je repars après un sinistre ? | Comment je ne m'arrête pas du tout (ou presque) ? |
| **Interruption** | Sans objet | **Acceptée**, mais bornée (le RTO) | **Évitée** ou très courte |
| **Moyens typiques** | vzdump, PBS, copie hors site | Sauvegardes + procédures de restauration + site/matériel de secours | Redondance : cluster, réplication, load balancer, 2 liens Internet, 2 salles |
| **Coût** | € | €€ | €€€ |
| **En anglais** | *Backup* | *DRP, Disaster Recovery Plan* | *BCP, Business Continuity Plan* |

**Retenir :** la sauvegarde est la **brique de base** du PRA ; le PCA ajoute de la **redondance** pour ne pas avoir besoin du PRA dans la plupart des pannes. Un PCA « complet » inclut d'ailleurs le PRA, plus l'organisation humaine (qui décide, qui prévient, mode dégradé sur papier…).

## Les chiffres qui dimensionnent tout

| Sigle | Question posée au métier | Ce que ça impose techniquement |
|---|---|---|
| **RPO** (*Recovery Point Objective*, en français PDMA : perte de données maximale admissible) | Combien d'heures de travail je peux **perdre** ? | La **fréquence** des sauvegardes (RPO 24 h → 1 sauvegarde/nuit ; RPO 15 min → réplication) |
| **RTO** (*Recovery Time Objective*, DMIA : durée maximale d'interruption admissible) | Combien de temps je peux rester **à l'arrêt** ? | La **technique de reprise** : restaurer depuis le hors site (lent), depuis un PBS local (moyen), basculer sur une réplique (rapide) |
| **BIA** (*Business Impact Analysis*, analyse d'impact) | Que coûte une heure d'arrêt de chaque service ? | Le **classement** des services par criticité, donc où mettre le budget |

```
 dernière sauvegarde        SINISTRE                       service rétabli
        |------- RPO ----------|------------ RTO ----------------|
        données perdues             temps d'arrêt
```

## Classer les services par criticité

On ne protège pas tout pareil : c'est ce qui rend le plan **finançable**.

| Niveau | Exemple PME | RPO visé | RTO visé | Solution type |
|---|---|---|---|---|
| **Critique** | Annuaire `srv-dc01`, ERP, messagerie | ≤ 1 h | ≤ 4 h | 2 contrôleurs de domaine, réplication, sauvegarde horaire |
| **Important** | Serveur de fichiers `srv-files01` | 24 h | 1 jour | Sauvegarde nocturne PBS + copie hors site |
| **Secondaire** | Intranet, outils internes | 24 h à 1 semaine | Plusieurs jours | Sauvegarde nocturne, restauration manuelle |

## À quoi ça sert concrètement

- **Justifier un budget** : « une heure d'arrêt coûte X €, la redondance coûte Y € par an ».
- **Choisir** entre simple sauvegarde, réplication ou cluster, service par service.
- **Savoir quoi restaurer en premier** le jour J (souvent : réseau → annuaire/DNS → fichiers → applications).
- Répondre à une **obligation** : assurances, clients, RGPD (disponibilité des données personnelles), NIS 2 pour certaines entités, et **HDS** si l'entreprise externalise des données de santé (y compris leurs sauvegardes).

!!! warning "Pièges fréquents"
    - **Fixer le RPO/RTO soi-même** : c'est au **métier** de dire ce qu'il accepte de perdre ; l'informaticien chiffre ce que ça coûte.
    - **Oublier les dépendances** : restaurer l'ERP en 1 h ne sert à rien si l'AD et le DNS mettent 1 jour.
    - **Calculer le RTO sans le temps humain** : détecter, décider, trouver le matériel, transférer depuis le hors site… la restauration seule n'est qu'une partie.
    - **Un plan jamais testé** : un PRA non exercé est une hypothèse. On le teste au moins une fois par an.
    - **Plan stocké sur le serveur sinistré** : la procédure doit exister hors ligne (papier, autre site).
    - **Réplication = sauvegarde ?** Non : une suppression ou un ransomware est répliqué instantanément. Il faut les deux.

## Pour aller plus loin

- 🛠️ **[Estimer son plan de sauvegarde PRA/PCA](tuto-plan-sauvegarde-pra.md)** : la méthode pas à pas, avec calculs de volumétrie et de temps de restauration
- 🧮 [Calculateur PRA](calculateur-pra.md) et [calculateur PCA](calculateur-pca.md)
- 🧠 [Les sauvegardes et la règle 3-2-1](concept-sauvegardes.md)
- 🛠️ [Sauvegarder et restaurer ses VM avec Proxmox](tuto-proxmox-backup.md)
- 🧠 [La répartition de charge](../systeme/concept-repartition-charge.md) : une brique de continuité

??? quote "Sources"
    - [NIST SP 800-34 Rev. 1 : Contingency Planning Guide for Federal Information Systems](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) (définitions BIA, RPO, RTO, MTD)
    - [ANSSI / SGDSN : Guide pour réaliser un plan de continuité d'activité](https://www.sgdsn.gouv.fr/publications/guide-pour-realiser-un-plan-de-continuite-dactivite)
    - [ISO 22301 : Systèmes de management de la continuité d'activité](https://www.iso.org/fr/standard/75106.html) (norme payante, résumé public)
    - [CISA : Data Backup Options (PDF)](https://www.cisa.gov/sites/default/files/publications/data_backup_options.pdf)
