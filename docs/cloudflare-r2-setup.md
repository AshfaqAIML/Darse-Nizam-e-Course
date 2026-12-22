# Cloudflare R2 Setup & Streaming Guide

This guide configures **Cloudflare R2** for zero-egress storage of heavy Dars-e-Nizami PDFs (classical Arabic *Matn*, multi-volume Urdu *Shuruhat*, and past papers) with:

- **Direct browser `PUT` uploads** via 10-minute presigned URLs (bypasses serverless body size limits).
- **HTTP byte-range streaming** so `pdfjs-dist` (Prompt 5) loads large books page-by-page without downloading the entire file upfront.

---

## 1. Create the R2 Bucket

1. Open the **Cloudflare Dashboard** → **R2 Object Storage**.
2. Click **Create bucket**.
3. Name it `dars-e-nizami-books` (or match your `R2_BUCKET_NAME` env var).
4. Leave location on **Automatic** (or pick the closest region).

---

## 2. Attach a Custom Domain (Recommended for CDN & Byte-Range Streaming)

1. Inside the bucket, open **Settings** → **Public access** → **Custom Domains**.
2. Click **Connect Domain** and attach a subdomain such as `books.yourdomain.com`.
3. Wait for status **Active**. Set this value as `NEXT_PUBLIC_R2_PUBLIC_URL`:
   ```env
   NEXT_PUBLIC_R2_PUBLIC_URL=https://books.yourdomain.com
   ```
   *(For initial local testing before attaching a custom domain, you can temporarily enable the `r2.dev` public URL under **Public Development URL**.)*

---

## 3. Configure the R2 Bucket CORS Policy (Copy-Paste JSON)

Inside the bucket, open **Settings** → **CORS Policy** → **Edit CORS Policy**, replace the placeholders with your actual Cloudflare Pages and custom domains, and save:

```json
[
  {
    "AllowedOrigins": [
      "https://your-production-domain.com",
      "https://your-project.pages.dev",
      "http://localhost:3000"
    ],
    "AllowedMethods": [
      "GET",
      "HEAD",
      "PUT"
    ],
    "AllowedHeaders": [
      "Content-Type",
      "Range",
      "If-None-Match",
      "If-Modified-Since"
    ],
    "ExposeHeaders": [
      "Accept-Ranges",
      "Content-Range",
      "Content-Length",
      "ETag",
      "Content-Type"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

### Why each field matters
- **`PUT`**: Permits direct browser uploads from the Admin Uploader using the presigned URL returned by `POST /api/storage/presign`.
- **`GET` & `HEAD`**: Required by PDF.js to inspect total file size and stream individual pages.
- **`AllowedHeaders` (`Range`, `If-None-Match`, `If-Modified-Since`)**: Lets PDF.js send HTTP byte-range and conditional cache requests across origins.
- **`ExposeHeaders` (`Accept-Ranges`, `Content-Range`, `Content-Length`, `ETag`)**: Without exposing these headers in CORS, browsers hide them from JavaScript and PDF.js falls back to downloading the full PDF instead of streaming page-by-page.
- **`Content-Type` on `PUT`**: Because `lib/r2.ts` signs `ContentType: "application/pdf"`, the browser upload request must send `Content-Type: application/pdf`.

---

## 4. Create a Scoped R2 API Token

1. In **R2 Object Storage** → **Manage R2 API Tokens** → **Create API token**.
2. Permissions: **Object Read & Write**.
3. Specify bucket(s): select **Apply to specific buckets only** → `dars-e-nizami-books`.
4. Copy the generated credentials into `.env.local` (local dev) and **Cloudflare Pages → Settings → Environment Variables** (production):
   - `R2_ACCOUNT_ID`
   - `R2_ACCESS_KEY_ID`
   - `R2_SECRET_ACCESS_KEY`
   - `R2_BUCKET_NAME=dars-e-nizami-books`
   - `NEXT_PUBLIC_R2_PUBLIC_URL=https://books.yourdomain.com`
   - Optional: `R2_MAX_UPLOAD_MB=250`

Never prefix `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `ADMIN_PASSWORD`, or `SESSION_SECRET` with `NEXT_PUBLIC_`.

---

## 5. Enable `nodejs_compat` on Cloudflare Pages

`@aws-sdk/client-s3` runs cleanly on the Cloudflare Pages Edge Runtime when the `nodejs_compat` compatibility flag is active:

1. In **Cloudflare Pages** → select your project → **Settings** → **Runtime** (or **Functions**) → **Compatibility flags**.
2. Add `nodejs_compat` to both **Production** and **Preview**.
3. For local preview with Wrangler, include `compatibility_flags = ["nodejs_compat"]` in `wrangler.toml` (added in Prompt 7).

---

## 6. Recommended Cloudflare Cache Rule (Custom Domain)

To accelerate repeated PDF reads while allowing clean replacements without year-long stale caches, create a **Cache Rule** on `books.yourdomain.com`:

- **Match**: Hostname equals `books.yourdomain.com` and URI Path starts with `/books/`
- **Cache eligibility**: Eligible for cache
- **Edge TTL**: Ignore cache-control header and use `1 day` (or `7 days` once PDFs are finalized)
- **Browser TTL**: `4 hours`

Whenever you replace a PDF at the same deterministic object key, purge that single URL under **Caching → Configuration → Purge by URL**.

---

## 7. Quick Verification (`curl`)

After uploading your first PDF (e.g. `books/year-2/semester-3/fiqh/mukhtasar-al-quduri-matn.pdf`):

### Verify HTTP Byte-Range Streaming (`206 Partial Content`)
```bash
curl -sS -D - -o /dev/null \
  -H "Range: bytes=0-1023" \
  "https://books.yourdomain.com/books/year-2/semester-3/fiqh/mukhtasar-al-quduri-matn.pdf"
```
Expected headers:
- `HTTP/2 206`
- `accept-ranges: bytes`
- `content-range: bytes 0-1023/...`
- `content-length: 1024`

### Verify CORS Preflight (`PUT` & `Range`)
```bash
curl -sS -D - -o /dev/null -X OPTIONS \
  -H "Origin: https://your-production-domain.com" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: Range" \
  "https://books.yourdomain.com/books/year-2/semester-3/fiqh/mukhtasar-al-quduri-matn.pdf"
```
Expected headers include `access-control-allow-origin` and `access-control-expose-headers` listing `Accept-Ranges, Content-Range, Content-Length`.
