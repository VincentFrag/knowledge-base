---
icon: material/wrench-outline
title: Créer un RAID avec mdadm, ZFS et les Espaces de stockage
tags: [systeme, intermediaire, tuto, stockage, raid, zfs, proxmox, linux, windows]
---

# 🛠️ Créer un RAID avec mdadm, ZFS et les Espaces de stockage

!!! abstract "Objectif"
    Monter un **RAID 5** de 3 disques sur une VM de test, le formater, le monter au démarrage, **simuler la panne d'un disque** et le reconstruire. Même exercice avec ZFS (RAIDZ1) et avec les Espaces de stockage de Windows Server.

**Niveau** : 🟡 Intermédiaire · **Durée** : 45 min

**Prérequis**

- Avoir lu [Le RAID](concept-raid.md)
- Une VM Debian (ex. `srv-files01`, `10.0.0.20`) ou Windows Server sur `pve01`, et un accès `sudo` / administrateur
- Avoir choisi son niveau avec l'[outil de choix du RAID](calculateur-raid.md)

!!! danger "Données"
    Créer un RAID **efface** les disques utilisés. Faire l'exercice sur des disques virtuels vides, jamais sur des disques qui contiennent quelque chose.

## Étape 1 : ajouter 3 disques virtuels à la VM

Sur `pve01`, dans l'interface : VM → **Matériel** → **Ajouter** → **Disque dur**, 3 fois, 8 Go chacun. Ou en ligne de commande (remplacer `<VMID>` par l'ID de la VM) :

```bash
qm set <VMID> --scsi1 local-lvm:8 --scsi2 local-lvm:8 --scsi3 local-lvm:8
```

Dans la VM, vérifier qu'ils apparaissent vides :

```bash
lsblk -o NAME,SIZE,TYPE,MOUNTPOINT
```

| Ce que tu vois | Ce que ça veut dire | Action |
|---|---|---|
| `sdb`, `sdc`, `sdd` de 8G sans partition | Les disques sont prêts | Continuer |
| Rien de nouveau | La VM n'a pas vu l'ajout à chaud | Redémarrer la VM |
| Un disque a une partition ou un point de montage | Ce n'est pas un disque neuf | **Ne pas l'utiliser** |

## Étape 2 : créer le RAID

=== "Linux (mdadm)"

    ```bash
    sudo apt install -y mdadm
    sudo mdadm --create /dev/md0 --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd
    cat /proc/mdstat                    # suivre la synchronisation initiale
    ```

    Formater, monter et rendre la grappe persistante :

    ```bash
    sudo mkfs.ext4 /dev/md0
    sudo mkdir -p /srv/raid
    sudo mdadm --detail --scan | sudo tee -a /etc/mdadm/mdadm.conf
    sudo update-initramfs -u
    echo "UUID=$(sudo blkid -s UUID -o value /dev/md0) /srv/raid ext4 defaults,nofail 0 2" | sudo tee -a /etc/fstab
    sudo mount -a && df -h /srv/raid
    ```

=== "Proxmox (ZFS)"

    Directement sur `pve01`, avec des disques physiques vides (ou dans une VM Debian avec `zfsutils-linux`). Toujours désigner les disques par leur identifiant stable :

    ```bash
    ls -l /dev/disk/by-id/ | grep -v part
    zpool create -o ashift=12 tank raidz1 \
      /dev/disk/by-id/<disque1> /dev/disk/by-id/<disque2> /dev/disk/by-id/<disque3>
    zpool status tank
    zfs create tank/donnees
    pvesm add zfspool tank-vm --pool tank --content images,rootdir   # stockage VM pour Proxmox
    ```

    Variante dans l'interface : **pve01** → **Disques** → **ZFS** → **Créer : ZFS**, niveau RAID **RAIDZ**.

=== "Windows Server (PowerShell)"

    ```powershell
    Get-PhysicalDisk -CanPool $true
    New-StoragePool -FriendlyName "Pool1" -StorageSubSystemFriendlyName "Windows Storage*" `
      -PhysicalDisks (Get-PhysicalDisk -CanPool $true)
    New-VirtualDisk -StoragePoolFriendlyName "Pool1" -FriendlyName "Donnees" `
      -ResiliencySettingName Parity -ProvisioningType Fixed -UseMaximumSize
    Get-VirtualDisk -FriendlyName "Donnees" | Get-Disk | Initialize-Disk -PassThru |
      New-Partition -AssignDriveLetter -UseMaximumSize | Format-Volume -FileSystem NTFS -NewFileSystemLabel "Donnees"
    ```

    `Parity` ≈ RAID 5, `Mirror` ≈ RAID 1 (ou RAID 10 avec 4 disques). Interface : **Gestionnaire de serveur** → **Services de fichiers et de stockage** → **Pools de stockage**.

## Étape 3 : vérifier l'état

=== "Linux (mdadm)"

    ```bash
    sudo mdadm --detail /dev/md0
    ```

=== "Proxmox (ZFS)"

    ```bash
    zpool status tank
    zpool list tank
    ```

=== "Windows Server (PowerShell)"

    ```powershell
    Get-VirtualDisk | Select-Object FriendlyName, ResiliencySettingName, HealthStatus, OperationalStatus, Size
    ```

| Ce que tu vois | Ce que ça veut dire | Action |
|---|---|---|
| `State : clean` / `ONLINE` / `Healthy` | Tout va bien | Rien |
| `resyncing`, `recovering` + pourcentage | Synchronisation ou reconstruction en cours | Attendre, la grappe est utilisable |
| `degraded` / `DEGRADED` / `Warning` | Un disque manque : plus de tolérance | Remplacer le disque **au plus vite** |
| `FAULTED`, `inactive`, `Unhealthy` | Plus de pannes que tolérées | Arrêter, ne rien écrire, restaurer depuis la sauvegarde |

## Étape 4 : simuler une panne et reconstruire

=== "Linux (mdadm)"

    ```bash
    sudo mdadm /dev/md0 --fail /dev/sdc --remove /dev/sdc   # le disque « meurt »
    cat /proc/mdstat                                         # [3/2] [U_U] : dégradé
    sudo mdadm /dev/md0 --add /dev/sdc                       # « nouveau » disque
    watch cat /proc/mdstat                                   # suivre la reconstruction
    ```

=== "Proxmox (ZFS)"

    ```bash
    zpool offline tank /dev/disk/by-id/<disque2>
    zpool status tank                                        # DEGRADED
    zpool replace tank /dev/disk/by-id/<disque2> /dev/disk/by-id/<disque-neuf>
    zpool status tank                                        # resilver in progress
    ```

=== "Windows Server (PowerShell)"

    Retirer un disque de la VM dans Proxmox (VM arrêtée), redémarrer, ajouter un disque neuf, puis :

    ```powershell
    Add-PhysicalDisk -StoragePoolFriendlyName "Pool1" -PhysicalDisks (Get-PhysicalDisk -CanPool $true)
    Get-PhysicalDisk | Where-Object OperationalStatus -ne "OK" | ForEach-Object {
      Set-PhysicalDisk -UniqueId $_.UniqueId -Usage Retired
      Remove-PhysicalDisk -StoragePoolFriendlyName "Pool1" -PhysicalDisks $_ -Confirm:$false }
    Repair-VirtualDisk -FriendlyName "Donnees"
    Get-StorageJob
    ```

Pendant la reconstruction, vérifier que les fichiers de `/srv/raid` (ou du lecteur) restent lisibles : c'est tout l'intérêt du RAID.

## Étape 5 : être alerté

Un RAID dégradé que personne ne voit ne sert à rien.

=== "Linux (mdadm)"

    Dans `/etc/mdadm/mdadm.conf`, ligne `MAILADDR admin@lab.local` (nécessite un relais mail), puis test :

    ```bash
    sudo mdadm --monitor --scan --test --oneshot
    ```

=== "Proxmox (ZFS)"

    Le démon **ZED** (`zfs-zed`) envoie un mail à l'adresse de `root` (Proxmox : **Centre de données** → **Notifications**). Planifier aussi un `zpool scrub tank` mensuel (Debian/Proxmox le font déjà par défaut).

=== "Windows Server (PowerShell)"

    Superviser `Get-VirtualDisk` / `Get-PhysicalDisk` (état `HealthStatus`) depuis la supervision, ou une tâche planifiée qui envoie une alerte.

Puis ajouter l'état RAID à la [supervision](../transverse/concept-supervision.md) (Zabbix et Centreon ont des modèles mdadm / ZFS).

## Vérification finale

- [ ] La grappe est `clean` / `ONLINE` / `Healthy`
- [ ] Elle est montée automatiquement après un redémarrage
- [ ] La panne simulée a été reconstruite sans perdre de fichiers
- [ ] Une alerte arrive quand la grappe est dégradée
- [ ] Les données sont **aussi** sauvegardées ailleurs ([règle 3-2-1](../transverse/concept-sauvegardes.md))

## Dépannage courant

| Symptôme | Cause probable | Solution |
|---|---|---|
| Après redémarrage, `/dev/md127` au lieu de `/dev/md0` | `mdadm.conf` pas à jour dans l'initramfs | Refaire `mdadm --detail --scan`, nettoyer les doublons, `update-initramfs -u` |
| La VM démarre en mode secours | Ligne fstab invalide, grappe absente | Option `nofail`, vérifier l'UUID avec `blkid` |
| `mdadm: cannot open /dev/sdX: Device or resource busy` | Le disque est monté ou déjà dans une grappe | `umount`, `mdadm --zero-superblock /dev/sdX` (efface la signature) |
| `zpool create` refuse : *contains a filesystem* | Ancienne signature sur le disque | Vérifier que c'est le bon disque, puis `wipefs -a /dev/sdX` |
| Reconstruction très lente | Limite de vitesse du noyau, charge | `sysctl dev.raid.speed_limit_min=50000` (temporaire) |
| `Get-PhysicalDisk -CanPool` ne renvoie rien | Disques déjà partitionnés | `Clear-Disk -Number <n> -RemoveData` sur le bon disque |

## Pour aller plus loin

- 🧠 [Le RAID](concept-raid.md)
- 🧮 [Outil : quel niveau de RAID choisir ?](calculateur-raid.md)
- 🛠️ [Sauvegarder et restaurer ses VM avec Proxmox](../transverse/tuto-proxmox-backup.md)

??? quote "Sources"
    - [mdadm(8), page de manuel](https://man7.org/linux/man-pages/man8/mdadm.8.html) et [Linux kernel : RAID arrays](https://docs.kernel.org/admin-guide/md.html)
    - [Debian Wiki : SoftwareRAID](https://wiki.debian.org/SoftwareRAID)
    - [OpenZFS : zpool-create(8)](https://openzfs.github.io/openzfs-docs/man/master/8/zpool-create.8.html), [zpool-replace(8)](https://openzfs.github.io/openzfs-docs/man/master/8/zpool-replace.8.html)
    - [Proxmox VE : ZFS on Linux](https://pve.proxmox.com/wiki/ZFS_on_Linux) et [qm(1)](https://pve.proxmox.com/pve-docs/qm.1.html)
    - [Microsoft : déployer les Espaces de stockage sur un serveur autonome](https://learn.microsoft.com/fr-fr/windows-server/storage/storage-spaces/deploy-standalone-storage-spaces)
    - [Microsoft : New-VirtualDisk](https://learn.microsoft.com/en-us/powershell/module/storage/new-virtualdisk), [Repair-VirtualDisk](https://learn.microsoft.com/en-us/powershell/module/storage/repair-virtualdisk)
