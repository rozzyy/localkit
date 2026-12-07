"use client";

import { useCallback, useState } from "react";
import { zipSync } from "fflate";
import FileDropzone from "@/components/FileDropzone";
import Spinner from "@/components/Spinner";
import { processImage, type ImageFormat } from "@/lib/wasm";
import { downloadBlob, EXT, formatBytes, MIME, withExtension } from "@/lib/file";

type Item = { file: File; url: string; outSize?: number; out?: Uint8Array };

export default function ConvertImage() {
  const [items, setItems] = useState<Item[]>([]);
  const [format, setFormat] = useState<ImageFormat>("webp");
  const [quality, setQuality] = useState(85);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const onFiles = useCallback((files: File[]) => {
    setError(null);
    setDone(false);
    setItems((prev) => [
      ...prev,
      ...files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
  }, []);

  function clearAll() {
    setItems((prev) => {
      prev.forEach((it) => URL.revokeObjectURL(it.url));
      return [];
    });
    setDone(false);
  }

  async function convertAll() {
    setBusy(true);
    setError(null);
    try {
      const next: Item[] = [];
      for (const it of items) {
        const buf = await it.file.arrayBuffer();
        const out = await processImage(buf, { format, quality });
        next.push({ ...it, out, outSize: out.byteLength });
      }
      setItems(next);
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function downloadAll() {
    const converted = items.filter((i) => i.out);
    if (converted.length === 0) return;
    if (converted.length === 1) {
      const it = converted[0];
      downloadBlob(
        new Blob([it.out!.slice().buffer], { type: MIME[format] }),
        withExtension(`localkit-${it.file.name}`, EXT[format]),
        MIME[format],
      );
      return;
    }
    const files: Record<string, Uint8Array> = {};
    converted.forEach((it, i) => {
      const name = withExtension(it.file.name, EXT[format]);
      files[`${i}_${name}`] = it.out!;
    });
    const zipped = zipSync(files, { level: 6 });
    downloadBlob(new Blob([zipped.slice().buffer], { type: MIME.zip }), "localkit-converted.zip", MIME.zip);
  }

  if (items.length === 0) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        multiple
        label="Drop images, or click to choose"
        hint="JPG, PNG or WebP — convert many at once, all on your device"
        onFiles={onFiles}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="card flex flex-wrap items-center gap-4 p-5">
        <label className="text-sm">
          Convert to
          <select
            value={format}
            onChange={(e) => {
              setFormat(e.target.value as ImageFormat);
              setDone(false);
            }}
            className="mt-1 block rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
          >
            <option value="webp">WebP (lossless)</option>
            <option value="png">PNG</option>
            <option value="jpeg">JPG</option>
          </select>
        </label>
        {format === "jpeg" && (
          <label className="text-sm">
            Quality: {quality}
            <input
              type="range"
              min={10}
              max={95}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="ml-2 align-middle accent-[var(--brand)]"
            />
          </label>
        )}
        <div className="ml-auto flex gap-3">
          <button
            onClick={convertAll}
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg brand-gradient px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            {busy && <Spinner />}
            {busy ? "Converting…" : `Convert ${items.length}`}
          </button>
          <button
            onClick={downloadAll}
            disabled={!done}
            className="rounded-lg border border-[var(--border)] px-4 py-2 disabled:opacity-50"
          >
            Download {items.length > 1 ? "ZIP" : ""}
          </button>
        </div>
      </div>

      <ul className="card divide-y divide-[var(--border)]">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-3 px-4 py-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={it.url}
              alt={it.file.name}
              className="h-12 w-12 shrink-0 rounded-md border border-[var(--border)] object-cover"
            />
            <span className="flex-1 truncate">{it.file.name}</span>
            <span className="shrink-0 text-right text-[var(--muted)]">
              {formatBytes(it.file.size)}
              {it.outSize != null && ` → ${formatBytes(it.outSize)} (.${EXT[format]})`}
            </span>
          </li>
        ))}
      </ul>

      <button
        onClick={clearAll}
        className="text-sm text-[var(--muted)] hover:text-[var(--fg)]"
      >
        Clear all
      </button>
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
