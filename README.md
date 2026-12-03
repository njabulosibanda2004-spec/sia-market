# SIA MARKET

SIA MARKET is a Next.js marketplace with four separate installable web apps:

- Customer: `/customer`
- Company: `/company`
- Landlord: `/landlord`
- Driver: `/driver`

The download hub is available at `/` and `/download`. Each app has its own manifest, name, icon set, theme color, start URL, scope, and install identity. Install on an HTTPS deployment using the app's Install button; iPhone and iPad users can use Safari's **Share → Add to Home Screen**, while Chrome and Edge offer installation from the address bar or app menu. These are installable web apps, not native app-store packages.

## Local accounts

The first visit to `/admin/login` creates the single Admin account for that browser. Choose a name and a password of at least 10 characters containing a letter, a number, and a symbol. There is no default credential or setup password. After creation, Admin can provision Customer, Company, Landlord, and Driver accounts, edit names, reset passwords, and delete non-Admin accounts.

Users sign in at their app's `/login` route with name and password. Passwords are salted PBKDF2-SHA-256 hashes in the browser's IndexedDB database named `sia_db`; the session contains only the user's ID, name, and role in `sessionStorage`.

**Important limitation:** this is browser-local storage, not a server database or a secure authentication boundary. People with access to the browser profile or developer tools can inspect, change, or clear its data. Accounts and records do not synchronize across devices or unrelated browser profiles. Do not use this design for sensitive or production data without server-side authentication and authorization.

The app's HTTPS redirect is enabled in production. For local development:

```bash
npm install
npm run dev
```

Run the production build with `npm run build`.
