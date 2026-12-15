import { productConfig } from '@jobsnap/core';

export default function FoundationPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-[var(--js-space-xl)] p-[var(--js-size-screen-padding)]">
      <p className="foundation-label uppercase tracking-widest">Phase 0 · Technical foundation</p>
      <h1 className="foundation-title tracking-tight">{productConfig.name}</h1>
      <p className="foundation-body">The web foundation is running.</p>
      <p className="foundation-body">
        This starter verifies Next.js, Tailwind CSS, TypeScript, and shared workspace packages.
      </p>
      <a
        className="flex w-fit items-center foundation-link foundation-label underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        href="/api/health"
      >
        View application health
      </a>
      <p className="foundation-label text-[var(--js-color-text-secondary)]">
        {productConfig.company}
      </p>
    </main>
  );
}
