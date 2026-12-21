# Jury QR

Système local de gestion des résultats pour une compétition d'algorithmique.

La veille, chaque participant reçoit un QR code lié à un jeton unique. En salle, un surveillant vérifie la solution, scanne le QR code, puis indique le numéro du problème. Le point est attribué automatiquement et le classement se met à jour en direct.

## Parcours

1. **Classement** (`/classement`) : visible sans compte. Niveau, rang, score et problèmes résolus.
2. **Mon badge** (`/mon-badge`) : le participant entre son nom et son email. Si les deux correspondent à l'inscription, son badge s'affiche avec le QR code, le score et les problèmes validés.
3. **Accès staff** (`/acces`) : le premier administrateur crée son compte, puis ajoute les surveillants.
4. **Organisation** (`/admin`) : réservée aux administrateurs.
5. **Surveillant** (`/scan`) : administrateurs et surveillants. Un surveillant attribue seulement les notes.

Pour que les participants ouvrent leur badge sur l'application publiée, choisissez l'accès public à la confirmation. Un accès privé ne laisse entrer que le propriétaire.

Les données d'exemple permettent d'essayer le flux tout de suite. Rechargez la démo ou remplacez les participants avant le jour J.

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

## Emails

Sans SMTP, les messages de QR code et de remerciement sont générés dans l'onglet Emails, avec aperçu. L'envoi réel part du serveur qui fait tourner l'application, une fois ces valeurs disponibles :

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
