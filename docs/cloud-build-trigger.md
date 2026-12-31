# Déployer automatiquement main avec Cloud Build

## Ce qui est préparé

`cloudbuild.yaml` construit l'image Docker, la publie dans Artifact Registry,
puis met à jour le service existant `creahub-site` en `europe-west1`.
Chaque build utilise son propre tag `$BUILD_ID`, y compris un lancement manuel.
Les huit tests d'e-mail s'exécutent pendant le build Docker avant le build Next.js.
Si les tests, le build ou le push échouent, l'étape de déploiement ne démarre pas.
`./deploy.sh` soumet ce même pipeline à Cloud Build ; aucun build local.

La configuration Git ne crée pas le déclencheur Google Cloud. Celui-ci doit être
créé une fois dans la console. L'accès public et le compte de service du service
Cloud Run existant sont conservés. Les secrets DATABASE_URL, R2 et SECRET_KEY
existants ne sont pas remplacés ; seule la liaison Resend est ajoutée et les cinq
liaisons SMTP obsolètes sont retirées. Les secrets SMTP eux-mêmes ne sont pas supprimés.

## Prérequis avant toute activation

- Domaine d'envoi validé dans Resend ; réception Cloudflare/Gmail conservée.
- Secret `RESEND_API_KEY` créé dans le projet `creahub-solutions`.
- Compte de service **d'exécution Cloud Run** autorisé à lire `RESEND_API_KEY`
  avec `roles/secretmanager.secretAccessor` sur ce secret uniquement.
- Service `creahub-site` et dépôt Artifact Registry `creahub` déjà présents en
  `europe-west1` (le pipeline ne crée pas ces ressources).
- API Cloud Build, Cloud Run, Artifact Registry et Cloud Logging activées.

## Droits du compte de service de build

Sélectionner un compte de service de build dédié, distinct du compte d'exécution
Cloud Run. Ne pas lui donner Owner ou Editor pour contourner une erreur.
Il doit disposer de :

| Rôle | Portée |
| --- | --- |
| Cloud Run Developer (`roles/run.developer`) | Service existant `creahub-site` |
| Artifact Registry Writer (`roles/artifactregistry.writer`) | Dépôt `creahub`, `europe-west1` |
| Service Account User (`roles/iam.serviceAccountUser`) | Compte de service d'exécution de `creahub-site` |
| Logs Writer (`roles/logging.logWriter`) | Projet `creahub-solutions` |

Le créateur du déclencheur doit pouvoir utiliser ce compte de build
(`iam.serviceAccounts.actAs`) et créer un déclencheur. La connexion GitHub peut
nécessiter une autorisation du propriétaire du dépôt. Le compte de build n'a pas
besoin de lire la valeur de la clé Resend. En cas de source déposée dans un bucket
Cloud Storage (par exemple avec Cloud Shell), accorder aussi la lecture sur le
bucket source concerné, selon la configuration de Cloud Build.

## Créer le déclencheur

Dans Google Cloud, projet **creahub-solutions**, ouvrir **Cloud Build → Déclencheurs**.
Connecter GitHub et autoriser uniquement le dépôt utile si le choix est proposé.
Créer le déclencheur avec ces champs :

| Champ | Valeur |
| --- | --- |
| Nom | `creahub-site-main` |
| Région | `europe-west1` (même région que la connexion au dépôt) |
| Événement | Push sur une branche |
| Dépôt | `Ulysiana/freelance` |
| Expression de branche | `^main$` |
| Configuration | Fichier de configuration Cloud Build dans le dépôt |
| Chemin | `cloudbuild.yaml` à la racine |
| Compte de service | Le compte de build dédié configuré ci-dessus |

Ne pas créer un déclencheur de déploiement sur les pull requests. Ne pas activer
le déclencheur avant que la configuration Resend et les droits soient prêts.
Fusionner la PR préparée dans main. Si le déclencheur est créé après cette fusion,
utiliser **Exécuter → main** une fois pour le premier déploiement.
Les push suivants sur main déclencheront automatiquement le pipeline.

## Vérifier et revenir en arrière

1. Dans l'historique Cloud Build, vérifier le succès des étapes build, push et deploy.
2. Dans Cloud Run, vérifier que la nouvelle révision est prête et reçoit le trafic.
3. Ouvrir le site, puis effectuer le test de formulaire autorisé et vérifier la
   réception Gmail. Aucun test de cette configuration ne transmet de message réel.
4. Ne pas empiler plusieurs déploiements pendant le premier essai. Les builds
   peuvent s'exécuter en parallèle : un build ancien finissant plus tard pourrait
   déployer après un build plus récent. Annuler un ancien build devenu inutile.
5. En cas de régression, désactiver le déclencheur et annuler les builds en cours,
   puis réaffecter le trafic à la dernière révision fonctionnelle depuis Cloud Run.
   Revenir à une révision antérieure à la migration réintroduit sa configuration
   SMTP et ne corrige donc pas l'envoi Mailcow initialement en panne.

## Vérifications locales sans déployer

```sh
node --test tests/email.test.cjs
python3 -m unittest discover -s tests -p 'test_deploy.py'
bash -n deploy.sh scripts/deploy-cloud-run.sh
```

La validation réelle Cloud Build et IAM reste à effectuer dans le projet Google Cloud.

Documentation :
- https://docs.cloud.google.com/build/docs/deploying-builds/deploy-cloud-run
- https://docs.cloud.google.com/run/docs/manually-set-up-continuous-deployment
- https://docs.cloud.google.com/build/docs/securing-builds/configure-user-specified-service-accounts
