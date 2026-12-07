//! PDF operations — all run in-browser via WASM (lopdf, nom parser).

use lopdf::content::{Content, Operation};
use lopdf::{dictionary, Document, Object, Stream};
use wasm_bindgen::prelude::*;

use crate::err;

/// Page size in PDF points (1/72 inch). "fit" sizes the page to the image.
fn page_size(name: &str, img_w: u32, img_h: u32) -> (f32, f32) {
    match name {
        "a4" => (595.0, 842.0),
        "letter" => (612.0, 792.0),
        "a4-landscape" => (842.0, 595.0),
        "letter-landscape" => (792.0, 612.0),
        _ => (img_w as f32, img_h as f32), // "fit"
    }
}

/// Build a PDF from images. Each image becomes one page; images are embedded
/// as JPEG (DCTDecode) and scaled to fit the page, centered.
#[wasm_bindgen]
pub struct ImagesToPdf {
    doc: Document,
    page_ids: Vec<lopdf::ObjectId>,
    pages_id: lopdf::ObjectId,
    index: u32,
}

#[wasm_bindgen]
impl ImagesToPdf {
    #[wasm_bindgen(constructor)]
    pub fn new() -> ImagesToPdf {
        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        ImagesToPdf {
            doc,
            page_ids: Vec::new(),
            pages_id,
            index: 0,
        }
    }

    /// Add one image as a page. `page` = "fit" | "a4" | "letter" | "*-landscape".
    pub fn add_image(&mut self, bytes: &[u8], page: &str) -> Result<(), JsValue> {
        use image::ImageReader;
        use std::io::Cursor;

        let dynimg = ImageReader::new(Cursor::new(bytes))
            .with_guessed_format()
            .map_err(err)?
            .decode()
            .map_err(err)?;
        let (iw, ih) = (dynimg.width(), dynimg.height());

        // Re-encode to JPEG for compact DCTDecode embedding.
        let rgb = dynimg.to_rgb8();
        let mut jpeg = Vec::new();
        image::codecs::jpeg::JpegEncoder::new_with_quality(&mut jpeg, 85)
            .encode(rgb.as_raw(), iw, ih, image::ExtendedColorType::Rgb8)
            .map_err(err)?;

        let (pw, ph) = page_size(page, iw, ih);
        // Scale image to fit the page keeping aspect, then center.
        let scale = (pw / iw as f32).min(ph / ih as f32);
        let dw = iw as f32 * scale;
        let dh = ih as f32 * scale;
        let tx = (pw - dw) / 2.0;
        let ty = (ph - dh) / 2.0;

        let img_dict = dictionary! {
            "Type" => "XObject",
            "Subtype" => "Image",
            "Width" => iw as i64,
            "Height" => ih as i64,
            "ColorSpace" => "DeviceRGB",
            "BitsPerComponent" => 8i64,
            "Filter" => "DCTDecode",
        };
        let img_id = self.doc.add_object(Stream::new(img_dict, jpeg));

        let img_name = format!("Im{}", self.index);
        self.index += 1;

        let content = Content {
            operations: vec![
                Operation::new("q", vec![]),
                Operation::new(
                    "cm",
                    vec![dw.into(), 0.into(), 0.into(), dh.into(), tx.into(), ty.into()],
                ),
                Operation::new("Do", vec![Object::Name(img_name.as_bytes().to_vec())]),
                Operation::new("Q", vec![]),
            ],
        };
        let content_id = self
            .doc
            .add_object(Stream::new(dictionary! {}, content.encode().map_err(err)?));

        let resources = dictionary! {
            "XObject" => dictionary! { img_name.as_bytes() => img_id },
        };
        let page_id = self.doc.add_object(dictionary! {
            "Type" => "Page",
            "Parent" => self.pages_id,
            "MediaBox" => vec![0.into(), 0.into(), pw.into(), ph.into()],
            "Resources" => resources,
            "Contents" => content_id,
        });
        self.page_ids.push(page_id);
        Ok(())
    }

    pub fn finish(&mut self) -> Result<Vec<u8>, JsValue> {
        if self.page_ids.is_empty() {
            return Err(JsValue::from_str("no images added"));
        }
        let kids: Vec<Object> = self.page_ids.iter().map(|id| Object::Reference(*id)).collect();
        let count = kids.len() as i64;
        self.doc.objects.insert(
            self.pages_id,
            Object::Dictionary(dictionary! {
                "Type" => "Pages",
                "Kids" => kids,
                "Count" => count,
            }),
        );
        let catalog_id = self.doc.add_object(dictionary! {
            "Type" => "Catalog",
            "Pages" => self.pages_id,
        });
        self.doc.trailer.set("Root", catalog_id);

        let mut out = Vec::new();
        self.doc.save_to(&mut out).map_err(err)?;
        Ok(out)
    }
}

impl Default for ImagesToPdf {
    fn default() -> Self {
        Self::new()
    }
}

/// Stateful multi-PDF merger.
/// JS: const m = new PdfMerger(); m.add(bytes); ...; const out = m.finish();
#[wasm_bindgen]
pub struct PdfMerger {
    merged: Option<Document>,
}

#[wasm_bindgen]
impl PdfMerger {
    #[wasm_bindgen(constructor)]
    pub fn new() -> PdfMerger {
        PdfMerger { merged: None }
    }

    /// Append all pages of `bytes` (a PDF) to the running document.
    pub fn add(&mut self, bytes: &[u8]) -> Result<(), JsValue> {
        let incoming = Document::load_mem(bytes).map_err(err)?;
        match self.merged.take() {
            None => {
                self.merged = Some(incoming);
            }
            Some(base) => {
                self.merged = Some(append(base, incoming)?);
            }
        }
        Ok(())
    }

    /// Serialize the merged PDF. Errors if nothing was added.
    pub fn finish(&mut self) -> Result<Vec<u8>, JsValue> {
        let mut doc = self
            .merged
            .take()
            .ok_or_else(|| JsValue::from_str("no PDFs added"))?;
        let mut out = Vec::new();
        doc.save_to(&mut out).map_err(err)?;
        Ok(out)
    }
}

impl Default for PdfMerger {
    fn default() -> Self {
        Self::new()
    }
}

/// Append all pages of `b` into `a`, returning the combined document.
fn append(mut a: Document, mut b: Document) -> Result<Document, JsValue> {
    let shift = a.max_id + 1;
    b.renumber_objects_with(shift);
    a.max_id = b.max_id;

    let a_pages: Vec<Object> = a.get_pages().into_values().map(Object::Reference).collect();
    let b_pages: Vec<Object> = b.get_pages().into_values().map(Object::Reference).collect();

    for (id, obj) in b.objects {
        a.objects.insert(id, obj);
    }

    let pages_id = a
        .catalog()
        .and_then(|c| c.get(b"Pages"))
        .and_then(|o| o.as_reference())
        .map_err(err)?;

    let mut kids = a_pages;
    kids.extend(b_pages);
    let count = kids.len() as i64;

    if let Ok(dict) = a.get_object_mut(pages_id).and_then(|o| o.as_dict_mut()) {
        dict.set("Kids", kids);
        dict.set("Count", count);
    }

    let page_ids: Vec<_> = a.get_pages().into_values().collect();
    for pid in page_ids {
        if let Ok(dict) = a.get_object_mut(pid).and_then(|o| o.as_dict_mut()) {
            dict.set("Parent", pages_id);
        }
    }

    Ok(a)
}
