This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Admin access

The admin login uses a PostgreSQL database and a signed, two-hour JWT cookie. Configure only `DATABASE_URL` and `JWT_SECRET` as server-side environment variables (use your deployment's secret manager; do not commit secrets or put the admin password in an environment file). Use a PostgreSQL connection string with TLS enabled in production. `JWT_SECRET` must contain at least 32 bytes; generate a random value, for example with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.

Before deploying the app, run the one-time setup command in an interactive terminal:

```bash
npm run create-admin
```

It asks for an email and a password without echoing the password, enforces a 10-character minimum with a letter, number, and symbol, and saves only a bcrypt hash (cost 12). After creating the first admin, the setup script deletes itself. It refuses to create another admin once one exists.

Open `/admin/login` to sign in. Failed passwords are limited to five attempts per email per 15-minute lockout. Admin pages require the signed admin role and redirect unauthenticated users to `/login` (which leads to the admin login). The session cookie is HTTP-only, `Secure`, and `SameSite=Strict`.

Production traffic must use HTTPS. The Next.js proxy redirects non-HTTPS requests in production; configure the HTTPS-terminating reverse proxy to overwrite incoming `x-forwarded-proto` with the actual protocol.

## Install SIA MARKET on phones and computers

SIA MARKET is a Progressive Web App (PWA): the customer, landlord, company, driver, and admin experiences are available from the same installable app. Deploy the site over HTTPS, open it in a supported browser, and choose **Install app**. On iPhone or iPad, open the site in Safari and use **Share → Add to Home Screen**. On Android, use the browser menu and choose **Install app** or **Add to Home screen**. On a computer, use the install icon in Chrome or Edge, or choose **Install SIA MARKET** from the browser menu. This installs the website as an app; it does not publish separate native apps to the Apple App Store or Google Play.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
