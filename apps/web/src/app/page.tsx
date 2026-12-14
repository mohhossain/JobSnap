import { productConfig } from '@jobsnap/core';
import { foundationTokens } from '@jobsnap/design-tokens';

export default function FoundationPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-6 p-8">
      <p className="text-sm font-semibold uppercase tracking-widest">
        Phase 0 · Technical foundation
      </p>
      <h1 className="text-4xl font-bold tracking-tight">{productConfig.name}</h1>
      <p className="text-lg leading-relaxed">
        The web foundation is running. Product screens and the visual identity begin in Phase 1.
      </p>
      <p className="text-base leading-relaxed">
        This starter verifies Next.js, Tailwind CSS, TypeScript, and shared workspace packages.
      </p>
      <a
        className="flex w-fit items-center text-base font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4"
        style={{ minHeight: foundationTokens.minimumTouchTarget }}
        href="/api/health"
      >
        View application health
      </a>
      <p className="text-sm text-neutral-700">{productConfig.company}</p>
    </main>
  );
}
