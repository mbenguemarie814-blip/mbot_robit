# Néo — Jardin & Poubelle intelligents

L'app des élèves (CE2 au CM2) pour le projet Néo, construite à partir des
maquettes de `app/app-neo-maquette/` et du guide « Néo – Tous nos projets Scratch ».

## Lancer

```bash
cd app/neo
bun install
bun run dev        # http://localhost:5180 (aussi visible des tablettes du même WiFi)
bun run build      # version à publier, dans dist/
```

Navigateur conseillé : Chrome ou Edge (obligatoire pour le Bluetooth et l'USB).

## Les écrans

| Tuile | Ce qu'elle fait |
| --- | --- |
| Commencer | Néo se présente, l'équipe donne son nom |
| Connecter | Relie le vrai robot en Bluetooth, WiFi (`192.168.4.1` ou `robotik-esp32.local`, port 81) ou USB |
| Contrôler | Croix directionnelle (appui long), STOP, vitesse, LED, danse, distance |
| Coder | Éditeur de blocs façon Scratch : palette, zone de code, scène, sprites |
| Apprendre | Chemin des 12 séances, avec les deux projets de chaque séance |
| Mes projets | Les projets des séances 2 à 4, les projets libres, filtres Jardin / Poubelle |

L'icône « personne » en haut de l'accueil ouvre « Mon équipe » : nom, **mode
enseignant** (choisir la séance du jour, charger les corrections dans Coder),
effacer les projets de l'appareil.

## L'éditeur « Coder »

- Les blocs portent les noms exacts du guide (« quand le drapeau vert est
  cliqué », « basculer sur le costume », « distance de pointeur de souris »…).
- Glisser-déposer à la souris **et au doigt**. Sur tablette, toucher un bloc
  de la palette l'ajoute au bout du programme. Toucher un script le lance une fois.
- Remettre un bloc dans la palette le supprime.
- Famille **Robot** : `robot : avancer pendant 1 secondes`, stop, vitesse, LED,
  danser, distance… Ces blocs pilotent le vrai robot connecté.
- Les projets sont enregistrés dans le navigateur (localStorage), rien ne part sur internet.

## Les projets des séances

`src/data/projects.ts` reprend les 6 projets du guide, avec les dessins et
positions des fichiers Scratch de `néo/` :

| Séance | Jardin | Poubelle |
| --- | --- | --- |
| 2 | La plante qui a soif | Le jeu du tri |
| 3 | Le capteur d'humidité | La poubelle qui s'ouvre toute seule |
| 4 | Le circuit de la pompe | L'œil, le cerveau et le moteur |

Chaque projet existe en **kit** (dessins, sans code, pour les élèves) et en
**correction** (bouton « Correction » en mode enseignant).

## Organisation du code

```
src/
  coder/         modèle des blocs, catalogue, moteur d'exécution, scène, glisser-déposer
  data/          projets des séances et parcours des 12 séances
  lib/robot*     connexion au robot (copie de robot-pilot : Bluetooth / WiFi / USB, détection)
  pages/         un fichier par écran
public/assets/   Néo, costumes (SVG des projets Scratch), décors, vignettes
```

La connexion au robot (`src/lib/robot-connection.ts`, `src/lib/robot/`) est
une copie de celle de `robot-pilot` : même protocole, même signal de vie `PING`.
