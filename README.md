# Life Hub Development

Public development workspace for sanitized Life Hub code and automated tests.

## Security boundary

This repository must contain **only reviewed, non-sensitive source code and synthetic test fixtures**.

Do not commit:
- Personal, academic, employment, financial, or organizational records.
- Real database exports, backups, user-uploaded documents, or screenshots of private information.
- API keys, access tokens, credentials, private keys, environment secrets, or `.env` files.
- Cloudflare production/sandbox database exports or live profile snapshots.
- Private Git history copied from other repositories.

## Workflow

1. Review and sanitize each file before publishing.
2. Create a fresh commit history here; never mirror the private repository's Git history.
3. Run unit tests against synthetic local data without Cloudflare credentials.
4. Keep deployment and integration testing in private infrastructure.
5. Never expose secrets to workflows triggered by untrusted pull requests.

**Status:** Security audit in progress. Application source has not been approved for publication.
