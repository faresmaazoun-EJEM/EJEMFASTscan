# DocScan : scanner de documents (PWA, sans serveur)

Tout se passe dans le téléphone : caméra intégrée en rafale (contour en direct, bouton + photo Auto), détection automatique des bords (recadrage corrigeable), couleur allégée par défaut,
recadrage 4 coins, filtres, qualité réglable (Légère / Standard par défaut / Haute), PDF (jsPDF), ZIP (JSZip),
historique (IndexedDB). Aucune donnée n'est envoyée à un serveur.

## Fichiers
- `index.html` : interface (charte Odoo : violet #714B67, turquoise #017E84)
- `app.js` : logique (traitement Canvas, PDF, partage, historique)
- `sw.js` : service worker (met en cache l'app + les librairies → fonctionne hors ligne)
- `manifest.json`, `icons/` : installation sur l'écran d'accueil
- `libs/` : jsPDF 2.5.2 et JSZip 3.10.1 embarqués (pas de CDN)

## Mise en ligne (5 minutes, gratuit)
Une PWA doit être servie en HTTPS pour s'installer et utiliser l'appareil photo et le partage.
1. Décompresser `docscan-pwa.zip` sur l'ordinateur.
2. Aller sur https://app.netlify.com/drop et glisser le dossier `docscan`.
3. Ouvrir l'adresse obtenue (https://xxxx.netlify.app) sur le téléphone.
4. Android/Chrome : menu ⋮ → « Installer l'application ». iPhone/Safari : Partager → « Sur l'écran d'accueil ».

Alternatives : GitHub Pages, Cloudflare Pages, ou n'importe quel hébergement HTTPS (dossier statique).

## Mise à jour
Après modification d'un fichier, incrémenter `CACHE = 'docscan-vN'` dans `sw.js`
pour forcer les téléphones à récupérer la nouvelle version.
