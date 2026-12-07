import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export default function Nav() {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={28} height={28} className="h-7 w-7" />
          <span>
            Local<span className="brand-text">Kit</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-[var(--muted)] sm:flex">
          {TOOLS.map((t) => (
            <Link key={t.slug} href={`/${t.slug}`} className="hover:text-[var(--fg)]">
              {t.name}
            </Link>
          ))}
        </nav>
        <a
          href="https://github.com/rozzyy/localkit"
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--surface)]"
        >
          GitHub
        </a>
      </div>
    </header>
  );
}
