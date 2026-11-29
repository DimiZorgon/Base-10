# Cahier des charges complet — Arithmo TD (Jeu éducatif Web Tower Defense)

Tu es un ingénieur full-stack et game designer senior. Construis de bout en bout une application web complète, jouable, polie et prête pour la production nommée **Arithmo TD** : un Tower Defense éducatif mêlant l'esprit de **TuxMath** (résolution manuelle au pavé numérique), **Bloons TD 6** (placement libre, ciblage, XP de tours, arbres d'évolution, bac à sable, billes à couches) et **Kingdom Rush** (campagne par niveaux de difficulté et progression visuelle).

---

## 1. Stack technique & Architecture (modèle Labo-118)

- **Stack** : Vite + React 19 + TypeScript strict + Tailwind CSS + Zustand (avec middleware `persist`) + Lucide React.
- **Rendu de jeu** : HTML5 Canvas 2D haute densité (`devicePixelRatio`) intégré dans React, piloté par une boucle `requestAnimationFrame` avec delta-time fixe/borné et support des vitesses `1x` / `2x` et pause.
- **Zéro dépendance externe cassable** : tous les décors, billes, tours et effets BD sont dessinés procéduralement sur Canvas 2D / SVG, et tous les effets sonores sont synthétisés via la **Web Audio API**.
- **Architecture stricte en 4 couches découplées** :
  1. `src/engine/` — **Moteur métier pur (aucune dépendance React)** :
     - `rational.ts` : classe/module de fractions exactes (`num`, `den` simplifiés par PGCD, gestion des entiers naturels $\mathbb{N}$, relatifs $\mathbb{Z}$ et rationnels $\mathbb{Q}$, parsing utilisateur tolérant `a/b`, `-a/b`, entiers).
     - `ast.ts` : représentation d'une expression mathématique sous forme d'AST (`ValueNode`, `BinaryNode` pour `+`, `-`, `*`, `/`, `^`, `UnaryNode` pour `sqrt`, `ParenNode`), formateur d'affichage propre (`×`, `÷`, exposants Unicode `²`/`³`, `√`), compteur de termes restants, évaluateur exact et fonction `reduceOneStep(ast, allowedOps)` qui ne réduit qu'un bloc valide correspondant aux opérations autorisées par la tour.
     - `generator.ts` : générateur paramétrique d'expressions selon le niveau d'étude (`primaire`, `college`, `lycee`), la classe d'ennemi et la numéro de vague (expressions volontairement très longues/complexes en fin de partie pour rendre les tours indispensables).
     - `simulation.ts` : moteur temps réel du Tower Defense (spawning des vagues, déplacement sur spline/polyligne, ciblage des tours, projectiles, réductions AST, dégâts sur la base, boss invocateurs, sorts actifs, calcul des statistiques de fin de partie).
     - `audio.ts` : synthétiseur Web Audio API (sons distincts par opération, pitch croissant sur les combos, impacts BD, victoire/défaite, toggle mute).
  2. `src/data/` — **Catalogues statiques & extensibles** :
     - `towers.ts` : définitions des 3 tours de base (`+`, `-`, `=`), leurs coûts, portées, cadences et leurs arbres de compétences (3 voies d'améliorations débloquées par XP de tour).
     - `enemies.ts` : archétypes de billes et comportements (Normal, Rapide, Tank, Diviseur, Boss).
     - `maps.ts` : organisé par chapitres/packs de 10 niveaux (`chapter1` = 10 niveaux V1 + `tutorial`) afin de pouvoir ajouter facilement des packs de 10 niveaux avec de nouveaux designs dans les versions futures.
     - `waves.ts` : générateur de vagues pour Tutoriel, Campagne, et courbe infinie pour le mode Arcade.
     - `i18n.ts` : dictionnaire complet **Français (`fr`)** et **Anglais (`en`)** pour 100 % de l'interface.
  3. `src/store/` — **État global & persistance locale** :
     - `useGameStore.ts` : sauvegarde 100 % locale (`localStorage`) contenant le profil joueur (niveau d'étude choisi, langue, audio), la progression par carte et par difficulté (médailles/complétion), l'XP accumulée par famille de tour et les nœuds d'arbre débloqués, le record Arcade Infini, ainsi que les fonctions **Export JSON / Import JSON** avec validation.
  4. `src/components/` — **UI React & Canvas** :
     - `App.tsx`, `MainMenu.tsx`, `CampaignMap.tsx`, `GameScreen.tsx`, `GameCanvas.tsx`, `Numpad.tsx`, `TowerDock.tsx`, `TowerInspector.tsx`, `TowerUpgradeTreeModal.tsx`, `SandboxPanel.tsx`, `EndGameModal.tsx`, `SettingsModal.tsx`.

---

## 2. Direction Artistique & Identité Visuelle (Style Labo-118)

- **Esthétique néo-rétro scolaire & bande dessinée** :
  - Palette claire et épurée (fond papier crème `#FAF7F0`, lignes de cahier, accents craie, bois de crayon, couleurs primaires franches).
  - Style BD/manga : contours noirs nets (`2px` à `3px`), ombres portées franches sans flou (`box-shadow: 3px 3px 0 #1E1E24`), boutons 3D tactiles qui s'enfoncent au clic.
  - Typographie expressive pour les titres et police monospace ultra-lisible pour les calculs mathématiques.
- **Représentation des ennemis — Billes de couleur à couches** :
  - Chaque ennemi est une **bille brillante à contour BD** contenant son expression mathématique en police très lisible (taille adaptative + cartouche si l'expression est longue).
  - **Code couleur dynamique basé sur le nombre de termes restants** (comme les couches de ballons dans *Bloons TD*) :
    - 1 terme (nombre final prêt à être validé) : **Bleu clair**
    - 2 termes : **Vert pomme**
    - 3 termes : **Jaune / Ambre**
    - 4 termes : **Orange**
    - 5+ termes : **Rouge / Magenta**
    - Boss : **Violet géant à couronne / aura**
  - Dès qu'une tour réduit une opération (ex. `3 + 5 × 6` -> `3 + 30`), la bille perd une couche, change instantanément de couleur (ici 3 termes -> 2 termes) avec une animation d'éclat et une onomatopée BD flottante (`×30!`, `BAM!`, `CRAC!`, `= !`).

---

## 3. Cœur du Gameplay & Règles Mathématiques

### 3.1. Réduction par les tours (Règles strictes)
- Une tour ne peut cibler et attaquer une bille **que si l'expression contient au moins un sous-bloc actuellement réductible correspondant à une opération que la tour maîtrise**.
  - Exemple : sur `3 + 5 × 6`, le bloc réductible est `5 × 6`. Une tour `-` ou `÷` ignore totalement cette bille. Une tour `×` l'attaque et transforme l'expression en `3 + 30`.
  - Une même tour peut frapper plusieurs fois la même bille (en respectant sa cadence de tir) tant qu'il reste un bloc compatible.
- **Parenthèses `( )`** : une tour dotée de la capacité Parenthèses réduit d'un seul coup un bloc parenthésé complet (ex. `(4 + 3 × 2)` -> `10`). Si aucune tour Parenthèses n'est présente, les tours classiques peuvent tout de même réduire les opérations à l'intérieur des parenthèses une par une, et les parenthèses autour d'un seul nombre disparaissent automatiquement.
- **Validation finale (`=`)** : lorsqu'il ne reste qu'un seul terme (bille bleue, ex. `33`), elle n'est détruite que si :
  - le joueur saisit `33` au pavé numérique, **OU**
  - elle passe à portée d'une **Tour Égalité (`=`)** qui la valide automatiquement.

### 3.2. Saisie joueur, Multi-kill & Combo
- Le joueur tape directement la réponse (clavier physique + pavé numérique sur PC, ou pavé tactile custom en bas d'écran sur mobile) puis valide (`Entrée` ou bouton `✓`).
- **Détection automatique & Multi-kill** : à la validation, le jeu vérifie la valeur finale de toutes les billes visibles à l'écran. **Toutes** les billes dont le résultat exact correspond à la réponse saisie sont détruites simultanément (effet multi-kill + gros feedback BD).
- **Erreur de saisie** : aucune perte de vie ; secousse visuelle + flash rouge du champ de saisie + **réinitialisation du multiplicateur de combo**.
- **Bonus manuel** : éliminer une bille manuellement rapporte **1.5× plus de monnaie** (Crayons / Pièces) qu'une élimination par tour, augmenté par le multiplicateur de combo (jusqu'à un palier clair, ex. `×2.0`).

### 3.3. Classes d'ennemis & Boss
- **Bille Standard** : vitesse et complexité équilibrées.
- **Bille Rapide** : vitesse élevée, calcul court (1 à 2 opérations), met la pression sur le calcul mental.
- **Bille Tank** : lente mais porte une longue expression multi-étapes (4 à 7+ termes).
- **Bille Diviseur (Splitter)** : porte un halo/motif distinct ; lorsqu'elle est éliminée, elle se scinde en **2 petites billes** plus simples qui avancent sur le chemin (sauf si neutralisée par une amélioration dédiée de la tour `÷`).
- **Boss (fin de niveau / paliers Arcade)** : immense bille très lente portant une expression complexe à plusieurs étapes. Tant que son calcul n'est pas entièrement cassé, **le Boss invoque régulièrement des billes sbires** devant lui sur le chemin.
- **Dégâts sur la base** : lorsqu'une bille atteint la fin du chemin, elle retire un nombre de points de vie **égal au nombre de termes restants** dans son calcul (ex. un nombre final = `-1 PV`, un calcul à 4 termes = `-4 PV`).

---

## 4. Tours, Ciblage, XP & Arbres d'évolution (Modèle Bloons TD 6)

- **Placement libre** : les tours se placent librement n'importe où sur le plateau hors du chemin et des obstacles décoratifs (avec aperçu de portée et validation vert/rouge avant pose).
- **Modes de ciblage** (réglables par tour dans l'inspecteur) : **Premier** (plus proche de la sortie), **Dernier**, **Plus fort** (plus grand nombre de termes).
- **Système d'XP de tours** : chaque tour qui réduit des opérations gagne de l'XP persistante pour sa famille. Entre les parties (ou dans l'écran "Arbre de Tours"), le joueur dépense cette XP pour débloquer définitivement les paliers supérieurs des 3 voies d'amélioration. En partie, il achète les améliorations débloquées avec sa monnaie (règle BTD6 : possibilité de monter une voie principale jusqu'au palier 4-5 et une voie secondaire jusqu'au palier 2).
- **Les 3 tours de base (seules disponibles au début)** :
  1. **Tour Addition (`+`)** — *Coût modéré, couleur vert/crayon*
     - **Voie A (Cadence & Portée)** : Vitesse+ -> Portée+ -> Double tir (2 billes) -> Rafale (`+` réduit 2 additions sur la même cible) -> Maître de la Somme.
     - **Voie B (Évolution Multiplication `×`)** : Débloque `×` -> Hybridation active (`+` ET `×`) -> Cadence `×` accrue -> Double réduction hybride -> Usine à Produits.
     - **Voie C (Évolution Puissance `xⁿ` & Parenthèses `( )`)** : Débloque `x²`/`xⁿ` -> Débloque compression `( )` -> Aura de vitesse aux tours voisines -> Bonus de dégâts/réduction sur Boss -> Super-Exposant.
  2. **Tour Soustraction (`-`)** — *Coût modéré, couleur bleu/stylo*
     - **Voie A (Contrôle & Portée)** : Portée+ -> Ralentissement à l'impact -> Multi-cible -> Perçage rapide des Tanks -> Maître de la Différence.
     - **Voie B (Évolution Division `÷`)** : Débloque `÷` -> Hybridation active (`-` ET `÷`) -> Neutralise la scission des billes Diviseurs -> Simplification rapide de fractions (Lycée) -> Maître des Quotients.
     - **Voie C (Évolution Racine `√` & Parenthèses `( )`)** : Débloque `√` -> Débloque compression `( )` -> Onde de choc (réduit en petite zone) -> Ralentissement renforcé sur Boss -> Radical Suprême.
  3. **Tour Égalité / Résolveur (`=`)** — *Coût élevé, couleur or/tampon rouge, arbre XP distinct*
     - Valide automatiquement les billes réduites à 1 seul terme (remplace la saisie manuelle).
     - **Voie A (Vitesse & Laser)** : Cadence+ -> Portée+ -> Double faisceau -> Validation quasi-instantanée -> Arbitre Absolu.
     - **Voie B (Économie & Combo)** : +20 % de pièces sur validation -> Maintient le combo -> +40 % pièces & XP bonus -> Multi-kill automatique (valide aussi les autres billes de même valeur à l'écran) -> Banque de Craie.
     - **Voie C (Résolution Avancée)** : Validation rapide des négatifs -> Validation instantanée des fractions -> Résolution d'urgence à 2 termes simples -> Coup de grâce sur Boss -> Théorème Ultime.

### Sorts actifs globaux (à temps de recharge)
1. **Blizzard / Gel Chrono** : fige ou ralentit drastiquement toutes les billes à l'écran pendant quelques secondes pour laisser le temps de calculer et placer des tours.
2. **Simplification Éclair** : un éclair de craie frappe toutes les billes visibles et réduit instantanément 1 bloc d'opération valide sur chacune d'elles.

---

## 5. Niveaux d'étude, Modes de jeu & Campagne

### 5.1. Paliers d'étude & Règle d'accès
Au lancement du profil (et modifiable dans les paramètres), le joueur choisit son niveau d'étude :
- **Primaire** : réponses strictement entières naturelles ($\mathbb{N} \ge 0$), opérations `+`, `-` (sans résultat négatif), `×` simples, `÷` exactes, `()` simples. Débloque uniquement la difficulté **Primaire** sur les cartes.
- **Collège** : entiers relatifs ($\mathbb{Z}$, positifs et négatifs), `+`, `-`, `×`, `÷` exactes, `()`, puissances simples (`²`, `³`) et racines carrées exactes (`√`). Débloque **Primaire + Collège** sur chaque carte.
- **Lycée** : rationnels ($\mathbb{Q}$, saisie de fractions exactes `a/b` et entiers relatifs), combinaisons avancées d'opérations, `()`, puissances, racines et fractions imbriquées. Débloque **Primaire + Collège + Lycée** sur chaque carte.

### 5.2. Les 4 Modes de jeu
1. **Tutoriel (1 carte guidée)** : bulles BD pas-à-pas expliquant la résolution manuelle, la pose d'une tour `+`, le ciblage, l'amélioration vers `×`, la tour `=` et l'usage d'un sort.
2. **Campagne V1 — Chapitre 1 (10 niveaux au design scolaire évolutif)** :
   - N1 : *Cahier Seyès* (tracé simple en S, grands carreaux)
   - N2 : *Tableau Noir* (craie & brosse, zigzag)
   - N3 : *Bureau d'Écolier* (règle, gomme, boucle centrale)
   - N4 : *Salle de Classe* (tables en rangs, virages serrés)
   - N5 : *Cour de Récré* (marelle, chemin croisé)
   - N6 : *Cantine* (carrelage damier, double entrée qui fusionne)
   - N7 : *CDI / Bibliothèque* (rayonnages de livres, long labyrinthe)
   - N8 : *Labo de Sciences* (paillasse, clin d'œil Labo-118, deux voies)
   - N9 : *Gymnase* (lignes de terrain, tracé rapide à grandes courbes)
   - N10 : *Salle d'Examen* (copie double, tracé court et tendu + Boss final)
   - Chaque niveau a une difficulté croissante, son propre design Canvas, et ses médailles par palier d'étude.
3. **Bac à sable (Sandbox)** : monnaie infinie, vies infinies, bouton de réinitialisation, et panneau façon *Bloons TD 6* permettant de faire apparaître à volonté n'importe quel type de bille (classe, nombre de termes, opérations, boss), régler l'espacement et tester des tours au niveau maximum.
4. **Arcade Infini** : sélection d'une carte débloquée, vagues sans fin avec montée continue de la vitesse, du débit et de la complexité des expressions, sauvegarde du meilleur score/vague.

### 5.3. Écran de fin de partie (Bilan façon BTD6)
Affiche clairement : victoire/défaite, vague atteinte, opérations résolues manuellement vs réduites par les tours, taux de précision, meilleur combo, **Tour MVP** (celle qui a réduit le plus d'opérations), XP gagnée par famille de tour, et boutons Rejouer / Carte suivante / Arbre de compétences.

---

## 6. Ergonomie Mobile-First & PC

- **Mobile-First (portrait & paysage)** :
  - Haut : barre HUD compacte (PV, Pièces, Vague, Combo, Vitesse `1x`/`2x`, Pause, Sorts).
  - Centre : Canvas tactile plein cadre (tap sur la carte pour poser une tour, tap sur une tour pour ouvrir son panneau d'amélioration/ciblage/vente).
  - Bas : **Pavé numérique custom intégré** (`0`–`9`, `-` actif en Collège/Lycée, `/` actif en Lycée, `⌫`, `✓` + affichage de la saisie en cours) et un bandeau compact pour sélectionner les 3 tours de base.
- **PC (Souris + Clavier simultané)** :
  - Écouteur clavier global en partie : les chiffres, le pavé numérique, `-`, `/`, `Backspace` et `Enter` fonctionnent en permanence sans jamais perdre le focus quand on clique à la souris sur les tours.
  - Raccourcis : `Espace` (Pause/Reprendre), `S` ou bouton dédié (`1x`/`2x`), `Q`/`W` (ou boutons) pour les 2 sorts.
- **Bilingue FR/EN & Sauvegarde** : sélecteur de langue instantané dans le menu/paramètres ; export et import de la sauvegarde locale au format JSON.

---

## 7. Consignes de réalisation et vérification

1. Génère l'architecture complète et proprement typée en TypeScript (zéro `any` non justifié, zéro erreur de compilation).
2. Commence par implémenter et vérifier le moteur mathématique (`rational.ts`, `ast.ts`, `generator.ts`) avec une batterie de tests unitaires (Vitest ou script de test) vérifiant : la simplification des fractions, le respect de PEMDAS lors de `reduceOneStep`, l'absence de résultats négatifs en Primaire et la validité exacte des résultats en Collège/Lycée.
3. Implémente ensuite le moteur de simulation, les 10 cartes + tutoriel + sandbox + arcade, les 3 arbres de tours avec XP, l'interface mobile-first, les effets BD et l'audio Web Audio.
4. Exécute `npm run build` (et les tests du moteur mathématique) et corrige toute erreur TypeScript ou Vite jusqu'à obtenir un build de production 100 % propre.