# LocalKit

**Private image & PDF tools that run entirely in your browser.**
Compress, resize & convert images and merge PDFs — 100% client-side with Rust +
WebAssembly. No upload, no limits, no tracking. Your files never leave your device.

## Why
Most online file tools upload your file to their servers. LocalKit has **no upload
endpoint at all** — the whole tool is compiled to WebAssembly and runs in your
browser tab. Open the Network tab while you use it: nothing is sent anywhere.

## Tools
- **Compress Image** — quality slider or "compress to target size" (e.g. under 200 KB)
- **Resize Image** — dimensions + social presets (aspect preserved)
- **Convert Image** — JPG ↔ PNG ↔ WebP, batch → ZIP
- **Merge PDF** — combine PDFs, reorder, one file
- **Images → PDF** — photos into one PDF with page-size options

## Tech
- **Rust → WASM** (`image`, `lopdf`) via `wasm-pack`, run in a Web Worker
- **Next.js** (App Router, static export) + Tailwind, hosted on Vercel
- Fully static: free, scalable, offline-capable

## Develop
```bash
# Build the WASM core into the web app's public dir
cd wasm && wasm-pack build --target web --out-dir ../web/public/wasm --no-typescript

# Run the web app
cd ../web && pnpm install && pnpm dev
```
Note: in local `next dev` the automation HMR socket may be blocked in some embedded
browsers; use `pnpm build && npx serve out` to test the production bundle.

## Project layout
- `wasm/` — Rust crate (image + PDF ops), compiled to `web/public/wasm/`
- `web/` — Next.js static site (one route per tool for SEO)

## Privacy
No backend. No analytics of file contents. No file ever leaves the browser.
