import Link from "next/link";
import type { Tool } from "@/lib/tools";

export default function ToolShell({
  tool,
  children,
}: {
  tool: Tool;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--fg)]">
        ← All tools
      </Link>
      <div className="mt-4 flex items-start gap-3">
        <span className="text-3xl">{tool.icon}</span>
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{tool.name}</h1>
          <p className="mt-1 max-w-2xl text-[var(--muted)]">{tool.description}</p>
        </div>
      </div>

      <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--muted)]">
        🔒 Processed locally — nothing is uploaded
      </div>

      <div className="mt-6">{children}</div>
    </div>
  );
}
