"""Operator-only setup. Requires requests and PyNaCl; never exposes secret values.
Run with --apply after reviewing the live callback. Environment credentials only.
"""
import argparse
import base64
import os

parser = argparse.ArgumentParser()
parser.add_argument('--apply', action='store_true')
parser.add_argument('--test-lovable', action='store_true', help='Allow only the current owner-approved Ceyo test host')
args = parser.parse_args()
if not args.apply:
    print('Dry run; no changes. Apply requires the independent app deployment, direct GitHub token and migrated scheduler secret.')
    raise SystemExit(0)
import requests
from nacl.public import PublicKey, SealedBox
origin = os.environ.get('APP_URL', 'https://web.ceyo.si').rstrip('/')
from urllib.parse import urlparse
host = urlparse(origin)
approved_test = args.test_lovable and origin == 'https://supa-database-bridge.lovable.app'
if host.scheme != 'https' or not host.hostname or (host.hostname.endswith(('.lovable.app', '.lovable.dev')) and not approved_test) or host.username or host.password:
    raise RuntimeError('Use an independent HTTPS application address.')
repo = '/repos/elgizaiiio/ceyo-private-scheduler'
secret = os.environ['CEYO_CRON_SECRET']
headers = {
    'Authorization': 'Bearer ' + os.environ['GITHUB_TOKEN'],
    'Accept': 'application/vnd.github+json',
}

def github(method, path, body=None):
    response = requests.request(method, 'https://api.github.com' + repo + path,
                                headers=headers, json=body, timeout=60)
    if not response.ok:
        raise RuntimeError('Scheduler configuration refused: HTTP ' + str(response.status_code))
    return response.json() if response.content else None

if not args.apply:
    print('Dry run; no changes. Use --apply to save encrypted scheduler credentials and verify callback.')
else:
    # Verify the candidate before modifying a previously working schedule.
    response = requests.get(origin + '/api/public/ceyo-routines', headers={'Authorization': 'Bearer ' + secret}, timeout=60, allow_redirects=False)
    if not response.ok or 'application/json' not in response.headers.get('Content-Type', ''):
        raise RuntimeError('Candidate callback unavailable; existing scheduler unchanged.')
    if response.json() != {'ok': True, 'mode': 'probe'}:
        raise RuntimeError('Unexpected callback; existing scheduler unchanged.')
    public = github('GET', '/actions/secrets/public-key')
    encrypted = base64.b64encode(SealedBox(PublicKey(base64.b64decode(public['key']))).encrypt(secret.encode())).decode()
    github('PUT', '/actions/secrets/CEYO_CRON_SECRET', {'key_id': public['key_id'], 'encrypted_value': encrypted})
    variables = github('GET', '/actions/variables')
    exists = any(v['name'] == 'CEYO_APP_URL' for v in variables.get('variables', []))
    github('PATCH' if exists else 'POST', '/actions/variables/CEYO_APP_URL' if exists else '/actions/variables',
           {'name': 'CEYO_APP_URL', 'value': origin})
    print('Encrypted credential and app address saved.')
    # Verify live handler before enabling any recurring execution. Do not follow redirects with auth.
    response = requests.get(origin + '/api/public/ceyo-routines',
                            headers={'Authorization': 'Bearer ' + secret}, timeout=60, allow_redirects=False)
    print('Live callback HTTP:', response.status_code)
    if not response.ok or 'application/json' not in response.headers.get('Content-Type', ''):
        raise RuntimeError('Live callback unavailable; scheduler remains disabled.')
    data = response.json()
    if data != {'ok': True, 'mode': 'probe'}:
        raise RuntimeError('Unexpected callback result; scheduler remains disabled.')
    github('PUT', '/actions/workflows/agent-routines.yml/enable')
    github('POST', '/actions/workflows/agent-routines.yml/dispatches', {'ref': 'main'})
    print('Scheduler enabled and verification run requested. Check its completed result before claiming success.')