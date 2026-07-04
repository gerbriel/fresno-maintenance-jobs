# 🔧 Fresno / Clovis Maintenance Jobs

A tiny, free scraper that finds **in-person maintenance & facilities jobs paying $25/hr and up**
in the Fresno/Clovis area and publishes them as a clean, phone-friendly web page.

Built for a hands-on maintenance technician (industrial/facilities repair, welding, forklift/OSHA,
electrical & plumbing). It runs itself **once a day in GitHub Actions** and posts the results to a
**GitHub Pages** URL — so there's a single link to bookmark, and nothing to install.

- ✅ Web page (tap-to-apply, filter/sort on the page) + downloadable CSV spreadsheet
- ✅ Filters to the Fresno/Clovis area, drops remote & off-topic (software/medical/sales) roles
- ✅ Understands pay — converts annual salaries to hourly, keeps only $25/hr+ (jobs with no
  posted pay are kept but clearly flagged)
- ✅ Zero dependencies, zero servers, zero cost

---

## How it works

```
GitHub Actions (daily)  →  node src/index.js  →  public/index.html + jobs.csv  →  GitHub Pages
```

Sources (each is optional and fails gracefully — the run continues if one is down):

| Source | Needs a key? | Notes |
|---|---|---|
| **Adzuna** | Yes — free, ~2 min | Best salary filtering. |
| **JSearch** (RapidAPI) | Yes — free tier | **Widest coverage** — aggregates Google for Jobs (Indeed, LinkedIn, ZipRecruiter, Glassdoor). |
| **USAJobs** | Yes — free | Federal maintenance roles (VA hospital, federal buildings). |
| **EdJoin** | No | Local school-district maintenance/custodial/grounds (Fresno & Clovis Unified). Best-effort scrape. |
| **NEOGOV** | No | Local government jobs — City of Fresno, City of Clovis, Fresno County (pension, very in-person). Best-effort scrape. |

Without any keys, the site still publishes a clearly-labeled **sample** page so it's never blank.
Add at least the **Adzuna** or **JSearch** key for real results.
Add the Adzuna key for real results.

---

## One-time setup (about 10 minutes)

### 1. Push this project to a new GitHub repo
See the exact commands your assistant gave you, or:
```bash
git remote add origin https://github.com/<you>/fresno-maintenance-jobs.git
git push -u origin main
```

### 2. Turn on GitHub Pages
Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### 3. Add the free Adzuna key (recommended)
1. Sign up at **https://developer.adzuna.com/** and create an app.
2. Repo → **Settings → Secrets and variables → Actions → New repository secret**, add:
   - `ADZUNA_APP_ID`
   - `ADZUNA_APP_KEY`

*(Recommended)* For the widest coverage (Indeed/LinkedIn/ZipRecruiter via Google for Jobs), get a
free key at https://rapidapi.com/letscrape-6bRBa3QguO5/api/jsearch and add `JSEARCH_RAPIDAPI_KEY`.

*(Optional)* For federal jobs, get a key at https://developer.usajobs.gov/APIRequest and add
`USAJOBS_EMAIL` and `USAJOBS_KEY` the same way.

*(No key needed)* EdJoin (local school-district jobs) runs automatically.

### 4. Run it
Repo → **Actions → “Scrape & publish jobs” → Run workflow**. After it finishes, your page is at:
```
https://<you>.github.io/fresno-maintenance-jobs/
```
It then refreshes automatically every morning at 6 AM Pacific. Bookmark that link and send it to
your brother.

---

## Run it locally

```bash
npm run demo    # offline: builds public/ with sample data so you can see the layout
npm run scrape  # real run (reads ADZUNA_APP_ID etc. from your shell env)
npm test        # unit tests for the filtering / wage / rendering logic
open public/index.html
```

---

## Tuning

Everything lives in **`src/config.js`**:

- `minHourly` — the pay floor (default **25**).
- `includeUnknownWage` — keep jobs that don't post a wage (default **true**).
- `location.distanceMiles` — how far from Fresno to search (default **40**).
- `searchTerms` / `relevanceKeywords` / `negativeKeywords` — what counts as a maintenance job.

Add a new job source by dropping a file in `src/sources/` that exports `name`, `enabled()`, and
`fetchJobs()` (returning the shape in `src/normalize.js`), then add it to the list in
`src/index.js`.

---

_Always verify a listing before applying, and never pay a fee to apply for a job._
