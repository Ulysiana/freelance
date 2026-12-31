import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]

class DeploymentTest(unittest.TestCase):
    def run_script(self, script, args=(), fail=''):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / 'calls.jsonl'
            fake = Path(tmp) / 'gcloud'
            fake.write_text('''#!/usr/bin/env python3
import json, os, sys
with open(os.environ['DEPLOY_TEST_LOG'], 'a') as f:
    f.write(json.dumps(sys.argv[1:]) + '\\n')
if os.environ.get('DEPLOY_TEST_FAIL') and os.environ['DEPLOY_TEST_FAIL'] in ' '.join(sys.argv[1:]):
    sys.exit(7)
''')
            fake.chmod(0o755)
            env = dict(os.environ, PATH=tmp + os.pathsep + os.environ['PATH'],
                       DEPLOY_TEST_LOG=str(log), DEPLOY_TEST_FAIL=fail)
            result = subprocess.run(['bash', str(ROOT / script), *args], env=env,
                                    capture_output=True, text=True, cwd=tmp)
            calls = [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []
            return result, calls

    def test_manual_uses_remote_pipeline_and_propagates_failure(self):
        result, calls = self.run_script('deploy.sh', fail='builds submit')
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(len(calls), 1)
        self.assertIn('--config=cloudbuild.yaml', calls[0])
        self.assertNotIn('terminé', result.stdout)

    def test_missing_service_stops_deployment(self):
        result, calls = self.run_script('scripts/deploy-cloud-run.sh', ['registry/image:unique', 'project'], 'services describe')
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(len(calls), 1)

    def test_deploy_preserves_other_configuration_and_uses_supplied_image(self):
        result, calls = self.run_script('scripts/deploy-cloud-run.sh', ['registry/image:unique', 'project'])
        self.assertEqual(result.returncode, 0, result.stderr)
        deploy = calls[1]
        self.assertEqual(deploy[:3], ['run', 'deploy', 'creahub-site'])
        self.assertIn('--image=registry/image:unique', deploy)
        self.assertIn('--update-secrets=RESEND_API_KEY=RESEND_API_KEY:latest', deploy)
        self.assertTrue(any(x.startswith('--remove-secrets=SMTP_HOST,') for x in deploy))
        self.assertFalse(any(x.startswith(('--set-secrets', '--set-env-vars', '--service-account', '--allow-unauthenticated', '--no-allow-unauthenticated')) for x in deploy))

    def test_failed_deployment_is_not_reported_as_success(self):
        result, calls = self.run_script('scripts/deploy-cloud-run.sh', ['registry/image:unique', 'project'], 'run deploy')
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(len(calls), 2)
