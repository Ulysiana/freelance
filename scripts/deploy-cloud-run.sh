#!/bin/bash
set -euo pipefail

DEPLOY_IMAGE="${1:?Usage: deploy-cloud-run.sh IMAGE PROJECT_ID}"
DEPLOY_PROJECT="${2:?Project ID required}"
DEPLOY_REGION="europe-west1"
DEPLOY_SERVICE="creahub-site"

# Update the existing service and preserve its service identity and public access.
gcloud run services describe "$DEPLOY_SERVICE" \
  --project="$DEPLOY_PROJECT" --region="$DEPLOY_REGION" --format='value(metadata.name)'

gcloud run deploy "$DEPLOY_SERVICE" \
  --project="$DEPLOY_PROJECT" \
  --image="$DEPLOY_IMAGE" \
  --region="$DEPLOY_REGION" \
  --platform=managed \
  --port=3000 \
  --memory=512Mi \
  --cpu=1 \
  --min-instances=0 \
  --max-instances=3 \
  --update-secrets=RESEND_API_KEY=RESEND_API_KEY:latest \
  --remove-secrets=SMTP_HOST,SMTP_PORT,SMTP_USER,SMTP_PASS,SMTP_FROM \
  --update-env-vars=NEXT_PUBLIC_APP_URL=https://creahub-solutions.fr,RESEND_FROM_EMAIL=noreply@creahub-solutions.fr \
  --quiet

gcloud run services describe "$DEPLOY_SERVICE" \
  --project="$DEPLOY_PROJECT" --region="$DEPLOY_REGION" --format='value(status.url)'
