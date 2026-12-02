# Base-10

Jeu éducatif web de calcul mental inspiré de **TuxMath** en style **salle de classe BD** : 52 leçons (Académie), Arcade (5 difficultés + Hall of Fame), Campagne (5 chapitres), Partie personnalisée, **Factoroids!** (facteurs et fractions) et Multijoueur local Hotseat (2–4 joueurs).

Site de production : **https://base-10.noullez.com**

## Développement & Build

```bash
npm ci --include=dev
npm run dev        # serveur local Vite
npm test           # tests unitaires & composants (Vitest)
npm run typecheck  # vérification TypeScript strict
npm run build      # génère dist/ (100 % statique)
```

*(Sur Windows PowerShell si les scripts `.ps1` sont restreints, utiliser `npm.cmd`.)*

## Déploiement Caddy (Raspberry Pi / Linux)

1. Générer `dist/` (`npm run build`) sur le serveur ou copier `dist/` depuis le PC.
2. Intégrer le bloc de [Caddyfile](./Caddyfile) dans `/etc/caddy/Caddyfile` (en vérifiant le chemin `root *`).
3. Valider et recharger :
   ```bash
   sudo caddy validate --config /etc/caddy/Caddyfile
   sudo systemctl reload caddy
   ```

## Indexation Google Search Console

1. Ouvrir [Google Search Console](https://search.google.com/search-console) et ajouter la propriété `https://base-10.noullez.com` (ou la propriété de domaine `noullez.com` via enregistrement DNS TXT).
2. Soumettre le sitemap : `https://base-10.noullez.com/sitemap.xml`.
3. Vérifier l'indexation de `https://base-10.noullez.com/` via l'outil *Inspection de l'URL*.
4. Tester les en-têtes de sécurité (CSP, HSTS, COOP, CORP, Permissions-Policy) sur [securityheaders.com](https://securityheaders.com/) et l'aperçu OpenGraph sur les validateurs sociaux.
