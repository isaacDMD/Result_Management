# Jury QR

Système local de gestion des résultats pour une compétition d'algorithmique.

La veille, chaque participant reçoit un QR code lié à un jeton unique. En salle, un surveillant vérifie la solution, scanne le QR code, puis indique le numéro du problème. Le point est attribué automatiquement et le classement se met à jour en direct.

## Parcours

1. **Organisation** (`/admin`) : importer la liste d'inscription (horodatage, nom, prénom, email, téléphone, règlement, groupe TC1/TC2), vérifier les épreuves, envoyer les QR codes, exporter les résultats.
2. **Surveillant** (`/scan`) : scan du QR code, ou saisie du code court, puis validation du problème.
3. **Classement** (`/classement`) : tableau live pour la salle.
4. **Badge** (`/badge/...`) : QR code personnel du participant.

Les données d'exemple permettent d'essayer le flux tout de suite. Rechargez la démo ou remplacez les participants avant le jour J.

## Lancer en local

```bash
npm install
npm run dev -- -H 0.0.0.0 -p 43147
```

Ouvrez `http://localhost:43147`. Pour les téléphones des surveillants, connectez-les au même réseau local, idéalement le point d'accès Wi-Fi du PC serveur, puis ouvrez `http://IP-DU-PC:43147`.

Les données locales sont conservées dans `.pglite/`.

## Emails

Sans SMTP, les messages de QR code et de remerciement sont générés dans l'onglet Emails, avec aperçu. Pour un envoi réel, définissez :

- `SMTP_HOST`
- `SMTP_PORT` (587 par défaut)
- `SMTP_USER`
- `SMTP_PASS`
- `SMTP_FROM`

## Production locale

```bash
npm run build
npm start -- -H 0.0.0.0 -p 43147
```
