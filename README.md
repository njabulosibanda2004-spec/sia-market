# SIA MARKET

SIA MARKET is a Next.js marketplace with four role-specific installable web apps:

- Customer: `/customer`
- Company: `/company`
- Landlord: `/landlord`
- Driver: `/driver`

The download hub is available at `/` and `/download`. Each app has its own manifest, name, icon set, theme color, start URL, scope, and install identity. Install on an HTTPS deployment using the app's Install button; iPhone and iPad users can use Safari's **Share → Add to Home Screen**, while Chrome and Edge offer installation from the address bar or app menu. These are installable web apps, not native app-store packages.

## Authentication and data

Supabase Auth handles email/password signup and login. Profiles, posts, payment requests, and uploaded listing images use Supabase with Row Level Security. Every dashboard verifies the signed-in profile's role; posts are public, while profiles and payment requests are restricted to their owner and Admin.

Public signup cannot grant Admin access. To configure the first Admin, create an account at `/admin/login`, then promote its email with the one-time SQL step in [SETUP.md](./SETUP.md). The database permits only one Admin.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Vercel project settings. See [SETUP.md](./SETUP.md) for the beginner-friendly setup and [supabase/schema.sql](./supabase/schema.sql) for the database schema and policies.

Paynow and EcoCash requests are recorded for Admin review. The Admin must verify payments with the provider before approving; automatic checkout and payment callbacks are not configured.

## Development

```bash
npm install
npm run dev
```

Run the production build with `npm run build`.
