# Isolated local demo

The demo uses a separate MongoDB database named `unitygrid_isolated_demo` and
binds to `127.0.0.1`, keeping its accounts and changes separate from the main
application database. It uses the MongoDB connection configured in the server's
private `.env`; the database user needs permission to access the demo database.

From `unity-grid-server`, run `node scripts/seedDemo.js`, followed by
`node scripts/demoServer.js`. From `unity-grid-client`, run
`node scripts/demoFrontend.mjs --host 127.0.0.1 --port 5174 --strictPort --bypass-lock`.
Open `http://127.0.0.1:5174/login`. The demo page fills the selected account's
credentials; the regular application does not. Google sign-in is disabled in
the isolated demo. These credentials are publicly known and must never be used
for real accounts or exposed as a production service.
