import type { Metadata } from "next";
import ToolShell from "@/components/ToolShell";
import MergePdf from "@/components/tools/MergePdf";
import { getTool } from "@/lib/tools";

const tool = getTool("merge-pdf")!;

export const metadata: Metadata = {
  title: tool.name,
  description: tool.description,
  alternates: { canonical: "/merge-pdf" },
};

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <MergePdf />
    </ToolShell>
  );
}
