# MyCloud

1. Mettre ce dossier sur un repo GitHub (privé), puis Netlify > Add new site > Import from Git.
   (Ou : `npm i -g netlify-cli && npm i && netlify deploy --prod`)
2. Netlify > Site configuration > Environment variables : ajouter `APP_PASSWORD` = ton mot de passe.
   Optionnel : `SESSION_SECRET` = une longue chaîne aléatoire.
3. Redéployer (Deploys > Trigger deploy). Ouvrir l'URL *.netlify.app et se connecter.

Limite : 5 Mo par fichier (les photos plus lourdes sont compressées automatiquement).
Le mot de passe n'est jamais dans le code : il vit uniquement dans les variables Netlify.
