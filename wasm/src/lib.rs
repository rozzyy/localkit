//! LocalKit WASM core — in-browser image & PDF tools.
//! Everything runs client-side; no network, no filesystem access.

use wasm_bindgen::prelude::*;

mod image_ops;
mod pdf_ops;

pub use image_ops::*;
pub use pdf_ops::*;

#[wasm_bindgen(start)]
pub fn init() {
    console_error_panic_hook::set_once();
}

pub(crate) fn err<E: std::fmt::Display>(e: E) -> JsValue {
    JsValue::from_str(&e.to_string())
}
