# Privacy information

Last updated: 25 December 2026

VishuTube SEO Studio is a creator tool workspace. This notice describes the current repository implementation. A person or organization operating a deployed instance is responsible for publishing an accurate privacy notice, configuring providers, and complying with applicable law.

## Information stored

- **Account details:** when the backend is configured, registration stores an email address and a bcrypt password hash. Plain-text passwords are not stored.
- **Saved workspace assets:** signed-in users can save their generated SEO results, topic text and, for video analysis, the submitted video URL. Saved assets are associated with the authenticated account in MongoDB.
- **Browser-local data:** the app stores the backend URL, session token, local demo saved items and recent browser history in local storage. Clearing browser data can remove local demo data and the saved session.
- **Service logs:** the hosting provider may retain application logs and infrastructure metadata under its own policies.

## How information is used

- Account information is used to authenticate the user.
- Saved assets are used to restore the user's workspace.
- When live AI features are enabled, the submitted topic and generation settings are sent from the backend to the AI provider configured by the operator.
- When video analysis is enabled, the submitted YouTube video ID is sent to the YouTube Data API using the operator's server-side API key.

## Sharing and third parties

The application does not include an advertising or analytics SDK in this repository. Data may be processed by the hosting, database, AI and YouTube API providers selected by the operator. Their own terms and privacy policies apply. API secrets must remain on the server.

## Data controls

- Users can delete individual saved assets from their workspace.
- Users can request account deletion from the account menu. The backend deletes the account and its saved workspace assets.
- Browser-local demo history and saved data can be cleared by clearing the browser's site data.
- Deleting an account does not control independent retention in infrastructure backups or third-party provider logs.

## Security and limitations

The project includes password hashing, authenticated owner-scoped saved-asset routes, rate limits, HTTP security headers and CORS configuration. It is still a beta project. Email verification, password reset, multi-factor authentication, formal audit logging and a third-party security review are not implemented.

Do not use a public deployment until the operator has configured HTTPS, MongoDB access controls, a strong JWT secret, a strict CLIENT_ORIGIN, and the required provider policies.

## Questions

For questions about a particular deployed instance, contact that instance's operator. For repository issues, use GitHub's issue or private vulnerability-reporting features as appropriate.
