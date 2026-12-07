"use client";

import { useCallback, useRef, useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import Spinner from "@/components/Spinner";
import { imagesToPdf, type PageSize } from "@/lib/wasm";
import { downloadBlob, formatBytes, MIME } from "@/lib/file";

const PAGE_OPTIONS: { value: PageSize; label: string }[] = [
  { value: "fit", label: "Fit to image" },
  { value: "a4", label: "A4 portrait" },
  { value: "a4-landscape", label: "A4 landscape" },
  { value: "letter", label: "Letter portrait" },
  { value: "letter-landscape", label: "Letter landscape" },
];

export default function ImageToPdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [page, setPage] = useState<PageSize>("fit");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stable object-URL per file for thumbnails (File refs survive reorder).
  const urls = useRef(new WeakMap<File, string>());
  const thumb = (f: File) => {
    let u = urls.current.get(f);
    if (!u) {
      u = URL.createObjectURL(f);
      urls.current.set(f, u);
    }
    return u;
  };

  const onFiles = useCallback((picked: File[]) => {
    setError(null);
    setFiles((prev) => [...prev, ...picked.filter((f) => f.type.startsWith("image/"))]);
  }, []);

  function move(i: number, dir: -1 | 1) {
    setFiles((prev) => {
      const next = [...prev];
      const j = i + dir;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }
  function remove(i: number) {
    setFiles((prev) => prev.filter((_, k) => k !== i));
  }

  async function build() {
    if (files.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const bufs = await Promise.all(files.map((f) => f.arrayBuffer()));
      const out = await imagesToPdf(bufs, page);
      downloadBlob(new Blob([out.slice().buffer], { type: MIME.pdf }), "localkit-images.pdf", MIME.pdf);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        multiple
        label="Drop images, or click to choose"
        hint="JPG, PNG or WebP — reorder below, pick a page size, export one PDF."
        onFiles={onFiles}
      />

      {files.length > 0 && (
        <>
          <div className="card flex flex-wrap items-center gap-4 p-5">
            <label className="text-sm">
              Page size
              <select
                value={page}
                onChange={(e) => setPage(e.target.value as PageSize)}
                className="mt-1 block rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
              >
                {PAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="ml-auto flex gap-3">
              <button
                onClick={build}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-lg brand-gradient px-5 py-2.5 font-medium text-white disabled:opacity-50"
              >
                {busy && <Spinner />}
                {busy ? "Building…" : `Create PDF (${files.length})`}
              </button>
              <button onClick={() => setFiles([])} className="rounded-lg border border-[var(--border)] px-4 py-2">
                Clear
              </button>
            </div>
          </div>

          <ul className="card divide-y divide-[var(--border)]">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-6 text-[var(--muted)]">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumb(f)}
                  alt={f.name}
                  className="h-12 w-12 shrink-0 rounded-md border border-[var(--border)] object-cover"
                />
                <span className="flex-1 truncate">{f.name}</span>
                <span className="shrink-0 text-[var(--muted)]">{formatBytes(f.size)}</span>
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded border border-[var(--border)] px-2 disabled:opacity-30" aria-label="Move up">↑</button>
                  <button onClick={() => move(i, 1)} disabled={i === files.length - 1} className="rounded border border-[var(--border)] px-2 disabled:opacity-30" aria-label="Move down">↓</button>
                  <button onClick={() => remove(i)} className="rounded border border-[var(--border)] px-2" aria-label="Remove">✕</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
