// Typed client for the LocalKit WASM worker.
// Lazily spawns one module worker and multiplexes requests by id.
// Browser-only — never import from a server component.

type Pending = {
  resolve: (v: unknown) => void;
  reject: (e: Error) => void;
};

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, Pending>();

function getWorker(): Worker {
  if (typeof window === "undefined") {
    throw new Error("WASM worker is only available in the browser");
  }
  if (!worker) {
    worker = new Worker("/wasm-worker.js", { type: "module" });
    worker.onmessage = (e: MessageEvent) => {
      const { id, ok, result, error } = e.data as {
        id: number;
        ok: boolean;
        result?: unknown;
        error?: string;
      };
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (ok) p.resolve(result);
      else p.reject(new Error(error || "WASM error"));
    };
    worker.onerror = (e) => {
      for (const [, p] of pending) p.reject(new Error(e.message || "worker crashed"));
      pending.clear();
    };
  }
  return worker;
}

function call<T>(op: string, payload: Record<string, unknown>, transfer: Transferable[] = []): Promise<T> {
  const w = getWorker();
  const id = ++seq;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    w.postMessage({ id, op, payload }, transfer);
  });
}

export type ImageFormat = "jpeg" | "png" | "webp";

/** Decode → optional resize-to-fit → encode. maxW/maxH = 0 means no resize. */
export function processImage(
  bytes: ArrayBuffer,
  opts: { format: ImageFormat; maxW?: number; maxH?: number; quality?: number },
): Promise<Uint8Array> {
  return call<Uint8Array>(
    "process_image",
    {
      bytes,
      format: opts.format,
      maxW: opts.maxW ?? 0,
      maxH: opts.maxH ?? 0,
      quality: opts.quality ?? 80,
    },
    [bytes],
  );
}

/** Compress a JPEG toward a target byte size (binary-searches quality). */
export function compressToTarget(
  bytes: ArrayBuffer,
  targetBytes: number,
  opts: { maxW?: number; maxH?: number } = {},
): Promise<Uint8Array> {
  return call<Uint8Array>(
    "compress_to_target",
    { bytes, targetBytes, maxW: opts.maxW ?? 0, maxH: opts.maxH ?? 0 },
    [bytes],
  );
}

/** [width, height] without re-encoding. */
export async function imageDimensions(bytes: ArrayBuffer): Promise<[number, number]> {
  const dims = await call<Uint32Array>("image_dimensions", { bytes }, [bytes]);
  return [dims[0], dims[1]];
}

/** Merge multiple PDFs (in order) into one. */
export function mergePdfs(files: ArrayBuffer[]): Promise<Uint8Array> {
  return call<Uint8Array>("merge_pdfs", { files }, files);
}

export type PageSize =
  | "fit"
  | "a4"
  | "letter"
  | "a4-landscape"
  | "letter-landscape";

/** Build one PDF from images (one image per page). */
export function imagesToPdf(images: ArrayBuffer[], page: PageSize): Promise<Uint8Array> {
  return call<Uint8Array>("images_to_pdf", { images, page }, images);
}
