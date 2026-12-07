import type { Metadata } from "next";
import ToolShell from "@/components/ToolShell";
import ConvertImage from "@/components/tools/ConvertImage";
import { getTool } from "@/lib/tools";

const tool = getTool("convert-image")!;

export const metadata: Metadata = {
  title: tool.name,
  description: tool.description,
  alternates: { canonical: "/convert-image" },
};

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <ConvertImage />
    </ToolShell>
  );
}
