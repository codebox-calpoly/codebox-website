This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

## Shared board and calendar

The backend lives in the [mobile repository](https://github.com/codebox-calpoly/codebox-mobile). Use the same Convex deployment for the two clients within each environment. All website variables are server-only. Copy `.env.example` to `.env.local` for local use.

1. Deploy the mobile backend first. Run its internal `calendar:importArchive` once to copy the 12 historical events. Verify each board member's existing Convex Auth user ID and grant access with `calendar:setAccess`. Mobile invite codes alone do not grant publishing or application access.
2. Set `CONVEX_URL` to the mobile deployment's client URL (.convex.cloud). Check the calendar, sign in at `/board` with an approved mobile account, and verify a test event on `/events`. Times are Pacific. Website sessions last up to one hour. With no URL the calendar displays the original archive and login is disabled.
3. Set the same random `WEBSITE_INGEST_KEY` on Convex and the website. Set `CONVEX_SITE_URL` to the matching HTTP actions URL (.convex.site) when ready to switch both forms. Confirm an interest submission with a résumé and a bootcamp submission in mobile Settings. No dual writes. Clearing the site URL routes new forms back to Supabase, so keep its credentials during rollout.
4. With the source Supabase and destination Convex variables in a private environment file, count rows and linked résumés first. Verify the printed hosts before copying personal data.

```sh
node --env-file=.env.local scripts/import-submissions.mjs
node --env-file=.env.local scripts/import-submissions.mjs --apply
```

The import reads both tables by UUID, preserves submission times and copies associated files. Repeat after cutover to catch late submissions. Existing source IDs are skipped. Compare totals, verify sample downloads and retain the original data until reconciled. It does not delete source records or copy unattached storage objects.

Run `npm test`, `npm run lint` and `npm run build` before shipping.
