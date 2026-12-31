# Envoi des e-mails avec Resend

Le site utilise l'API HTTPS Resend pour le formulaire de contact, les invitations
et les liens de réinitialisation de mot de passe. Aucun de ces parcours ne se
connecte à Mailcow. La réception des messages reste gérée par Cloudflare Email
Routing vers Gmail.

## Préparer le compte et le domaine

1. Ouvrir ou créer le compte Resend de Creahub Solutions.
2. Ajouter `creahub-solutions.fr` comme domaine d'envoi et copier les enregistrements
   DNS fournis par Resend dans Cloudflare. Activer uniquement l'envoi (Sending).
   Conserver les MX du domaine principal et les règles de réception Cloudflare.
   Les enregistrements DKIM et ceux du sous-domaine de retour `send` doivent être
   copiés depuis Resend, sans inventer leurs valeurs ni remplacer le SPF racine.
3. Attendre la validation du domaine. Créer une clé avec le droit d'envoi limité à
   ce domaine. Ne jamais coller cette clé dans GitHub, le chat ou une variable
   `NEXT_PUBLIC_*`.
4. Dans Google Cloud, projet `creahub-solutions`, créer le secret
   `RESEND_API_KEY` dans Secret Manager et y enregistrer la clé.
5. Autoriser le compte de service exécutant `creahub-site` à lire ce seul secret
   (rôle Secret Manager Secret Accessor au niveau du secret).

## Configuration serveur

| Variable | Usage |
| --- | --- |
| `RESEND_API_KEY` | Secret obligatoire, injecté depuis Secret Manager |
| `RESEND_FROM_EMAIL` | Expéditeur obligatoire : `noreply@creahub-solutions.fr` |
| `CONTACT_EMAIL` | Destinataire du formulaire ; défaut `contact@creahub-solutions.fr` |

Le domaine de `RESEND_FROM_EMAIL` doit être validé dans Resend. Il n'est pas
nécessaire de créer une boîte Mailcow pour cet expéditeur. Vérifier que l'adresse
`CONTACT_EMAIL` est bien redirigée vers le Gmail voulu dans Cloudflare.
La réponse à un message du formulaire vise l'adresse du visiteur (`replyTo`).

## Déployer

Depuis un environnement authentifié à Google Cloud, lancer `./deploy.sh`.
Le build reste exécuté à distance dans Cloud Build. Le pipeline remplace les anciennes
liaisons SMTP par `RESEND_API_KEY` et configure l'expéditeur, tout en conservant
les autres liaisons de secrets et le compte de service existant. Il préserve les autres
variables d'environnement existantes avec `--update-env-vars`.
Les anciens secrets SMTP ne sont pas supprimés de Secret Manager : vérifier leurs
éventuels autres utilisateurs avant toute suppression.

Ne pas déployer cette migration avant que le domaine et le secret soient prêts.
Le déploiement n'est pas effectué par la création de cette PR.

## Validation

- Tests locaux sans envoi : `node --test tests/email.test.cjs`.
- Lint ciblé : `npx eslint lib/email.ts app/api/contact/route.ts app/api/admin/invitations/route.ts app/api/auth/password-reset/request/route.ts`.
- Après autorisation, envoyer un message de test depuis le formulaire. Vérifier la
  réception réelle dans Gmail, le contenu et l'adresse proposée par Répondre.
- Tester une invitation vers un compte de test, puis un lien de réinitialisation
  pour ce compte uniquement. Vérifier la réception et l'ouverture des liens.
- Vérifier les journaux Cloud Run et le statut du message dans Resend. Une réponse
  HTTP 200 du site signifie que Resend a accepté l'envoi, pas que Gmail l'a reçu.

Le code refuse le succès si Resend renvoie une erreur ou ne fournit aucun ID de
message. Il ne revient jamais à Mailcow et ne journalise pas la clé ni le contenu
au niveau de l'adaptateur d'envoi.

Références : https://resend.com/docs/send-with-nextjs et
https://resend.com/docs/guides/dns/cloudflare.

Déploiement automatique sur `main` : voir `docs/cloud-build-trigger.md`.
