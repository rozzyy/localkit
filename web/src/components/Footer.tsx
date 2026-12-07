export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-[var(--muted)] sm:flex-row">
        <p>
          🔒 Your files never leave your device — everything runs locally in your browser.
        </p>
        <div className="flex items-center gap-4">
          <span>Built with Rust + WebAssembly</span>
          <a
            href="https://github.com/rozzyy/localkit"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--fg)]"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
