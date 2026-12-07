export type Tool = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: "Image" | "PDF";
  icon: string; // emoji keeps the bundle tiny and renders everywhere
};

export const TOOLS: Tool[] = [
  {
    slug: "compress-image",
    name: "Compress Image",
    tagline: "Shrink JPG, PNG & WebP — or hit an exact size.",
    description:
      "Reduce image file size with a quality slider, or compress to a target like “under 200 KB” for upload forms. Runs entirely in your browser.",
    category: "Image",
    icon: "🗜️",
  },
  {
    slug: "resize-image",
    name: "Resize Image",
    tagline: "Resize to any dimension or social preset.",
    description:
      "Set width/height (lock aspect ratio) or pick a preset like Instagram or thumbnail. No upload, no quality surprises.",
    category: "Image",
    icon: "📐",
  },
  {
    slug: "convert-image",
    name: "Convert Image",
    tagline: "JPG ↔ PNG ↔ WebP, in bulk.",
    description:
      "Convert between JPG, PNG and WebP. Batch-convert many files and download them as a ZIP — all locally.",
    category: "Image",
    icon: "🔄",
  },
  {
    slug: "merge-pdf",
    name: "Merge PDF",
    tagline: "Combine PDFs into one file.",
    description:
      "Add several PDFs, drag to reorder, and merge them into a single document. Your files never leave your device.",
    category: "PDF",
    icon: "📎",
  },
  {
    slug: "image-to-pdf",
    name: "Images to PDF",
    tagline: "Turn photos into a single PDF.",
    description:
      "Add images, reorder them, pick a page size, and export one PDF. Processed in your browser — nothing is uploaded.",
    category: "PDF",
    icon: "🖼️",
  },
];

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((t) => t.slug === slug);
}
