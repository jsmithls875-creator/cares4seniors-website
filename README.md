# Cares4Seniors website

Static site (HTML, CSS, plain JavaScript modules) for Cares4Seniors, non-medical in-home care in Genesee County, Michigan. It runs on Wix Headless hosting and talks to Wix Bookings and Wix Forms from the browser.

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home |
| `services.html` | Consultations (live list of Wix Bookings services) |
| `service.html?slug=…` | Request form for one service |
| `pricing.html` | Hourly rate and Silver / Gold / Platinum plans |
| `availability.html` | Weekly open times from Wix Bookings |
| `ask-about-care.html` | Short inquiry form (the main call to action) |
| `companion-care.html`, `respite-care.html`, `home-from-hospital.html`, `transportation-errands.html`, `caregiver-relief.html` | One page per service |
| `404.html` | Page shown for a mistyped address (GitHub Pages) |
| `documents.html` | Paperwork overview |
| `privacy.html` | Privacy policy |

## Publishing

**cares4seniors.com** is served by GitHub Pages from the `main` branch of this repo (the `CNAME` file holds the domain; DNS is at Cloudflare). Merging to `main` publishes it; nothing else to do. Wix Bookings and Wix Forms keep working from there, because the pages call Wix's APIs directly.

The same files are also on the Wix Headless site **Cares4Seniors.com** (site ID `6e2fddfa-c5c7-4ade-bb94-024b0a771f25`) at its `wix-site-host.com` address. Every page's canonical tag points to cares4seniors.com, so search engines credit the domain. To update the Wix copy too, upload every file except `README.md`, `CNAME`, `robots.txt`, `sitemap.xml` and `404.html` (Wix makes its own); this replaces the whole Wix site:

1. `npx @wix/cli@latest login` (once per computer)
2. `npx @wix/cli@latest token` gives a 15-minute token
3. POST every file as multipart `files` to
   `https://www.wixapis.com/headless-business-setup/v1/headless-business/<site ID>/drop`
   with `Authorization: Bearer <token>`, each part's filename being its path in the repo.

Wix adds its own `wix-site-script` tag to each page when serving it; don't add it to the source.

## Things to know

- **Visitor statistics:** Cloudflare Web Analytics (no cookies), dashboard under Analytics → Web analytics in the Cloudflare account. The snippet is in each page's `<head>`.
- **Structured data:** `index.html` holds the LocalBusiness block (name, phone, hours, towns). Keep it in sync if hours, phone or towns change. `pricing.html` holds the FAQ block for "Paying for care".

- **Service slugs** in `app.js` and `availability.js` must match each service's *main* URL slug in Wix Bookings. Renaming a service in Wix changes its slug; if the calendar or consultation list goes blank, check these first.
- **Dated notices:** add `data-show-until="YYYY-MM-DD"` to any element (a holiday block, a date link) and `theme.js` hides it after that day, Michigan time.
- **`audit-fixes.css`** holds the Nov 2026 audit changes (readability, phone header, Alexis in the hero) and loads last on every page.
- Images (logo, Alexis's photo) are served from Wix Media (`static.wixstatic.com`); size them with the `/v1/fill/w_…,h_…/` URL suffix rather than uploading new files.
