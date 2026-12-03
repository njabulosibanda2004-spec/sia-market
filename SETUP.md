# SIA MARKET Supabase setup

Follow these steps once. Keep your Supabase project URL and anon/publishable key private to your Vercel project settings; never use a `service_role` key in the website.

## 1. Create your Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New project**.
3. Name it `sia-market`, choose a strong database password, and select a nearby region.
4. Wait for the project to finish creating.

## 2. Create the tables and security rules

1. In Supabase, open **SQL Editor** and choose **New query**.
2. Open [`supabase/schema.sql`](./supabase/schema.sql) in this project and copy the whole file.
3. Paste it into the SQL Editor and click **Run**.

This creates profiles, public marketplace posts, payment requests, Row Level Security policies, and the public `post-images` storage bucket.

## 3. Connect the site to Supabase on Vercel

1. In Supabase, open **Project Settings → API** (or **Connect**) and copy the Project URL and anon/publishable key.
2. In Vercel, open the SIA MARKET project and go to **Settings → Environment Variables**.
3. Add these variables for Production (and Preview if you use it):
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — your anon/publishable key
4. Save the variables and redeploy the latest deployment.

If these values are missing, SIA MARKET displays **“Add Supabase keys in Vercel”** rather than a sign-in error.

## 4. Set up the first Admin account

Public signups cannot grant themselves Admin access.

1. Open `/admin/login` on your deployed SIA MARKET site and create an account using the email you want to use as Admin.
2. In Supabase **SQL Editor**, run this query after replacing the example email with that exact address:

   ```sql
   update public.profiles
   set role = 'admin'
   where lower(email) = lower('your-admin-email@example.com')
     and not exists (
       select 1 from public.profiles where role = 'admin'
     );
   ```

3. Return to `/admin/login` and log in with that account. The database permits only one Admin.

## 5. Add and approve listings/payments

- Admins can add, edit, and delete posts, review all profiles, and approve or reject payment requests in `/admin`.
- Companies and landlords can manage their own listings in their role app.
- A boost or Premium Landlord request is recorded as **pending** with the chosen Paynow or EcoCash method. Verify the payment in your Paynow/EcoCash account before approving it in the Admin dashboard.
- Automatic Paynow/EcoCash checkout is not enabled until you configure provider credentials and a verified payment callback. Do not send those credentials in chat or expose them as `NEXT_PUBLIC_` variables.
