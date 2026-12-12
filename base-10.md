---
title: "Base-10 · Calcul Mental & Défense de la Classe"
date: 2026-12-02
description: "Jeu éducatif web de calcul mental inspiré de TuxMath en style salle de classe — 52 leçons progressives, Arcade (5 difficultés + Hall of Fame), Campagne (5 chapitres), Factoroids (facteurs et fractions) et Multijoueur local 2–4 joueurs."
stack:
  - React
  - TypeScript
  - Tailwind CSS
  - Zustand
  - Vite
category: Développement Web
featured: true
github: 'https://github.com/DimiZorgon/base-10'
website: 'https://base-10.noullez.com'
images:
  - '/images/projets/base-10/menu-principal.png'
  - '/images/projets/base-10/defense-classe.png'
  - '/images/projets/base-10/factoroids.png'
  - '/images/projets/base-10/academie-lecons.png'
---

## Contexte

Réinterprétation web moderne et gratuite de **TuxMath** dans une direction artistique claire **salle de classe bande dessinée** (papier Seyès, avions en papier mathématiques, lance-craie et 4 pupitres protégés par des boucliers). Pensé pour fonctionner **100 % côté client sans publicité ni compte**, **Base-10** couvre l'apprentissage du calcul mental de la saisie de nombres jusqu'aux priorités opératoires, aux nombres négatifs et à la factorisation.

Le joueur intercepte les avions en papier qui fondent sur ses 4 pupitres en saisissant la bonne réponse au clavier ou au pavé numérique adaptatif, déclenchant tirs de craie, *multi-kills* et nuages de réparation sur les cibles bonus.

## Fonctionnalités Clés

- **Académie (52 leçons progressives)** : Parcours structuré en 8 catégories (saisie, addition, soustraction, multiplication, division, nombres négatifs, termes manquants `? + b = c` / `a + ? = c` et mode commando avec priorités opératoires), avec notation par étoiles et suivi des meilleurs scores.
- **Mode Arcade & Hall of Fame** : 5 paliers de difficulté (*Élève Cadet*, *Éclaireur*, *Ranger*, *As*, *Commando*) à vagues infinies, accélération progressive, vitesse adaptative selon la hauteur d'interception et classement local des records.
- **Campagne scénarisée (5 chapitres / 15 missions)** : Progression thématique dans la salle de classe (*Rangée Seyès*, *Allée des Tables*, etc.) avec objectifs précis, briefings et déblocage séquentiel.
- **Factoroids ! (Facteurs & Fractions)** : Mini-jeu arcade inspiré d'*Asteroids* sur Canvas 2D où le joueur pilote un vaisseau et tire des facteurs premiers (mode *Facteurs*) ou simplifie des fractions par PGCD (mode *Fractions*) pour fragmenter les astéroïdes.
- **Partie personnalisée & Multijoueur local (Hotseat 2–4 joueurs)** : Configuration fine des opérations, bornes numériques, vitesse et nombre de comètes ; mode multijoueur tour par tour sur le même écran (*Course au score* ou *Élimination*) avec écran de passage de relais et podium final.
- **Profils multiples, Bilingue FR / EN & Audio synthétisé** : Gestion de plusieurs profils joueurs locaux, persistance `localStorage` avec export/import JSON validé, effets sonores procéduraux (Web Audio API avec variation de hauteur selon le combo) et pavé numérique adaptatif (auto / toujours / masqué).

## Défis Techniques & Architecture

- **Moteurs de simulation découplés (`CometSimulation` & `FactoroidsSimulation`)** : Logique de jeu déterministe (générateur aléatoire injectable `rng`) strictement séparée du rendu HTML5 Canvas 2D (`cometRenderer` / `factoroidsRenderer`) et de l'interface React, facilitant la testabilité et la fluidité.
- **Générateur pédagogique (`MathDeck`)** : Création d'exercices garantis sans ambiguïté (divisions exactes, gestion des négatifs et des parenthèses, 3 formats de trous, répétition pondérée des erreurs et apparition cadencée de comètes bonus à probabilité de réparation croissante 33 % → 66 % → 100 %).
- **Routage SPA & SEO dynamique** : Routeur léger basé sur l'API History synchronisant les URL propres (`/academie/:id`, `/arcade/:id`, `/campagne/:chapitre/:etape`, `/factoroids/:mode`, `/personnalise`, `/multijoueur`) avec les balises `<title>`, `<meta description>`, `<link canonical>`, `og:url`, données structurées JSON-LD et `sitemap.xml`.
- **Qualité & déploiement statique** : 27 tests automatisés (Vitest + Testing Library) couvrant le moteur mathématique, les deux simulations, l'audio, le store Zustand, le routage et les écrans React ; build 100 % statique servi derrière Caddy avec en-têtes de sécurité renforcés (CSP, HSTS, COOP/CORP).
