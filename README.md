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
| `documents.html` | Paperwork overview |
| `privacy.html` | Privacy policy |

## Things to know

- **Service slugs** in `app.js` and `availability.js` must match each service's *main* URL slug in Wix Bookings. Renaming a service in Wix changes its slug; if the calendar or consultation list goes blank, check these first.
- **Dated notices:** add `data-show-until="YYYY-MM-DD"` to any element (a holiday block, a date link) and `theme.js` hides it after that day, Michigan time.
- **`audit-fixes.css`** holds the Nov 2026 audit changes (readability, phone header, Alexis in the hero) and loads last on every page.
- Images (logo, Alexis's photo) are served from Wix Media (`static.wixstatic.com`); size them with the `/v1/fill/w_…,h_…/` URL suffix rather than uploading new files.
