This is a [Next.js](https://nextjs.org) project bootstrapped with
[`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

Open [http://localhost:3000](http://localhost:3000) with your browser to see the
result.

You can start editing the page by modifying `app/page.tsx`. The page
auto-updates as you edit the file.

This project uses
[`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts)
to automatically optimize and load [Geist](https://vercel.com/font), a new font
family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js
  features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out
[the Next.js GitHub repository](https://github.com/vercel/next.js) - your
feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the
[Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme)
from the creators of Next.js.

Check out our
[Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying)
for more details.

## Enquiry form and spam protection

The form validates fields on the server, limits submission size, ignores a filled
hidden field, and applies a best-effort per-IP backstop on Vercel. The Vercel
backstop is per running instance, not a distributed quota. These controls do
not replace a bot challenge; enable Cloudflare Turnstile before production
deployment if stronger filtering is needed.

1. Create a [managed Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/)
   for the live hostnames: `kevinsutandi.com` and `www.kevinsutandi.com`.
   This does not require moving the domain or its DNS.
2. Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public widget key, available at build)
   and `TURNSTILE_SECRET_KEY` (backend only) on the hosting project and redeploy.
   Never place the secret in a public build variable or commit it.
3. Set `CONTACT_TURNSTILE_REQUIRED=true` on the production environment so
   missing settings cannot silently disable protection. Server verification
   requires the `photo_enquiry` action and the approved host. By default these
   are the two live hostnames above. To test a separate host, use a separately
   scoped widget and set `CONTACT_TURNSTILE_HOSTNAMES` to the exact comma-separated
   hostnames for that environment, without schemes, paths or ports.

Both keys absent leaves the baseline controls enabled, with no browser challenge.
One key missing, or required configuration missing, returns an unavailable
error. A verified challenge is required before mailing. Visitors can email
Kevin directly if challenge verification is unavailable.

Normal production delivery requires the existing `RESEND_API_KEY`. Development
and non-production Vercel deployments do not send either email. For other
preview hosts or a local production build, set `CONTACT_DISABLE_EMAILS=true`
and don't supply a production Resend key. Previews may show the form's
unavailable error if a real submit is attempted; they do not claim to have
sent an enquiry. The automated test below uses mock verification and mail
delivery only. Cloudflare's dummy secret response omits the action and uses a
fixed hostname, so it is intentionally unsuitable for the full success path.

Run the enquiry tests after `npm ci`:

```sh
build_dir=$(mktemp -d)
./node_modules/.bin/tsc --target es2022 --module node16 --types node \
  --skipLibCheck --outDir "$build_dir" src/lib/contact-request.ts src/lib/contact-rules.ts
CONTACT_TEST_BUILD="$build_dir/contact-request.js" node --test tests/contact-request.test.cjs
```

## Portfolio assets

The hero keeps the original carousel and image selection. Its nine images and
the 36-photo grid now use the versioned `portfolio/refresh-20261202/` prefix
on the existing photo CDN. Images are not committed to this public repository.

Before deploying, upload the `portfolio` folder from the S3 asset ZIP to the
root of the existing photo bucket. Do not upload the ZIP itself. Keep bucket
public access blocked and use the existing CloudFront setup. The manifest in
the ZIP lists the exact 45 object keys and SHA-256 checksums. Verify all objects
through the existing CloudFront domain before deployment. No existing object
keys need to be replaced or deleted.

For a local layout preview, upload the assets before starting `pnpm dev`;
the default CDN is the existing CloudFront distribution.
