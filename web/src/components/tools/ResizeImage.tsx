"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import { ProcessingOverlay } from "@/components/Spinner";
import { imageDimensions, processImage, type ImageFormat } from "@/lib/wasm";
import { downloadBlob, EXT, formatBytes, MIME, withExtension } from "@/lib/file";

const PRESETS: { label: string; w: number; h: number }[] = [
  { label: "Instagram square (1080×1080)", w: 1080, h: 1080 },
  { label: "Instagram portrait (1080×1350)", w: 1080, h: 1350 },
  { label: "Story / Reel (1080×1920)", w: 1080, h: 1920 },
  { label: "Thumbnail (640×640)", w: 640, h: 640 },
  { label: "HD (1920×1920)", w: 1920, h: 1920 },
];

/** Predict output size the same way the Rust resize does: fit within bounds, never upscale. */
function fitDims(iw: number, ih: number, maxW: number, maxH: number): [number, number] {
  const s = Math.min(maxW / iw, maxH / ih, 1);
  return [Math.max(1, Math.round(iw * s)), Math.max(1, Math.round(ih * s))];
}

export default function ResizeImage() {
  const [file, setFile] = useState<File | null>(null);
  const orig = useRef<Uint8Array | null>(null);
  const [dims, setDims] = useState<[number, number] | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [w, setW] = useState(1080);
  const [h, setH] = useState(1080);
  const [format, setFormat] = useState<ImageFormat>("png");
  const [quality, setQuality] = useState(85);
  const [preset, setPreset] = useState("");

  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [outSize, setOutSize] = useState(0);
  const [ready, setReady] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onFiles = useCallback((files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setOutUrl(null);
    setOutSize(0);
    setFile(f);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
    f.arrayBuffer().then(async (buf) => {
      orig.current = new Uint8Array(buf);
      try {
        const d = await imageDimensions(buf.slice(0));
        setDims(d);
        setW(d[0]);
        setH(d[1]);
      } catch {
        /* ignore */
      }
      setReady((n) => n + 1);
    });
  }, []);

  const run = useCallback(async () => {
    if (!orig.current) return;
    setBusy(true);
    setError(null);
    try {
      const out = await processImage(orig.current.slice().buffer, {
        format,
        maxW: w,
        maxH: h,
        quality,
      });
      setOutSize(out.byteLength);
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(new Blob([out.slice().buffer], { type: MIME[format] }));
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [format, w, h, quality]);

  // Live preview: re-render whenever the image or any setting changes (debounced).
  useEffect(() => {
    if (!orig.current) return;
    const t = setTimeout(() => void run(), 250);
    return () => clearTimeout(t);
  }, [run, ready]);

  function doDownload() {
    if (!outUrl || !file) return;
    fetch(outUrl)
      .then((r) => r.blob())
      .then((b) =>
        downloadBlob(b, withExtension(`localkit-${file.name}`, EXT[format]), MIME[format]),
      );
  }

  if (!file) {
    return (
      <FileDropzone
        accept="image/jpeg,image/png,image/webp"
        label="Drop an image, or click to choose"
        hint="JPG, PNG or WebP — stays on your device"
        onFiles={onFiles}
      />
    );
  }

  const outDims = dims ? fitDims(dims[0], dims[1], w, h) : null;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card space-y-4 p-5">
        {dims && (
          <p className="text-sm text-[var(--muted)]">
            Original: {dims[0]} × {dims[1]} px
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm">
            Max width
            <input
              type="number"
              value={w}
              min={1}
              onChange={(e) => {
                setW(Math.max(1, Number(e.target.value)));
                setPreset("");
              }}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Max height
            <input
              type="number"
              value={h}
              min={1}
              onChange={(e) => {
                setH(Math.max(1, Number(e.target.value)));
                setPreset("");
              }}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </label>
        </div>
        <p className="text-xs text-[var(--muted)]">
          Aspect ratio is preserved (image fits within these bounds; never upscaled).
        </p>

        <label className="block text-sm">
          Preset
          <select
            value={preset}
            onChange={(e) => {
              setPreset(e.target.value);
              const p = PRESETS[Number(e.target.value)];
              if (p) {
                setW(p.w);
                setH(p.h);
              }
            }}
            className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
          >
            <option value="">Choose a preset…</option>
            {PRESETS.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-3">
          <label className="text-sm">
            Format
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageFormat)}
              className="mt-1 block rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            >
              <option value="png">PNG</option>
              <option value="jpeg">JPG</option>
              <option value="webp">WebP (lossless)</option>
            </select>
          </label>
          {format === "jpeg" && (
            <label className="flex-1 text-sm">
              Quality: {quality}
              <input
                type="range"
                min={10}
                max={95}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--brand)]"
              />
            </label>
          )}
        </div>

        <div className="flex gap-3 pt-1">
          <button
            onClick={doDownload}
            disabled={!outUrl || busy}
            className="rounded-lg brand-gradient px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            Download {outSize > 0 && !busy && `(${formatBytes(outSize)})`}
          </button>
          <button
            onClick={() => {
              setFile(null);
              orig.current = null;
              setOutUrl(null);
              setPreset("");
            }}
            className="rounded-lg border border-[var(--border)] px-4 py-2"
          >
            New
          </button>
        </div>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>

      <div className="space-y-2">
        <div className="card relative grid min-h-[280px] place-items-center overflow-hidden p-2">
          {busy && <ProcessingOverlay label="Resizing…" />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={outUrl ?? previewUrl ?? ""}
            alt="preview"
            className="max-h-[360px] w-auto rounded-lg object-contain"
          />
        </div>
        <p className="text-center text-sm text-[var(--muted)]">
          Preview output:{" "}
          <span className="font-medium text-[var(--fg)]">
            {outDims ? `${outDims[0]} × ${outDims[1]} px` : "…"}
          </span>
          {outSize > 0 && !busy && ` · ${formatBytes(outSize)}`}
        </p>
      </div>
    </div>
  );
}
