# Personnages à personnaliser : consignes pour Blender

Niveau visé : celui de `maitre.glb`. Kylian veut un vrai créateur de personnage : visage, yeux, bouche, cicatrices, cheveux, barbe, tenue.
Le jeu fait le menu, les couleurs, le mélange des pièces et l'animation. Blender fait les formes et les textures.

## 1. Règle qui commande tout le reste

Les repères sont dans `reperes/` (sans compression, importables dans Blender) :
- homme (`h`) : `corps-tunique.glb`, `corps-gilet.glb`, `tete-chauve.glb`, `tete-soldat.glb`
- femme (`f`) : `corps-robe.glb`, `tete-femme.glb`, `tete-dame.glb`

Ce sont des Microsoft Rocketbox (licence MIT), déjà dans la pose de repos et en mètres, pieds à y = 0, visage vers +Z.
**Chaque pièce est livrée dans cette même position, à sa place sur le corps.** Ne pas recentrer, ne pas tourner, ne pas changer la pose. Appliquer toutes les transformations.

Le jeu recalcule lui-même la liaison au squelette. Il lui faut seulement des groupes de sommets portant les noms exacts des os (`Bip01 Head`, `Bip01 Neck`, `Bip01 MJaw`, `Bip01 L Hand`…), 4 influences au plus, poids normalisés. L'orientation des os à l'export n'a pas d'importance.

Format : .glb, Y vers le haut, textures webp (`EXT_texture_webp`), sans Draco ni meshopt. Couleur, normale, rugosité ; pas d'autre carte.

## 2. Têtes de base : `base-h.glb` et `base-f.glb`

Une tête sans cheveux, sans barbe, sans sourcils, sans maquillage, avec le cou. Expression neutre, peau claire et régulière.
- Le bas du cou doit tomber exactement au même endroit que sur les têtes repères, pour raccorder avec les corps.
- Les deux têtes ont, si possible, **les mêmes UV**, pour partager les calques. Sinon, livrer les calques en deux versions (`-h`, `-f`).
- 7 000 triangles au plus, texture 1024, 900 Ko au plus.

Matériaux, avec ces noms exacts :
- `peau` : la peau, sans reflet ni ombre peinte. Le jeu multiplie la couleur, donc donner une peau claire neutre.
- `iris` : l'iris seul, en **gris clair** avec ses détails, le jeu le teinte. La pupille reste noire.
- `oeil` : blanc de l'œil et reflet. `bouche` : dents, langue, intérieur. `cils` : cils, en transparence découpée.

Les yeux sont liés à `Bip01 LEye` et `Bip01 REye`, chacun centré sur son os.

### Clés de forme d'expression (mêmes noms que les repères)
`AA_VI_01_PP`, `AA_VI_02_FF`, `AA_VI_10_aa`, `AA_VI_11_E`, `AA_VI_12_I`, `AA_VI_13_O`, `AA_VI_14_U`, `AK_01_BrowDownLeft`, `AK_02_BrowDownRight`, `AK_03_BrowInnerUp`, `AK_09_EyeBlinkLeft`, `AK_10_EyeBlinkRight`, `AK_44_MouthSmileLeft`, `AK_45_MouthSmileRight`

### Clés de forme du visage
Le jeu les règle de -1 à 1 : la forme doit rester belle dans les deux sens. Ne pas bouger le crâne au-dessus du front, l'arrière de la tête ni le bas du cou, sinon les coiffures ne tombent plus juste.

| Clé | Effet à 1 |
|---|---|
| `V_visage_large` | visage plus large |
| `V_machoire` | mâchoire plus carrée |
| `V_menton` | menton plus long et avancé |
| `V_joues` | joues plus pleines (à -1 : creuses) |
| `V_pommettes` | pommettes plus hautes et marquées |
| `V_yeux_taille` | yeux plus grands |
| `V_yeux_ecart` | yeux plus écartés |
| `V_yeux_incline` | coin extérieur plus haut |
| `V_arcade` | arcade plus marquée |
| `V_nez_large`, `V_nez_long`, `V_nez_bosse` | nez plus large, plus long, busqué |
| `V_bouche_large`, `V_levres` | bouche plus large, lèvres plus charnues |
| `V_oreilles` | oreilles en pointe (elfe). De 0 à 1 seulement |
| `V_age` | traits tombants, creux. De 0 à 1 seulement |

## 3. Calques de peau : `calques/*.webp`

Images 1024 × 1024 **transparentes**, dans les UV de la peau, 80 Ko au plus. Le jeu les pose sur la peau.
- Sourcils, **en blanc**, teintés par le jeu : `sourcils-fins`, `sourcils-epais`, `sourcils-droits`, `sourcils-arques`, `sourcils-broussailleux`
- Barbe rase, en blanc : `barbe-rase`
- Cicatrices, en couleur : `cicatrice-oeil` (verticale sur l'œil), `cicatrice-joue`, `cicatrice-levre`, `cicatrice-nez`, `cicatrice-griffes` (trois griffures), `cicatrice-brulure`
- Marques, en couleur : `taches-rousseur`, `rides`, `grain-beaute`
- Peintures, en blanc : `peinture-bandeau`, `peinture-traits`, `peinture-runes`, `maquillage-yeux`, `rouge-levres`

## 4. Cheveux : `cheveux/<nom>.glb`

`rase`, `court`, `ondule`, `mi-long`, `long`, `queue`, `chignon`, `tresses`, `tresse-longue`, `boucle`, `crete`, `degarni`

- Deux objets dans chaque fichier : `h` (posé sur `base-h`) et `f` (posé sur `base-f`).
- Matériau `cheveux`, texture en **gris clair**, mèches en cartes à transparence découpée, double face. Le jeu donne la couleur.
- Tout suit `Bip01 Head`. Les mèches sous les épaules peuvent suivre `Bip01 Neck` et `Bip01 Spine2`.
- Pour les coiffes : mettre ce qui dépasse au-dessus du front dans une partie à part, `h-haut` et `f-haut`. Le jeu la cache sous un chapeau ou un casque.
- 6 000 triangles par version, texture 512, 350 Ko au plus.

## 5. Barbes : `barbes/<nom>.glb`

`moustache`, `bouc`, `courte`, `longue`, `tressee`

- Un seul objet `h`. Matériau `cheveux`, gris clair, comme les coiffures.
- **Mêmes clés de forme que `base-h`** (expressions et `V_`), transférées depuis la peau, pour que la barbe suive les lèvres et le menton.
- 2 500 triangles, 250 Ko au plus.

## 6. Tenues : `tenues/<nom>-h.glb` et `tenues/<nom>-f.glb`

`aventurier` (tunique, ceinture, sacoche), `guerrier` (plastron, épaulières), `mage` (longue robe brodée), `rodeur` (cuir et cape), `noble` (pourpoint brodé), `barde` (chemise ample, gilet), `pretre` (bure et médaillon), `pirate` (manteau long)

- Corps entier habillé, **mains comprises, sans la tête**. Le raccord du cou est celui des corps repères.
- Suit tout le squelette. Les persos sont **assis** pendant la partie, avec les avant-bras vers la table : vérifier hanches, genoux, coudes et épaules à 90°. Une jupe ou une robe doit suivre les cuisses.
- Supprimer la peau cachée sous le tissu.
- Matériaux : `peau` (mains, cou), `tissu1` (couleur principale, texture gris clair teintée par le jeu), `tissu2` (seconde couleur, gris clair), `cuir`, `metal` (couleurs finales).
- 10 000 triangles, texture 1024, 700 Ko au plus.

## 7. Coiffes et accessoires : `accessoires/<nom>.glb`

Coiffes : `capuche`, `chapeau`, `casque`, `couronne`, `bandana`, `diademe`. Accessoires : `lunettes`, `cache-oeil`, `boucles`, `masque`.

- Objets `h` et `f`, rigides, suivent `Bip01 Head`. La capuche peut suivre `Bip01 Neck` et `Bip01 Spine2`.
- `tissu1` pour les parties teintées, `cuir` et `metal` sinon. 3 000 triangles, 250 Ko au plus.

## 8. Budget

Jusqu'à 8 joueurs à l'écran, et la carte graphique de Kylian (6 Go) fait aussi tourner l'IA. Un perso complet doit rester **sous 25 000 triangles**. Fusionner les morceaux d'un même matériau.

## 9. Ordre de livraison

Tout va dans `/mnt/project-files/personnages/`. Prévenir à chaque lot, je l'intègre et je le mets en ligne sans attendre la suite.

1. **Essai** : `base-h.glb`, `cheveux/court.glb`, `barbes/courte.glb`, `calques/sourcils-epais.webp`, `calques/cicatrice-oeil.webp`. J'essaie ce lot dans le jeu avant que le reste soit modelé.
2. `base-f.glb`, le reste des calques.
3. Les autres coiffures et barbes.
4. Tenues, en commençant par `aventurier` et `guerrier`.
5. Coiffes et accessoires.

Ajouter un rendu de face et de trois quarts pour chaque tête. Noter la source et la licence de tout ce qui n'est pas modelé sur place : le dépôt est public, donc seulement du CC0, du MIT ou équivalent.
