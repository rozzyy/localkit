import type { Metadata } from "next";
import ToolShell from "@/components/ToolShell";
import CompressImage from "@/components/tools/CompressImage";
import { getTool } from "@/lib/tools";

const tool = getTool("compress-image")!;

export const metadata: Metadata = {
  title: tool.name,
  description: tool.description,
  alternates: { canonical: "/compress-image" },
};

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <CompressImage />
    </ToolShell>
  );
}
