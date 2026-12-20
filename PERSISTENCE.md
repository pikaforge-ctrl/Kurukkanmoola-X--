# Persistent progress on Enzonic Deploy

Use one Node 22.24 or 24 web service and one dedicated libSQL database. Before deploying, set these server environment variables in Enzonic Deploy.

- LIBSQL_URL = libsql://kurukkanmoola-x-fcvvsz.libsql.enzonic.com
- LIBSQL_AUTH_TOKEN = the database write token from Enzonic

Use the host alone, without the query string. Never put secrets in the repository, static files or browser. Production and Enzonic Deploy refuse to start without both settings. Local development without either setting continues using SQLite.

Before switching, stop writes and import a consistent backup of the old SQLite database into the empty database if the old file is still available. Verify wallets, deeds and district rows before cutover. Otherwise only the existing browser balance (when KX_IMPORT_WALLET is enabled), missions and discoveries can seed new accounts. Set KX_IMPORT_WALLET=0 to disable client-supplied initial balances.

On Play the browser uses its existing kx-account-secret to load progress. Keep the same site origin and browser storage. Clearing it creates a new identity. Missions and discoveries sync after changes and every four seconds. Economy actions commit before success. Unconfirmed changes may be lost. Online players, jobs in progress, voice, chat and invitations are temporary.

Verify by completing a mission and changing a balance, waiting for sync, restarting Enzonic Deploy and rejoining from the same browser. Repeat after a redeploy. A failed save returns HTTP 503 and the next request reloads the database. Avoid simultaneous writers. The server loads all six tables into memory at startup, including historical receipts. Monitor snapshot size and database response limits as activity grows.
