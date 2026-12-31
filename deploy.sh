#!/bin/bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"

echo 'Build, tests et déploiement via Cloud Build...'
gcloud builds submit \
  --project=creahub-solutions \
  --region=europe-west1 \
  --config=cloudbuild.yaml \
  .
echo 'Déploiement Cloud Build terminé.'
