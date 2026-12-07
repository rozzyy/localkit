import type { Metadata } from "next";
import ToolShell from "@/components/ToolShell";
import ResizeImage from "@/components/tools/ResizeImage";
import { getTool } from "@/lib/tools";

const tool = getTool("resize-image")!;

export const metadata: Metadata = {
  title: tool.name,
  description: tool.description,
  alternates: { canonical: "/resize-image" },
};

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <ResizeImage />
    </ToolShell>
  );
}
