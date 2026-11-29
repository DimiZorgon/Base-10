# Plan d'architecture & implémentation — Arithmo TD (Base-10)

## 1. Vue d'ensemble & Stack technique

- **Dossier cible** : `Base-10/` (`Vite + React 19 + TypeScript strict`)
- **UI & Style** : `Tailwind CSS v4`, `Lucide React`, esthétique néo-rétro scolaire & bande dessinée
- **État & Persistance** : `Zustand` avec middleware `persist` (`localStorage`) + Export/Import JSON validé
- **Rendu & Audio** : HTML5 Canvas 2D haute densité (`devicePixelRatio`), grille logique `1000×600` responsive, Web Audio API procédurale (zéro asset externe)
- **Tests & Build** : `Vitest` pour le moteur mathématique et la simulation, `tsc --noEmit` + `npm run build`

---

## 2. Architecture en 4 couches découplées

### Couche 1 : `src/engine/` (Moteur métier pur, zéro import React)
- `rational.ts` :
  - Représentation exacte `{ num: bigint | number, den: number }` simplifiée par PGCD (`den > 0`).
  - Opérations exactes : `add`, `sub`, `mul`, `div` (garde division par zéro), `pow` (exposants entiers, résultat toujours dans $\mathbb{Q}$), `sqrt` (carrés parfaits exacts uniquement, entiers ou rationnels `√(a/b)`).
  - Parsing tolérant de la saisie joueur (`42`, `-7`, `3/4`, `-5/2`, espaces ignorés, fractions non réduites acceptées si mathématiquement égales).
  - Formatage propre et comparateur `equals(a, b)`.
- `ast.ts` :
  - Nœuds typés : `ValueNode`, `BinaryNode` (`+`, `-`, `*`, `/`, `^`), `UnaryNode` (`sqrt`), `ParenNode`.
  - `formatAst(node)` : rendu lisible (`×`, `÷`, exposants Unicode `²`/`³` ou `^n`, `√(...)`, suppression des parenthèses redondantes).
  - `countTerms(node)` : nombre de valeurs/termes restants (détermine la couche/couleur de la bille et les dégâts sur la base).
  - `evaluateAst(node)` : évaluation exacte en `Rational`.
  - `getReducibleNodes(node, allowedOps)` : détecte uniquement les sous-arbres **actuellement réductibles** selon PEMDAS et les capacités de la tour.
  - `reduceOneStep(node, allowedOps)` : réduit exactement **un** bloc valide :
    - Respect strict de la priorité des opérateurs (`()`, `^`/`√`, `×`/`÷`, `+`/`-`).
    - Une tour avec capacité `()` compresse un bloc parenthésé complet en une seule frappe (ex. `(4 + 3 × 2)` → `10`).
    - Sans capacité `()`, les tours réduisent les opérations *à l'intérieur* des parenthèses étape par étape ; toute parenthèse ne contenant plus qu'un `ValueNode` disparaît automatiquement.
- `generator.ts` :
  - Générateur paramétrique `(grade, enemyClass, waveNumber) -> ExprNode`.
  - **Primaire** ($\mathbb{N} \ge 0$) : `+`, `-` (sans jamais de sous-résultat ni résultat final négatif), `×` simples, `÷` exactes, `()` simples.
  - **Collège** ($\mathbb{Z}$) : relatifs positifs/négatifs, `+`, `-`, `×`, `÷` exactes, `()`, puissances entières simples (`²`, `³`), `√` carrés parfaits entiers.
  - **Lycée** ($\mathbb{Q}$) : rationnels `a/b`, fractions imbriquées, combinaisons multi-étapes, puissances entières, `√` carrés parfaits rationnels.
  - Longueur cible indexée sur `enemyClass` et `waveNumber` (1-2 termes pour Rapide, 4-7+ termes pour Tank/Boss et fin de partie).
- `simulation.ts` :
  - Boucle à delta-time fixe/borné (`1x`, `2x`, `Pause`).
  - État initial partie : `100 PV`, `250 Crayons` (hors Bac à sable : infini).
  - Déplacement des billes sur polyligne/spline (`0..1` progression), gestion des multi-entrées (ex. N6 Cantine, N8 Labo).
  - Ciblage des tours : `first` (plus proche sortie), `last`, `strong` (plus de termes restants). Filtrage strict : la tour ignore toute bille sans bloc compatible avec ses opérations actives.
  - Projectiles, impacts, animations d'éclat, onomatopées BD flottantes (`×30!`, `BAM!`, `CRAC!`, `=!`).
  - Saisie joueur : validation contre toutes les billes visibles -> **multi-kill** simultané sur correspondance exacte, bonus `1.5×` Crayons + multiplicateur de combo (jusqu'à `×2.0`). Erreur -> flash rouge + secousse + reset combo (zéro perte de PV).
  - Sorts actifs gratuits sur cooldown : **Blizzard** (`25s`, fige/ralentit toutes les billes) et **Simplification Éclair** (`20s`, réduit 1 bloc valide sur chaque bille visible).
  - Boss : très lent, invoque périodiquement des sbires devant lui tant qu'il a `> 1` terme.
  - Statistiques de fin de partie : vagues, kills manuels vs tours, précision, meilleur combo, Tour MVP, XP gagnée par famille.
- `audio.ts` :
  - Synthèse Web Audio API : sons distincts par opération (`+`, `-`, `×`, `÷`, `^`, `√`, `=`), pitch ascendant sur combo, impact BD, alerte fuite, victoire/défaite, toggle mute global.

### Couche 2 : `src/data/` (Catalogues statiques & extensibles)
- `towers.ts` :
  - 3 familles de base (`add` `+`, `sub` `-`, `eq` `=`), coûts, portées, cadences, couleurs BD.
  - Format strict **BTD6 5-2-0** : 3 voies (A, B, C) × 5 paliers par voie. Palier 1 débloqué par défaut ; paliers 2-5 débloqués par XP persistante. Verrouillage automatique de la 3e voie dès que 2 voies ont au moins 1 amélioration en partie.
  - **Tour Addition (`+`)** — Vert/crayon :
    - Voie A (Cadence & Portée) : Vitesse+ → Portée+ → Double tir (2 billes) → Rafale (`+` réduit 2 additions sur la même cible) → Maître de la Somme.
    - Voie B (Évolution Multiplication `×`) : Débloque `×` (permet de basculer/hybrider) → Hybridation active (`+` ET `×`) → Cadence `×` accrue → Double réduction hybride → Usine à Produits.
    - Voie C (Évolution Puissance `xⁿ` & `()`) : Débloque `x²`/`xⁿ` → Compression `()` → Aura vitesse tours voisines → Bonus dégâts Boss → Super-Exposant.
  - **Tour Soustraction (`-`)** — Bleu/stylo :
    - Voie A (Contrôle & Portée) : Portée+ → Ralentissement à l'impact → Multi-cible → Perçage rapide Tanks → Maître de la Différence.
    - Voie B (Évolution Division `÷`) : Débloque `÷` → Hybridation active (`-` ET `÷`) → Neutralise scission des Diviseurs → Simplification rapide fractions → Maître des Quotients.
    - Voie C (Évolution Racine `√` & `()`) : Débloque `√` → Compression `()` → Onde de choc (petite zone) → Ralentissement renforcé Boss → Radical Suprême.
  - **Tour Égalité (`=`)** — Or/tampon rouge :
    - Valide automatiquement les billes à 1 seul terme.
    - Voie A (Vitesse & Laser) : Cadence+ → Portée+ → Double faisceau → Validation quasi-instantanée → Arbitre Absolu.
    - Voie B (Économie & Combo) : +20% pièces → Maintient combo → +40% pièces & XP bonus → Multi-kill auto (valide autres billes de même valeur) → Banque de Craie.
    - Voie C (Résolution Avancée) : Validation rapide négatifs → Validation instantanée fractions → Résolution d'urgence 2 termes simples → Coup de grâce Boss → Théorème Ultime.
  - Changement de type en jeu : possibilité d'évoluer/basculer la spécialisation opératoire selon les voies B/C acquises (`+` → `×` → `xⁿ`, `-` → `÷` → `√`).
- `enemies.ts` :
  - Archétypes : `normal`, `fast`, `tank`, `splitter` (se scinde en 2 petites billes sauf neutralisation `÷`), `boss` (invocateur de sbires).
  - Couleurs dynamiques selon `countTerms`: `1` Bleu clair, `2` Vert pomme, `3` Jaune/Ambre, `4` Orange, `5+` Rouge/Magenta, `Boss` Violet couronné.
- `maps.ts` :
  - Coordonnées logiques `1000×600`, zones d'obstacles, chemins simples ou multiples, thème visuel Canvas procédural.
  - `tutorial` (carte guidée) + `chapter1` (10 cartes évolutives) :
    1. *Cahier Seyès* (S simple, grands carreaux)
    2. *Tableau Noir* (zigzag, craie & brosse)
    3. *Bureau d'Écolier* (boucle centrale, règle & gomme)
    4. *Salle de Classe* (virages serrés, tables en rangs)
    5. *Cour de Récré* (chemin croisé, marelle)
    6. *Cantine* (double entrée fusionnée, damier)
    7. *CDI / Bibliothèque* (long labyrinthe, rayonnages)
    8. *Labo de Sciences* (deux voies, paillasse Labo-118)
    9. *Gymnase* (grandes courbes rapides, terrain)
    10. *Salle d'Examen* (tracé court tendu + Boss final, copie double)
  - Déblocage séquentiel N1 → N10 (toutes débloquées dans Bac à sable).
- `waves.ts` :
  - Séquences Tutoriel, courbes Campagne par carte/difficulté, générateur infini Arcade.
- `i18n.ts` :
  - Dictionnaire complet `fr` / `en` pour 100 % de l'interface.

### Couche 3 : `src/store/`
- `useGameStore.ts` (`zustand` + `persist`) :
  - Profil : `grade` (`primaire` | `college` | `lycee`), `lang` (`fr` | `en`), `muted`.
  - Progression : cartes débloquées, médailles par carte × niveau d'étude, record Arcade Infini (vague + score).
  - XP & Arbres : XP par famille (`add`, `sub`, `eq`), nœuds débloqués (palier 1 inclus par défaut).
  - Actions `exportSave()` et `importSave(json)` avec validation de schéma stricte.

### Couche 4 : `src/components/`
- `App.tsx` : routage d'écrans (`menu`, `campaign`, `game`, `sandbox`, `arcade`), gestion clavier globale.
- `MainMenu.tsx` : sélection niveau d'étude, accès Tutoriel / Campagne / Bac à sable / Arcade / Arbre de Tours / Paramètres.
- `CampaignMap.tsx` : sélection des 10 cartes avec aperçu miniature Canvas, médailles par palier d'étude, sélecteur de difficulté selon profil.
- `GameScreen.tsx` : layout mobile-first portrait/paysage + desktop (HUD haut, Canvas centre, Dock + Numpad bas, bulles tutoriel).
- `GameCanvas.tsx` : rendu DPR-aware `1000×600`, prévisualisation placement tour (vert/rouge + portée), animations billes/projectiles/onomatopées BD.
- `Numpad.tsx` : pavé tactile `0-9`, `-` (Collège/Lycée), `/` (Lycée), `⌫`, `✓`, affichage saisie + feedback erreur/multi-kill.
- `TowerDock.tsx` : sélection rapide des 3 tours (`+`, `-`, `=`) avec coût.
- `TowerInspector.tsx` : ciblage (`Premier`/`Dernier`/`Plus fort`), 3 voies d'amélioration respectant `5-2-0`, bouton bascule type opératoire si débloqué, vente.
- `TowerUpgradeTreeModal.tsx` : vue complète hors-partie des 3 arbres × 3 voies × 5 paliers + dépense XP.
- `SandboxPanel.tsx` : panneau BTD6 (monnaie/vies infinies, spawn à la demande par classe, termes, opérations, boss, espacement, reset).
- `EndGameModal.tsx` : bilan complet BTD6 (victoire/défaite, vague, stats manuel vs tours, précision, meilleur combo, Tour MVP, XP gagnée).
- `SettingsModal.tsx` : langue `FR`/`EN`, niveau d'étude, audio, Export/Import JSON, reset sauvegarde.

---

## 3. Plan d'exécution par étapes

1. **Initialisation projet** : créer `Base-10/` avec Vite React-TS, Tailwind CSS v4, Zustand, Lucide React, Vitest ; configurer `tsconfig` strict.
2. **Moteur mathématique & tests** : implémenter `rational.ts`, `ast.ts`, `generator.ts` + suite Vitest complète (simplification fractions, PEMDAS dans `reduceOneStep`, `()` compression vs interne, zéro négatif en Primaire, exactitude Collège/Lycée).
3. **Données & Store** : implémenter `towers.ts`, `enemies.ts`, `maps.ts`, `waves.ts`, `i18n.ts`, `useGameStore.ts`.
4. **Moteur Simulation & Audio** : implémenter `simulation.ts` et `audio.ts` + tests de simulation (ciblage, splitters, boss, sorts, dégâts base, 5-2-0).
5. **Interface & Rendu Canvas** : implémenter les composants UI, le rendu Canvas BD des 10 cartes + tutoriel, le pavé numérique mobile-first + écouteur clavier global, Sandbox, Campagne, Arcade.
6. **Vérification finale** : `npx vitest run`, `npx tsc --noEmit`, `npm run build` jusqu'à zéro erreur.
