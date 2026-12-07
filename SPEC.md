# LocalKit — Fast, Private File Tools That Run Entirely in Your Browser

> Working brand name: **LocalKit** (provisional — can change before launch; need to confirm a free domain/name).

## Vision
A collection of small, focused image & PDF tools that process files **100% in the
browser** using Rust compiled to WebAssembly. Files never leave the user's device —
no upload, no server, no tracking. Fast, free, no limits, works offline.

## The One Promise
**"Your files never leave your device."**
Every other online image/PDF tool uploads your file to their server. LocalKit does
all the work locally in WASM. This is the core differentiator and the headline.

## Target User
Anyone who needs to quickly fix a file and cares (or should care) about privacy:
- Job seekers compressing a photo/PDF to meet an upload size limit
- Developers & designers converting/resizing images
- Regular people merging PDFs or turning photos into a PDF
- People handling sensitive documents (IDs, contracts) who don't want to upload them

## Why This Beats "Just Ask ChatGPT" / Other Online Tools
- ChatGPT can't process your local binary files into a downloadable result with zero friction.
- Other online converters **upload your file to their servers** — privacy risk, size limits, watermarks, ads.
- LocalKit: no upload, no account, no watermark, no daily limit, works offline (PWA).
- Rust→WASM = fast and memory-efficient even for large files.

---

## MVP Scope (v1) — 5 tools, all light & client-side

Each tool is its own page (good for SEO) sharing one WASM core.

### 1. Compress Image  (`/compress-image`)
- Input: JPG / PNG / WebP (drag-drop or picker, multiple files)
- Controls: quality slider; **"compress to target size"** mode (e.g. "under 200 KB")
- Output: before/after size, preview, download (single or ZIP for batch)
- Killer use case: "photo must be < 200 KB for the application form"

### 2. Resize / Crop Image  (`/resize-image`)
- Set width/height (lock aspect ratio toggle)
- Preset sizes: Instagram square/portrait/story, thumbnail, passport-ish, custom
- Crop with draggable box
- Output: preview + download

### 3. Convert Image Format  (`/convert-image`)
- JPG ↔ PNG ↔ WebP (AVIF decode optional; encode may be deferred)
- Batch convert → ZIP
- Preserve or strip transparency as appropriate

### 4. Merge PDF  (`/merge-pdf`)
- Add multiple PDFs, reorder by drag, merge into one
- Output: single downloadable PDF

### 5. Images → PDF  (`/image-to-pdf`)
- Add multiple images, reorder, choose page size (A4/Letter/fit-to-image) & orientation
- Output: one PDF

### Cross-cutting (all tools)
- Everything runs in a **Web Worker** so the UI never freezes.
- WASM module loaded **lazily** per tool (don't ship it on the landing page).
- No network calls after the page loads (verifiable in devtools).
- Strip EXIF/metadata option on image tools (privacy bonus, cheap to add).

---

## Non-Goals (v1) — deferred to v2
These are the most-wanted but heaviest; building them in v1 risks slipping.
- **Remove background** (needs an ML model in-browser — WASM/ONNX, heavy)
- **Compress PDF** (complex PDF object/image re-encoding)
- **PDF password add/remove** (encryption handling)
- **Split PDF / reorder-delete-rotate pages** (v2 — moderate)
- **PDF → image** (needs a PDF renderer in WASM — heavy)
- Accounts, history, cloud sync (never — defeats the privacy promise)

> Rule: if a feature needs a server or a big ML model, it does NOT go in v1.

---

## Technical Decisions

### Architecture
```
Browser (no backend)
  Next.js (App Router, static export) ──► hosted on Vercel (static)
       │
       ├─ /compress-image, /resize-image, ... (one route per tool, SEO pages)
       │
       └─ Web Worker ──► WASM module (Rust via wasm-pack)
                              ├─ image ops  (crate: `image`)
                              └─ pdf ops    (crate: `lopdf` / `printpdf`)
```
- **No backend at all.** Fully static site + client-side WASM. Hosting is effectively free and infinitely scalable.
- Static export (`output: 'export'`) so it can go on any static host / CDN.

### Rust → WASM
| Concern | Choice |
|---------|--------|
| Build | `wasm-pack build --target web` |
| Image decode/encode/resize | `image` crate (compiles to WASM, mature) |
| Image quality/compress | `image` + `mozjpeg`-style params where available; quality param for JPEG/WebP |
| ZIP batch output | `zip` crate (WASM-friendly) or JS `fflate` on the JS side |
| PDF merge / image→PDF | `lopdf` (merge) and/or `printpdf` (image→PDF) — **verify WASM build in Step 0** |
| JS↔WASM glue | `wasm-bindgen`, pass bytes as `Uint8Array` |

> **Risk flag:** PDF crates in WASM are the riskiest unknown. Phase 0 includes a
> spike to confirm `lopdf`/`printpdf` compile and run in-browser. If they don't,
> fallback: use a vetted JS lib (`pdf-lib`) for PDF tools and keep Rust/WASM for
> image tools. Either way the privacy promise holds (still client-side).

### Frontend
| Concern | Choice |
|---------|--------|
| Framework | Next.js 15 App Router, TypeScript, static export |
| Styling | Tailwind + shadcn/ui |
| Workers | Run WASM in a Web Worker; Comlink or plain postMessage |
| Downloads | Blob + object URL; batch as ZIP |
| PWA | Service worker for offline use (Phase 2 nice-to-have) |

### Privacy / Security
- No analytics that send file data. If any analytics, privacy-friendly + no file contents.
- No file ever sent over network — enforced by having no upload endpoint at all.
- CSP that disallows unexpected connections; fonts self-hosted or preloaded.

---

## Project Structure
```
localkit/
├── SPEC.md
├── PLAN.md
├── README.md
├── wasm/                      # Rust crate -> WASM
│   ├── Cargo.toml
│   └── src/
│       ├── lib.rs             # wasm-bindgen exports
│       ├── image_ops.rs       # compress, resize, convert
│       └── pdf_ops.rs         # merge, images->pdf
├── web/                       # Next.js app (static export)
│   ├── package.json
│   ├── next.config.ts         # output: 'export'
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx           # landing / tool directory
│   │   ├── compress-image/page.tsx
│   │   ├── resize-image/page.tsx
│   │   ├── convert-image/page.tsx
│   │   ├── merge-pdf/page.tsx
│   │   └── image-to-pdf/page.tsx
│   ├── components/
│   │   ├── FileDropzone.tsx
│   │   ├── ToolShell.tsx      # shared layout: dropzone + controls + result
│   │   ├── ResultCard.tsx
│   │   └── Nav.tsx / Footer.tsx
│   ├── lib/
│   │   ├── worker.ts          # Web Worker entry
│   │   └── wasm.ts            # lazy-load + typed wrappers
│   └── public/ (favicon, og-image)
└── .github/workflows/         # (optional) build check
```

## Landing / Directory Page
1. **Hero** — headline: "File tools that never upload your files." Sub: "Compress, resize, convert images & merge PDFs — 100% in your browser. No upload, no limits, no tracking." + privacy badge.
2. **Tool grid** — 5 cards linking to each tool page.
3. **How it works** — 3 steps: Drop file → Processed locally in your browser → Download. Emphasize "nothing is uploaded."
4. **Why private** — short section on WASM/local processing.
5. **Footer** — GitHub, "Built with Rust + WASM" badge.

## Visual Direction
- Clean, modern, trustworthy (this is a privacy tool — must feel safe, not sketchy).
- Light default with optional dark; generous whitespace; rounded cards; subtle motion.
- Accent gradient; clear drag-drop zones; instant before/after feedback.
- Mobile-first — many users will compress a photo on their phone.

## Portfolio Screenshot Plan
1. Landing page hero (privacy headline + tool grid)
2. Compress-image tool showing before/after size reduction
3. Images→PDF tool with reorderable thumbnails
4. DevTools Network tab proving **zero file upload** (strong proof shot)
5. Mobile view

---

## Review Checklist (Spec)
- [ ] 5 MVP tools are all genuinely client-side (no server needed)
- [ ] Heavy features (bg removal, PDF compress) correctly deferred to v2
- [ ] PDF-in-WASM risk has a Phase-0 spike + JS fallback plan
- [ ] Each tool = its own route for SEO
- [ ] WASM runs in a Web Worker (no UI freeze)
- [ ] Privacy promise is enforced architecturally (no upload endpoint exists)
- [ ] Static export → free, scalable hosting on Vercel
- [ ] Visual direction communicates trust
