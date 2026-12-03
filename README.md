# SIA MARKET

SIA MARKET is a Next.js marketplace with four separate installable web apps:

- Customer: `/customer`
- Company: `/company`
- Landlord: `/landlord`
- Driver: `/driver`

The download hub is available at `/` and `/download`. Each app has its own manifest, name, icon set, theme color, start URL, scope, and install identity. Install on an HTTPS deployment using the app's Install button; iPhone and iPad users can use Safari's **Share → Add to Home Screen**, while Chrome and Edge offer installation from the address bar or app menu. These are installable web apps, not native app-store packages.

## Local accounts

Every app login page offers **Login** and **Create Account / Sign Up**. New accounts require a full name, email, password, and role (Customer, Company, Landlord, Driver, or Admin). Email addresses are unique across roles. After signup, log in with the same email and password; login routes to the dashboard for the account's role.

The first Admin signup in a browser becomes the Main Admin. Further Admin signups are blocked. The Main Admin can rename accounts, reset their passwords, and delete non-Admin accounts from `/admin`; there is no default password or setup credential. Admin passwords must be at least 10 characters and contain a letter, number, and symbol.

Accounts and salted PBKDF2-SHA-256 password hashes are stored in the browser's `localStorage` database under `sia_db`. The session, containing the user's ID, name, email, role, and Main Admin flag, is stored under `sia_session`. Failed login attempts are rate-limited in the same local database.

**Important limitation:** this is browser-local storage, not a server database or a secure authentication boundary. People with access to the browser profile or developer tools can inspect, change, or clear its data. Accounts and records do not synchronize across devices or unrelated browser profiles, and local-only login cannot securely protect production data. Do not use it for sensitive or production data without server-side authentication and authorization.

The app's HTTPS redirect is enabled in production. For local development:

```bash
npm install
npm run dev
```

Run the production build with `npm run build`.
