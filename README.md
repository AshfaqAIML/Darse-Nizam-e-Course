# Dars-e-Nizami LMS (3-Year Hanafi-Barelvi Study Workspace)

A production-ready Next.js (App Router, TypeScript, Tailwind CSS, Zustand) Learning Management System for a 3-year intensive Hanafi-Barelvi Dars-e-Nizami syllabus (35 classical texts across 6 semesters), featuring paired RTL Arabic *Matn* + Urdu *Sharh* PDF reading, embedded YouTube Dars playlists, personal *Takrar* notes, direct Cloudflare R2 PDF storage, and GitHub-as-Backend persistence.

## Architecture

| Layer | Technology | Role |
| --- | --- | --- |
| **Frontend & UI** | Next.js 14 (App Router), TypeScript, Tailwind CSS, Zustand | Dashboard, Year/Semester explorer, RTL `Amiri` + `Noto Nastaliq Urdu` typography, Split-Pane PDF Reader |
| **Hosting & API** | Vercel (GitHub CI/CD, Node.js Serverless Functions) | Hosts SSR/SSG pages and protected API routes (`/api/admin/*`, `/api/storage/*`, `/api/curriculum/*`, `/api/progress`) |
| **Backend / CMS** | GitHub Repository + GitHub REST API | Stores `data/dars_e_nizami_curriculum.json` on `main` and mutable `data/progress.json` on `study-data` |
| **PDF Storage CDN** | Cloudflare R2 + Custom Domain | Zero-egress storage (10 GB free tier) with presigned browser uploads (up to 250 MB) and HTTP `206` byte-range streaming |

---

## 1. Local Development Setup

1. Install dependencies and copy `.env.example` to `.env.local`:
   ```powershell
   npm install
   Copy-Item .env.example .env.local
   ```
2. Generate a random 64-character `SESSION_SECRET` in PowerShell and paste it into `.env.local`:
   ```powershell
   [Convert]::ToHexString((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
   ```
3. Fill in your GitHub PAT, Cloudflare R2 credentials, and `ADMIN_PASSWORD` in `.env.local`.
4. Ensure `data/dars_e_nizami_curriculum.json` is present, copy the PDF.js worker, and start the dev server:
   ```powershell
   node scripts/copy-pdf-worker.mjs
   npm run dev
   ```
5. Open `http://localhost:3000`.

---

## 2. GitHub Fine-Grained PAT Setup

1. Open **GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Set a descriptive name (e.g. `dars-e-nizami-lms-vercel`) and expiration date.
3. **Repository access:** Select **Only select repositories** → pick `AshfaqAIML/Darse-Nizam-e-Course`.
4. **Repository permissions:**
   - **Contents:** `Read and write` *(required to commit `data/dars_e_nizami_curriculum.json` and `data/progress.json`, and to auto-create the `study-data` branch on first progress sync)*
   - Leave all other permissions on **No access**.
5. Copy the token into `GITHUB_TOKEN` (never commit tokens to Git).
6. Keep `GITHUB_DATA_BRANCH=study-data` set. `vercel.json` sets `"git.deploymentEnabled.study-data": false` so saving study progress every time you turn a page **never triggers unnecessary Vercel builds**.

---

## 3. Cloudflare R2 Bucket, Custom Domain & CORS Setup

Follow [`docs/cloudflare-r2-setup.md`](docs/cloudflare-r2-setup.md) for full details:

1. Create an R2 bucket (e.g., `dars-e-nizami-books`).
2. Attach a public custom domain (`books.yourdomain.com`) or temporarily enable the `r2.dev` public URL, and set `NEXT_PUBLIC_R2_PUBLIC_URL`.
3. Create a bucket-scoped R2 API token (**Object Read & Write** on `dars-e-nizami-books` only) and copy `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`.
4. Paste the CORS JSON from `docs/cloudflare-r2-setup.md` into **R2 Bucket → Settings → CORS Policy**, listing your live `https://<your-project>.vercel.app` origin, custom domain, and `http://localhost:3000`.

---

## 4. Deploy by Importing to Vercel from GitHub

1. Open [Vercel](https://vercel.com) → **Add New… → Project** → **Import Git Repository** → select `AshfaqAIML/Darse-Nizam-e-Course`.
2. Framework Preset: **Next.js** (auto-detected). Leave Build Command (`npm run build` — automatically invokes `prebuild` to copy `pdf.worker.min.mjs`) and Output Directory at defaults.
3. Expand **Environment Variables** and add every variable from `.env.example`:
   - `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH` (`main`), `GITHUB_DATA_BRANCH` (`study-data`), `GITHUB_TOKEN`
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `NEXT_PUBLIC_R2_PUBLIC_URL`, `R2_MAX_UPLOAD_MB` (`250`)
   - `ADMIN_PASSWORD`, `SESSION_SECRET`
4. Click **Deploy**.
5. After the first deployment finishes, copy your live `https://<your-project>.vercel.app` domain into your **Cloudflare R2 CORS Policy** `AllowedOrigins` list.
   *(If you later change `NEXT_PUBLIC_R2_PUBLIC_URL`, trigger a Vercel redeploy so the Content-Security-Policy header built in `next.config.mjs` picks up the new R2 origin.)*

---

## 5. Security Audit Summary

- **Strict Auth on Mutating Routes:** All `POST`, `PATCH`, and `DELETE` endpoints (`/api/storage/presign`, `/api/storage/delete`, `/api/curriculum/book`, `/api/progress`) enforce same-origin validation and HMAC-SHA256 signed HTTP-only admin cookies (`requireAdminSession`), with constant-time SHA-256 password verification on `/api/admin/login`.
- **Safe Error Handling:** API routes return sanitized messages with `Cache-Control: no-store` and never leak tokens, R2 secrets, or internal stack traces.
- **Hardened Security Headers (`next.config.mjs`):** Configures `Content-Security-Policy` (allowing Cloudflare R2, Google Fonts, `youtube-nocookie.com` embeds, and same-origin PDF worker), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and production `Strict-Transport-Security`.
- **PDF.js Hardening:** `isEvalSupported: false` and same-origin `/pdf.worker.min.mjs` prevent PDF JavaScript execution while maintaining 256 KB HTTP range streaming.

---

## 6. End-to-End Manual QA Checklist

Run through these checks after your Vercel deployment goes live:

- [ ] **Health Check:** Visit `https://<your-app>.vercel.app/api/health` → expect `{"status":"ok","runtime":"nodejs",...}`.
- [ ] **Auth Protection:** Send an unauthenticated `PATCH /api/progress` or `POST /api/storage/presign` → expect `HTTP 401`.
- [ ] **Admin Sign-In:** Visit `/admin` → confirm automatic redirect to `/admin/login` → sign in with `ADMIN_PASSWORD` → confirm `/api/health` now shows `auth: true`, `github: true`, `r2: true`.
- [ ] **Direct R2 PDF Upload:** Open any book in `/admin`, drop a test PDF into **Arabic Matn PDF** → confirm client-side page count detection, real-time upload progress bar, and zero CORS errors.
- [ ] **Byte-Range Streaming:** Run the `curl -H "Range: bytes=0-1023"` check from `docs/cloudflare-r2-setup.md` against the uploaded R2 URL → confirm `HTTP/2 206` and `accept-ranges: bytes`.
- [ ] **GitHub Syllabus Commit:** Click **Save & Commit to GitHub** → confirm a new commit on `main` updating `data/dars_e_nizami_curriculum.json` with the R2 URL and page count.
- [ ] **Split-Pane Reader:** Open `/study/[bookId]` → confirm Arabic *Matn* renders on the right, Urdu *Sharh* on the left, draggable divider works on desktop, tabbed view works on mobile, and **Sepia / Night** reading filters toggle cleanly.
- [ ] **Dars Player & Takrar Notes:** Open the **Dars** drawer, test a `youtube-nocookie.com` embed and **+1 Completed Lesson**; switch to **Takrar Notes**, toggle **RTL + Urdu/Arabic**, type sample notes, and verify **Preview**.
- [ ] **Cross-Device Progress Sync (`study-data`):** Turn a few pages in the *Matn* pane → wait 2 seconds for `"Saved to GitHub"` → verify `data/progress.json` appears on the `study-data` branch (and confirm Vercel did **not** trigger a new build) → open the site on a second browser/phone and confirm page position and notes restore automatically.
- [ ] **Backup Export:** Visit `/library` and confirm **Export Syllabus JSON**, **Full Backup**, and **Progress Only** download valid UTF-8 JSON with Arabic/Urdu titles intact.
