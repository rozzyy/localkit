"use client";

import { useCallback, useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import Spinner from "@/components/Spinner";
import { mergePdfs } from "@/lib/wasm";
import { downloadBlob, formatBytes, MIME } from "@/lib/file";

export default function MergePdf() {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFiles = useCallback((picked: File[]) => {
    setError(null);
    setFiles((prev) => [...prev, ...picked.filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"))]);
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

  async function merge() {
    if (files.length < 2) {
      setError("Add at least two PDFs to merge.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const bufs = await Promise.all(files.map((f) => f.arrayBuffer()));
      const out = await mergePdfs(bufs);
      downloadBlob(new Blob([out.slice().buffer], { type: MIME.pdf }), "localkit-merged.pdf", MIME.pdf);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="application/pdf"
        multiple
        label="Drop PDFs, or click to choose"
        hint="Add two or more — reorder below, then merge. All on your device."
        onFiles={onFiles}
      />

      {files.length > 0 && (
        <>
          <ul className="card divide-y divide-[var(--border)]">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span className="w-6 text-[var(--muted)]">{i + 1}</span>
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

          <div className="flex gap-3">
            <button
              onClick={merge}
              disabled={busy || files.length < 2}
              className="inline-flex items-center gap-2 rounded-lg brand-gradient px-5 py-2.5 font-medium text-white disabled:opacity-50"
            >
              {busy && <Spinner />}
              {busy ? "Merging…" : `Merge ${files.length} PDFs & download`}
            </button>
            <button onClick={() => setFiles([])} className="rounded-lg border border-[var(--border)] px-4 py-2">
              Clear
            </button>
          </div>
        </>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
