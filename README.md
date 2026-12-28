# Kelley Properties – Website Redesign (Preview)

Modern rebuild of [kelleyproperty.com](https://www.kelleyproperty.com) using **Astro** + **Tailwind CSS**.
It's a fast static site with no database or server, and it's hosted free on GitHub Pages for customer review.

## Features

- Responsive, accessible design using the Kelley brand greens
- All 19 current listings migrated, with photos, amenities and nearby schools
- Rental search with instant filters (location, type, beds, baths, amenities) and an interactive map view
- Property pages with a photo gallery and lightbox, a location map, and an inquiry form
- Working forms: Service Request (same fields as the current site), Contact, Online Application and property inquiries
- Apply page with the existing Tenant and Co-Signer PDF applications
- About and Tropical Vacation Rentals pages
- SEO basics: per-page titles and descriptions, Open Graph tags and schema.org `RealEstateAgent`
- Legacy WordPress URLs (`/property/...`, `/search-properties/`, `/application/`, `/contact-us/`, and the
  `/property-city/`, `/property-type/`, `/property-feature/`, `/property-status/` and `/author/` archives)
  redirect to their new pages
- `sitemap-index.xml` and `robots.txt` are generated at build time

## Develop

```bash
npm install
npm run dev        # http://localhost:4321/
npm run build      # outputs dist/
npm run check      # type-check
node --test tests/listing-publication.test.mjs
```

Node 22+ is required.

## Editing listings

The Sveltia editor is at `/admin/` on the deployed site (include the repository prefix on the GitHub Pages
preview, for example `/kelleyproperty/admin/`). It manages rental properties, not vacation rentals.

### Sign in

The initial configuration supports a GitHub personal access token. The administrator needs write access to
the repository. In GitHub, create a **fine-grained** token limited to this repository with **Contents: read and
write** and **Pull requests: read and write**. Select **Sign In Using Access Token** in the editor and paste
the token there, not into the repository or a support message. Sveltia stores the token in browser storage:
use a trusted device, sign out when appropriate, and revoke the token in GitHub if it may have been exposed.
Branch protection must allow the administrator to create and merge the editor's pull requests.

For normal GitHub sign-in without a personal token, deploy the
[Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) in a Cloudflare account and install
its GitHub App on this repository. Follow its setup instructions, restrict the allowed site domains, and
store its client secret in Cloudflare's secret storage. Then set `backend.base_url` to the Worker URL and
change `backend.auth_methods` to `[oauth]` in `public/admin/config.yml`. The Worker and GitHub App must be
set up by an authorized account owner; the URL and credentials are not included here.

### Manage a listing

1. Select **Rental listings**, then **New** or an existing listing. Enter the details and description.
   The listing's slug determines its URL; avoid changing the slug of an existing listing.
2. Add photos in **Photos** and drag them into order. The first is the cover. Map coordinates are optional;
   enter both latitude and longitude to show a map pin.
3. **Available to rent** is separate from **Publication**. Set Publication to `published` to show the
   listing, or `draft`/`archived` to hide it from public listings and direct listing URLs.
4. Save the editor draft, then use **Publish** to merge the change. Incomplete drafts can be saved on an
   editorial branch, but must pass validation before publication. Deleting a listing also requires
   confirming the deletion and publishing the resulting change.
5. Publishing starts the GitHub Actions deployment. Changes appear only after it succeeds; check the
   repository's **Actions** tab for errors. If it fails, the previous version remains live.

Hidden listings and deleted files are not private: GitHub repository access, Git history, previously
published images, caches, and search engines may retain their content. A deletion does not erase history;
an administrator can recover an earlier version from Git. Do not put confidential information in listings.

Each listing is a Markdown file in `src/content/properties/`; photos live in
`src/assets/properties/<listing>/`. Existing listings default to published when the publication field is
absent. Images are resized and converted to WebP at build time. Changes made in the editor are remote Git
changes, so pull them before making local changes.

Company details (phone, hours, address, navigation, vacation rentals) are in `src/data/site.ts`.

`scripts/import-content.mjs` is the one-time import from the old WordPress site. It reads `scripts/raw-properties.json`.

## Forms

Forms post to [Web3Forms](https://web3forms.com), a free service that emails each submission.

1. Get a free access key at web3forms.com, using the email address that should receive submissions.
2. Add it as a repository secret named `WEB3FORMS_KEY`, or set `PUBLIC_WEB3FORMS_KEY` in a local `.env` file.

Without a key, forms run in **preview mode**: they validate and show a success message, but nothing is sent.

## Deploy (GitHub Pages)

`.github/workflows/deploy.yml` builds the site on every push to `main` and publishes it to the `gh-pages` branch.
In **Settings → Pages**, set the source to **Deploy from a branch → `gh-pages` / root**.

| Repository variable `CUSTOM_DOMAIN` | Build |
|---|---|
| not set | **Preview** at `https://<owner>.github.io/<repo>/`, with a "Design preview" banner and `noindex` |
| `www.kelleyproperty.com` | **Production** at the domain root: no banner, indexable, and a `CNAME` file is published |

`PUBLIC_PREVIEW=false` turns off the banner and `noindex` (CI sets it from `CUSTOM_DOMAIN`).
The step-by-step move from InMotion is in [docs/LAUNCH.md](docs/LAUNCH.md).

## Notes

- Street addresses and map pins come from the original listing pages. Two original pins pointed to a placeholder location, so those two were geocoded from their addresses instead.
- Vacation rental photos and details come from Kelley's own VRBO listings (`src/data/site.ts`, `src/assets/vacation/`). Ratings and review counts are a snapshot, so refresh them before launch.
- The Grande Caribe A-9 and Sunset Caribe #1–3 VRBO links on the original site no longer open a listing. Grand Caribe CH-4 used the same link as Truman Treasure. For these Belize condos the new site asks guests to call instead.
- Map tiles come from © OpenStreetMap contributors.
