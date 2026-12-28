# La table de JDR

Un jeu de rôle en ligne autour d'une table en 3D, avec une IA maître du jeu.

**Jouer : https://minazuni.github.io/JDR/**

## Jouer

1. Le meneur ouvre la page, choisit une aventure et clique sur **Inviter** pour copier le lien.
2. Les joueurs ouvrent ce lien. Ils n'ont besoin d'aucun compte.
3. Le meneur garde sa page ouverte pendant la partie : c'est son navigateur qui enregistre tout.

## Le maître du jeu

Le jeu utilise l'IA installée sur le PC du meneur avec [Ollama](https://ollama.com/download). Il trouve le modèle tout seul à l'ouverture, et rien n'est payant à l'usage.

Sans Ollama, le meneur peut choisir dans **Menu**, puis **Réglages de l’IA**, de passer par son propre Claude, en copiant-collant à chaque tour.

Pour Ollama, il faut autoriser l'adresse de la page dans la variable d'environnement `OLLAMA_ORIGINS`, puis relancer Ollama. Le premier tour est long, car le modèle se charge. Dans ce mode, le jeu décide lui-même des jets de dés et tient le résumé de la campagne.

## Autour de la table

- Vue à la première personne, à la troisième ou d'ensemble. Tourner la tête se voit chez les autres joueurs.
- Le chat vocal relie directement les joueurs. Rien n'est enregistré ni envoyé à l'IA.
- Le récit est lu par une voix française naturelle, calculée sur l'appareil de chaque joueur : Aldric (Pocket TTS, 350 Mo la première fois) sur un ordinateur assez puissant, sinon Pierre (Piper, 39 Mo).
- Deux décors au choix dans **Menu** : réaliste (environ 20 Mo la première fois) ou dessiné, plus léger. Les téléphones ont le décor dessiné au départ.

## Bon à savoir

- Les navigateurs se relient directement (WebRTC). Le serveur public gratuit de PeerJS sert seulement à les mettre en contact. Certains réseaux d'entreprise ou d'école bloquent cette liaison.
- La partie est stockée dans le navigateur du meneur. Le bouton **Sauvegarde** en télécharge une copie.

## Modifier le jeu

Le code est dans `source/`. `python3 source/construire.py` met à jour `docs/`, le dossier que GitHub Pages publie.

Bibliothèques incluses : three.js et PeerJS, sous licence MIT (textes dans `docs/`). La voix a ses propres licences, dans `docs/voix/LICENCES.txt` et `docs/aldric/LICENCES.txt`. Le décor réaliste utilise Microsoft Rocketbox (MIT) et Poly Haven (CC0) : voir `docs/reel/LICENCES.txt`.
