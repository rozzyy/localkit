# Development Plan — LocalKit

Mirrors the dotlint workflow: Spec → Plan → build in phases with review
checkpoints → deploy (GitHub + Vercel) → portfolio.

## Phase 0: De-risk Spike — ✅ DONE (2026-12-07)
The whole project hinges on WASM working in the browser for both image and PDF.
- [x] `wasm-pack build --target web` produces a loadable module (840KB wasm)
- [x] Image spike: PNG decoded, resized, re-encoded to valid JPEG in-browser
- [x] **PDF spike (riskiest):** `lopdf` merges 2 PDFs in-browser → valid 2-page `%PDF-1.4`.
      **No JS fallback needed — Rust/WASM handles PDF.**
- [x] Final tech set locked (see below)

**Exit gate PASSED:** both image + PDF ops run end-to-end in a real browser via Rust WASM.

### Locked tech decisions (Phase 0)
- `image` 0.25 (features: jpeg, png, webp) — compiles & runs in WASM. JPEG quality via `JpegEncoder::new_with_quality`.
- `lopdf` 0.34 with **`nom_parser`** feature. NOT `pom_parser` (has an internal compile bug in 0.34.0).
- `printpdf` dropped from spike to avoid `image`-version conflict; images→PDF (Phase 3) will embed via lopdf or a vetted path — decide in Step 3.1.
- Build: `wasm-pack build --target web`. Release profile opt-level="z" + lto → 840KB.
- wasm-pack 0.13.1 installed (newer 0.15.1 exists; fine).

## Phase 1: Project Scaffolding
### Step 1.1 — Repo + structure
- Create `wasm/` Rust crate + `web/` Next.js app (App Router, TS, Tailwind, static export)
- Add shadcn/ui; set up Web Worker + lazy WASM loader (`lib/wasm.ts`, `lib/worker.ts`)
- Write CLAUDE.md for future dev sessions
### Step 1.2 — Shared tool shell
- `ToolShell` component: dropzone + controls slot + result slot + "processed locally" note
- `FileDropzone` (drag-drop + picker, multi-file, type guard)
- `ResultCard` (preview, before/after, download button, ZIP for batch)
- Worker message protocol: `{tool, bytes, options}` → `{ok, bytes, meta}` / `{error}`

## Phase 2: Image Tools (Rust/WASM)
### Step 2.1 — WASM image_ops
- Exports: `compress(bytes, format, quality, targetBytes?)`, `resize(bytes, w, h, keepAspect, crop?)`, `convert(bytes, toFormat)`, `strip_metadata(bytes)`
- Use `image` crate; return encoded bytes + out size
- "Compress to target size": binary-search quality to hit target KB
### Step 2.2 — Compress Image page (`/compress-image`)
- Quality slider + target-size mode; before/after; batch → ZIP; strip-EXIF toggle
- Verify: 3MB JPG → <200KB, visual check, no upload (Network tab empty)
### Step 2.3 — Resize/Crop page (`/resize-image`)
- W/H inputs + aspect lock; presets; draggable crop box
### Step 2.4 — Convert page (`/convert-image`)
- JPG/PNG/WebP matrix; batch → ZIP; transparency handling

## Phase 3: PDF Tools
(Using Rust/WASM if Phase 0 passed, else `pdf-lib` JS — still client-side.)
### Step 3.1 — pdf_ops (merge, images→pdf)
- `merge(pdfs: Vec<bytes>) -> bytes`
- `images_to_pdf(images, pageSize, orientation) -> bytes`
### Step 3.2 — Merge PDF page (`/merge-pdf`)
- Multi-add, drag reorder, merge, download
### Step 3.3 — Images→PDF page (`/image-to-pdf`)
- Multi-add images, drag reorder, page size + orientation, download

## Phase 4: Landing + Polish
### Step 4.1 — Landing / tool directory
- Hero (privacy headline), 5-tool grid, "how it works", why-private, footer
### Step 4.2 — Polish
- Loading states, errors (wrong file type, corrupt file), empty states
- Mobile layout pass; a11y (labels, focus, keyboard)
- SEO: per-tool `<title>`/meta/OG, sitemap, descriptive copy per page
- (Nice-to-have) PWA service worker for offline

## Build status (2026-12-07)
- Phase 1 scaffolding ✅ — Next 16 (App Router, TS, Tailwind v4, static export), Web Worker + lazy WASM loader, shared ToolShell/FileDropzone.
- Phase 2 image tools ✅ — compress (quality + target-size), resize (+presets), convert (batch→ZIP via fflate). Verified in prod build.
- Phase 3 PDF tools ✅ — merge (lopdf), images→PDF (lopdf + DCTDecode JPEG embed). Verified: merged /Count correct, images embed.
- Phase 4 landing + SEO ✅ — hero, tool grid, how-it-works, per-tool metadata, sitemap + robots.
- All 5 tools verified end-to-end in a real browser against the production static export.

### Deviations from spec (noted for review)
- **Crop** (draggable box) deferred to v2 — resize ships dimensions + presets (aspect preserved). Keeps MVP on time.
- **Reorder** uses up/down + remove buttons instead of drag-drop (simpler, reliable, a11y-friendly). Drag is a v2 nicety.
- **shadcn/ui** skipped — lean custom Tailwind components (fewer deps on Tailwind v4). Same look, less friction.
- **WebP encode** is lossless (the `image` crate's encoder) — noted in UI.
- **Merge** leaves orphaned original Pages nodes in the object table (harmless; Root→Pages/Count is correct). Clean up in v2.
- WASM artifacts are committed under `web/public/wasm/` so Vercel only runs `next build` (no Rust toolchain needed in CI).

## Phase 5: Deploy (dotlint workflow)
- Push to GitHub `github.com/rozzyy/localkit`
- Vercel project, static export build; connect subdomain (e.g. `localkit.tanyadev.my.id` via Cloudflare — reuse the vercel-domain-via-cloudflare skill)
- Verify: all 5 tools work on production; Network tab shows zero file upload; Lighthouse pass

## Phase 6: Portfolio
- Screenshots (incl. the "zero upload" Network-tab proof shot)
- Short demo GIF of compress + images→PDF
- Portfolio write-up: problem → private local solution → Rust/WASM result
- Add to Upwork (user publishes; I draft)

---

## Review Checkpoints

### After Phase 0 (Feasibility)
- [ ] Image round-trip works in-browser via WASM
- [ ] PDF merge works in-browser (WASM or JS fallback decided + recorded)
- [ ] Final tech set locked in SPEC.md

### After Phase 2 (Image tools)
- [ ] Compress-to-target hits size reliably without destroying quality
- [ ] Large files (10–20MB) don't freeze UI (Web Worker confirmed)
- [ ] No network requests carry file data (DevTools verified)
- [ ] Batch ZIP download works

### After Phase 3 (PDF tools)
- [ ] Merged PDF opens correctly in Preview/Acrobat
- [ ] Images→PDF: correct page size/orientation, images not distorted
- [ ] Still fully client-side

### After Phase 4/5 (Quality + Deploy)
- [ ] Each tool has its own SEO page (title/meta/OG)
- [ ] Mobile works (compress a photo on a phone)
- [ ] a11y basics pass
- [ ] Production: zero upload verified; Lighthouse perf/SEO good
- [ ] Graceful errors on bad input, no crashes

### Security/Privacy Review
- [ ] No upload endpoint exists anywhere
- [ ] No analytics sends file contents
- [ ] CSP restricts connections; fonts self-hosted/preloaded
- [ ] Clear user-facing statement: files stay on device

## Estimated Time
| Phase | Effort |
|-------|--------|
| 0: Spike | 1 hr |
| 1: Scaffolding | 1–2 hr |
| 2: Image tools | 3–4 hr |
| 3: PDF tools | 2–3 hr |
| 4: Landing + polish | 2–3 hr |
| 5: Deploy | 1 hr |
| 6: Portfolio | 1 hr |
| **Total** | **~11–15 hr** |

## Open Decisions (confirm before Phase 1)
1. **Brand/name** — "LocalKit" ok, or pick another? (affects repo + domain)
2. **Subdomain** — host at `localkit.tanyadev.my.id`, or another domain?
3. **MVP tools** — keep the 5 as specced, or swap one?
