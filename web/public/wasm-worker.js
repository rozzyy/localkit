// LocalKit Web Worker — runs all WASM image/PDF ops off the main thread.
// Loaded as a module worker directly from /public, bypassing the bundler.
import init, {
  process_image,
  compress_to_target,
  image_dimensions,
  PdfMerger,
  ImagesToPdf,
} from "/wasm/localkit_wasm.js";

let ready;
const ensure = () => (ready ??= init());

self.onmessage = async (e) => {
  const { id, op, payload } = e.data;
  try {
    await ensure();
    let result;
    switch (op) {
      case "process_image": {
        const { bytes, format, maxW, maxH, quality } = payload;
        result = process_image(new Uint8Array(bytes), format, maxW >>> 0, maxH >>> 0, quality);
        break;
      }
      case "compress_to_target": {
        const { bytes, targetBytes, maxW, maxH } = payload;
        result = compress_to_target(new Uint8Array(bytes), targetBytes >>> 0, maxW >>> 0, maxH >>> 0);
        break;
      }
      case "image_dimensions": {
        result = image_dimensions(new Uint8Array(payload.bytes));
        break;
      }
      case "merge_pdfs": {
        const m = new PdfMerger();
        try {
          for (const b of payload.files) m.add(new Uint8Array(b));
          result = m.finish();
        } finally {
          m.free();
        }
        break;
      }
      case "images_to_pdf": {
        const b = new ImagesToPdf();
        try {
          for (const img of payload.images) b.add_image(new Uint8Array(img), payload.page);
          result = b.finish();
        } finally {
          b.free();
        }
        break;
      }
      default:
        throw new Error("unknown op: " + op);
    }
    const transfer = ArrayBuffer.isView(result) ? [result.buffer] : [];
    self.postMessage({ id, ok: true, result }, transfer);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message ? err.message : err) });
  }
};
