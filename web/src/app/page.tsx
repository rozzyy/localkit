import Link from "next/link";
import { TOOLS } from "@/lib/tools";

export default function Home() {
  return (
    <div>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pt-16 pb-10 text-center">
        <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--muted)]">
          🔒 100% in your browser · no upload · no tracking
        </div>
        <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">
          File tools that <span className="brand-text">never upload</span> your files
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-[var(--muted)]">
          Compress, resize &amp; convert images and merge PDFs — processed entirely on your
          device with Rust + WebAssembly. Fast, free, no limits, works offline.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/compress-image"
            className="rounded-xl brand-gradient px-5 py-3 font-medium text-white shadow-sm"
          >
            Compress an image
          </Link>
          <Link
            href="/merge-pdf"
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3 font-medium hover:border-[var(--brand)]"
          >
            Merge PDFs
          </Link>
        </div>
      </section>

      {/* Tool grid */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t) => (
            <Link
              key={t.slug}
              href={`/${t.slug}`}
              className="card group p-5 transition hover:-translate-y-0.5 hover:border-[var(--brand)]"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--brand)]/10 text-xl">
                  {t.icon}
                </span>
                <div>
                  <h3 className="font-semibold">{t.name}</h3>
                  <span className="text-xs text-[var(--muted)]">{t.category}</span>
                </div>
              </div>
              <p className="mt-3 text-sm text-[var(--muted)]">{t.tagline}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-center text-2xl font-bold">How it works</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {[
            ["1", "Drop your file", "Pick or drag a file in. It stays on your device."],
            ["2", "Processed locally", "Rust-powered WebAssembly does the work in your browser."],
            ["3", "Download", "Save the result. Nothing was ever sent to a server."],
          ].map(([n, title, body]) => (
            <div key={n} className="card p-6">
              <div className="mb-3 grid h-9 w-9 place-items-center rounded-full brand-gradient font-semibold text-white">
                {n}
              </div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why private */}
      <section className="mx-auto max-w-3xl px-4 pb-16 text-center">
        <h2 className="text-2xl font-bold">Why it&apos;s actually private</h2>
        <p className="mt-3 text-[var(--muted)]">
          Most online file tools upload your file to their servers. LocalKit has no upload
          endpoint at all — the entire tool is compiled to WebAssembly and runs in your
          browser tab. Open your browser&apos;s Network tab while you use it: you&apos;ll see
          your file is never sent anywhere.
        </p>
      </section>
    </div>
  );
}
