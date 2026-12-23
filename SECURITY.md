# Security policy

Report potential exposure privately to the repository owner, not in a public issue.

## Public repository rules

- Never commit real Life Hub user data, exports, or credentials.
- Use synthetic fixtures and isolated local databases only.
- Do not give public CI Cloudflare API tokens, database bindings, deployment credentials, or GitHub write tokens.
- Require code review before copying files from private repositories.
- Keep production and sandbox deployment workflows private.
- If a secret is committed, revoke/rotate it immediately; deleting a file is not sufficient because Git history persists.
- Treat GitHub Actions logs and artifacts as public.
