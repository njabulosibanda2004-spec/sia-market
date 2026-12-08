# SIA Market - Marketplace Web App

SIA Market is a Zimbabwe-focused marketplace for finding houses, rooms, and residential stands in Harare and Bulawayo.
It includes separate demo dashboards for customers, landlords, drivers, and companies, with sample listings and orders.

## Features

- Four demo roles with separate dashboards and login/signup flows
- Eight mock property listings, four demo accounts, and eight sample orders
- Public listing search, listing details, place-order flow, landlord listing creation, and driver job actions
- Browser-only persistence using `localStorage`; no backend or API keys required
- Responsive layout for desktop and mobile

## Tech

- React and Next.js App Router
- Tailwind CSS
- Browser `localStorage`

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo logins

Use any password with these accounts:

- `landlord@test.com`
- `driver@test.com`
- `company@test.com`
- `customer@test.com`

Login role is selected from the email text. On signup, choose a role to go directly to that dashboard.

## Live demo

No live demo is deployed yet.

## Portfolio note

This is a front-end portfolio demo. Demo users, listings, and orders are stored in the browser and are not protected server-side. Clearing browser storage restores the original sample data.
