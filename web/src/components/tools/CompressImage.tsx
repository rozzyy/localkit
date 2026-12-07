"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import FileDropzone from "@/components/FileDropzone";
import Spinner, { ProcessingOverlay } from "@/components/Spinner";
import { compressToTarget, processImage } from "@/lib/wasm";
import { downloadBlob, formatBytes, MIME, withExtension } from "@/lib/file";

type Mode = "quality" | "target";

export default function CompressImage() {
  const [file, setFile] = useState<File | null>(null);
  const orig = useRef<Uint8Array | null>(null);
  const [origSize, setOrigSize] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const [mode, setMode] = useState<Mode>("quality");
  const [quality, setQuality] = useState(75);
  const [targetKb, setTargetKb] = useState(200);

  const [outUrl, setOutUrl] = useState<string | null>(null);
  const [outSize, setOutSize] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(0); // bumps when original bytes are loaded

  const onFiles = useCallback((files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setOutUrl(null);
    setOutSize(0);
    setFile(f);
    f.arrayBuffer().then((buf) => {
      orig.current = new Uint8Array(buf);
      setOrigSize(buf.byteLength);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(f);
      });
      setReady((n) => n + 1); // original is ready — trigger processing
    });
  }, []);

  const run = useCallback(async () => {
    if (!orig.current) return;
    setBusy(true);
    setError(null);
    try {
      const input = orig.current.slice().buffer; // copy (transferred to worker)
      const out =
        mode === "target"
          ? await compressToTarget(input, targetKb * 1024)
          : await processImage(input, { format: "jpeg", quality });
      setOutSize(out.byteLength);
      setOutUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(new Blob([out.slice().buffer], { type: MIME.jpeg }));
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, [mode, quality, targetKb]);

  // Auto-run when the original is ready or settings change.
  useEffect(() => {
    if (orig.current) void run();
  }, [run, ready]);

  function doDownload() {
    if (!outUrl || !file) return;
    fetch(outUrl)
      .then((r) => r.blob())
      .then((b) => downloadBlob(b, withExtension(`localkit-${file.name}`, "jpg"), MIME.jpeg));
  }

  const saved = origSize > 0 && outSize > 0 ? Math.round((1 - outSize / origSize) * 100) : 0;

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

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Controls */}
      <div className="card p-5">
        <div className="mb-4 inline-flex rounded-lg border border-[var(--border)] p-1 text-sm">
          <button
            onClick={() => setMode("quality")}
            className={`rounded-md px-3 py-1 ${mode === "quality" ? "brand-gradient text-white" : ""}`}
          >
            Quality
          </button>
          <button
            onClick={() => setMode("target")}
            className={`rounded-md px-3 py-1 ${mode === "target" ? "brand-gradient text-white" : ""}`}
          >
            Target size
          </button>
        </div>

        {mode === "quality" ? (
          <label className="block text-sm">
            Quality: <span className="font-medium">{quality}</span>
            <input
              type="range"
              min={10}
              max={95}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-2 w-full accent-[var(--brand)]"
            />
          </label>
        ) : (
          <label className="block text-sm">
            Target size (KB)
            <input
              type="number"
              min={10}
              value={targetKb}
              onChange={(e) => setTargetKb(Math.max(10, Number(e.target.value)))}
              className="mt-2 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
            />
          </label>
        )}

        <div className="mt-5 space-y-1 text-sm text-[var(--muted)]">
          <div>Original: {formatBytes(origSize)}</div>
          <div className="flex items-center gap-2">
            <span>Output: {busy ? "processing…" : formatBytes(outSize)}</span>
            {busy && <Spinner className="text-[var(--brand)]" />}
            {saved > 0 && !busy && (
              <span className="font-medium text-[var(--ok)]">−{saved}%</span>
            )}
          </div>
        </div>

        <div className="mt-5 flex gap-3">
          <button
            onClick={doDownload}
            disabled={!outUrl || busy}
            className="rounded-lg brand-gradient px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            Download
          </button>
          <button
            onClick={() => {
              setFile(null);
              orig.current = null;
            }}
            className="rounded-lg border border-[var(--border)] px-4 py-2"
          >
            New image
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      </div>

      {/* Preview */}
      <div className="card relative grid place-items-center overflow-hidden p-2">
        {busy && <ProcessingOverlay />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={outUrl ?? previewUrl ?? ""}
          alt="preview"
          className="max-h-[360px] w-auto rounded-lg object-contain"
        />
      </div>
    </div>
  );
}
