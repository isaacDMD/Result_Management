# Jury QR

Système de gestion des résultats pour une compétition d'algorithmique.

Chaque participant ouvre **Mon badge** avec son nom de famille, ou son nom et son prénom, et l'email d'inscription. Le badge montre le QR code, le score et les problèmes validés. En salle, un surveillant vérifie la solution, scanne le QR code ou saisit le code court, puis indique le numéro du problème. Le point est attribué automatiquement et le classement se met à jour en direct.

## Parcours

1. **Classement** (`/classement`) : visible sans compte. Niveau, rang, score et problèmes résolus.
2. **Mon badge** (`/mon-badge`) : le participant entre son nom et son email. Si les deux correspondent à l'inscription, son badge s'affiche. Le prénom seul ne suffit pas. Un lien direct vers un badge est réservé à l'administration.
3. **Accès staff** (`/acces`) : le premier administrateur crée son compte, puis ajoute les surveillants. Chaque membre du staff peut changer son code. Un administrateur peut réinitialiser le code d'un autre compte.
4. **Organisation** (`/admin`) : réservée aux administrateurs. On peut corriger le nom, l'email et le téléphone d'un inscrit.
5. **Surveillant** (`/scan`) : administrateurs et surveillants. Un surveillant attribue seulement les notes.

La session commence en préparation. Les validations s'ouvrent seulement quand l'organisation passe la compétition en cours. Une fois la liste réelle importée, la démo ne peut plus être rechargée.

## Lancer en local

```bash
npm install
npm run dev -- -H 0.0.0.0 -p 43147
```

Ouvrez `http://localhost:43147`. Pour les téléphones des surveillants, connectez-les au même réseau local, idéalement le point d'accès Wi-Fi du PC serveur, puis ouvrez `http://IP-DU-PC:43147`.

Les données locales sont conservées dans `.pglite/`.

## Groupes

- **TC1** : niveau facile, épreuves 1 à 20.
- **TC2** : de l'intermédiaire à l'expert, épreuves 1 à 28.

Un participant sans groupe ne peut pas encore être noté. Assignez TC1 ou TC2 dans Organisation avant d'ouvrir les validations.

## Emails

L'email de badge indique d'ouvrir **Mon badge** avec le nom et l'email d'inscription. Il contient aussi le QR code et le code court pour le surveillant. Il n'envoie pas de lien direct vers le badge.

Sans SMTP, les messages de badge et de remerciement sont générés dans l'onglet Emails, avec aperçu. L'envoi réel part du serveur qui fait tourner l'application, une fois ces valeurs disponibles :

- `SMTP_HOST` : serveur du fournisseur, par exemple `smtp.gmail.com`
- `SMTP_PORT` : `587` en général, ou `465`
- `SMTP_USER` : identifiant de la boîte d'envoi
- `SMTP_PASS` : mot de passe d'application, pas le mot de passe habituel du compte
- `SMTP_FROM` : adresse d'expéditeur autorisée par cette boîte, par exemple `Club IAI <club@exemple.com>`

Pour Gmail, activez la validation en deux étapes, créez un mot de passe d'application, puis utilisez `smtp.gmail.com` et le port `587`. L'adresse dans `SMTP_FROM` doit être celle du compte, ou un alias autorisé. Corrigez les emails invalides de la liste avant l'envoi. Dans Organisation, onglet Emails, le bouton indique ensuite combien de messages sont partis, restés en aperçu, ou en échec.

## Production locale

```bash
npm run build
npm start -- -H 0.0.0.0 -p 43147
```

Sur le PC de la salle, sans `DATABASE_URL`, les données restent dans `.pglite/`.

## Déployer sur Vercel

Vercel ne conserve pas les fichiers écrits sur le disque. Il faut une base Postgres, par exemple Neon, Supabase ou Vercel Postgres.

1. Créez la base et copiez son URL de connexion. Ajoutez `sslmode=require` si le fournisseur le demande.
2. Dans le projet Vercel, ajoutez ces variables :
   - `DATABASE_URL`
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` pour l'envoi réel des emails
3. Importez ce dépôt et déployez. La commande de build applique les migrations.
4. Ouvrez `/acces` et créez le premier compte administrateur.
5. Dans Organisation, importez la liste d'inscription, corrigez les emails invalides, puis assignez les groupes encore vides.

Le site Vercel est public : le classement et **Mon badge** s'ouvrent sans compte Grok Build. L'administration et le scan restent protégés par les comptes staff.
