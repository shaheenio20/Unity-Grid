# Google sign-in configuration

Create a Google OAuth web application and configure its authorized redirect URI as
`http://localhost:5000/api/auth/callback/google` for local development. Use the
corresponding backend URL for deployment. Add `GOOGLE_CLIENT_ID` and
`GOOGLE_CLIENT_SECRET` to the server's private environment configuration and
restart the server. Do not commit credentials. The authorized frontend origin
must match `CLIENT_URL`. Google sign-in remains disabled until both credentials
are configured.

Student and Faculty are self-declared profile categories and do not grant
administrative, departmental, or club-management permissions.
