# Security policy

## Reporting a vulnerability

Please do not publish credentials, access tokens, database URLs, or exploitable
security details in a public issue. Report suspected vulnerabilities privately
to the repository maintainers through GitHub's private vulnerability reporting
feature, if enabled for this repository.

## Credential handling

- Keep MongoDB, AI provider, YouTube API and JWT secrets on the backend.
- Never commit environment files or real credentials.
- Use a unique, randomly generated JWT secret of at least 32 characters.
- Rotate any credential that has been exposed.
- Use HTTPS for deployed applications.
