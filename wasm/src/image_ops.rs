//! Image operations — all run in-browser via WASM.
//! Re-encoding inherently strips EXIF/metadata (privacy bonus).

use image::{DynamicImage, ImageFormat, ImageReader};
use std::io::Cursor;
use wasm_bindgen::prelude::*;

use crate::err;

fn decode(bytes: &[u8]) -> Result<DynamicImage, JsValue> {
    ImageReader::new(Cursor::new(bytes))
        .with_guessed_format()
        .map_err(err)?
        .decode()
        .map_err(err)
}

/// Encode a DynamicImage to the given format. `quality` (1-100) applies to JPEG.
/// PNG is lossless; WebP here is lossless (the `image` crate's WebP encoder).
fn encode(img: &DynamicImage, format: &str, quality: u8) -> Result<Vec<u8>, JsValue> {
    let mut out = Cursor::new(Vec::new());
    match format {
        "png" => img.write_to(&mut out, ImageFormat::Png).map_err(err)?,
        "webp" => img.write_to(&mut out, ImageFormat::WebP).map_err(err)?,
        _ => {
            let rgb = img.to_rgb8();
            let mut enc = image::codecs::jpeg::JpegEncoder::new_with_quality(
                &mut out,
                quality.clamp(1, 100),
            );
            enc.encode(
                rgb.as_raw(),
                rgb.width(),
                rgb.height(),
                image::ExtendedColorType::Rgb8,
            )
            .map_err(err)?;
        }
    }
    Ok(out.into_inner())
}

/// Resize to fit within (max_w, max_h) keeping aspect ratio. 0 for either = no cap.
fn maybe_resize(img: DynamicImage, max_w: u32, max_h: u32) -> DynamicImage {
    if max_w == 0 && max_h == 0 {
        return img;
    }
    let (w, h) = (img.width(), img.height());
    let mw = if max_w == 0 { w } else { max_w };
    let mh = if max_h == 0 { h } else { max_h };
    if w <= mw && h <= mh {
        return img; // never upscale
    }
    img.resize(mw, mh, image::imageops::FilterType::Lanczos3)
}

/// Core op: decode → optional resize → encode. Covers convert, resize, and
/// quality-based compress in one call. max_w/max_h = 0 means "don't resize".
#[wasm_bindgen]
pub fn process_image(
    bytes: &[u8],
    out_format: &str,
    max_w: u32,
    max_h: u32,
    quality: u8,
) -> Result<Vec<u8>, JsValue> {
    let img = maybe_resize(decode(bytes)?, max_w, max_h);
    encode(&img, out_format, quality)
}

/// Compress a JPEG toward a target byte size by binary-searching quality.
/// Returns the best result <= target if achievable, else the smallest produced.
#[wasm_bindgen]
pub fn compress_to_target(
    bytes: &[u8],
    target_bytes: u32,
    max_w: u32,
    max_h: u32,
) -> Result<Vec<u8>, JsValue> {
    let img = maybe_resize(decode(bytes)?, max_w, max_h);
    let target = target_bytes as usize;

    let (mut lo, mut hi) = (10u8, 95u8);
    let mut best: Option<Vec<u8>> = None;
    let mut smallest: Option<Vec<u8>> = None;

    // ~7 iterations is enough to converge on 10..95.
    for _ in 0..7 {
        let mid = lo + (hi - lo) / 2;
        let out = encode(&img, "jpeg", mid)?;
        let len = out.len();

        if smallest.as_ref().map(|s| len < s.len()).unwrap_or(true) {
            smallest = Some(out.clone());
        }
        if len <= target {
            // fits — remember and try higher quality for better looks
            best = Some(out);
            lo = mid + 1;
        } else {
            if mid == 0 {
                break;
            }
            hi = mid.saturating_sub(1);
        }
        if lo > hi {
            break;
        }
    }

    Ok(best.or(smallest).unwrap_or_default())
}

/// Return [width, height] of an image without re-encoding.
#[wasm_bindgen]
pub fn image_dimensions(bytes: &[u8]) -> Result<Vec<u32>, JsValue> {
    let img = decode(bytes)?;
    Ok(vec![img.width(), img.height()])
}
