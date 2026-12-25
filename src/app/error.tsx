"use client";

import Link from "next/link";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-linear-to-b from-white to-brand-50 px-4 text-center">
      <div>
        <h1 className="text-xl font-extrabold text-brand-900">Something went wrong</h1>
        <p className="mt-1 text-sm text-brand-900/60">Please try again. If it keeps happening, call 0701 407 3457.</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={reset} className="whitespace-nowrap rounded-full bg-brand-700 px-4 py-2.5 text-sm font-bold text-white">Try again</button>
          <Link href="/" className="whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-sm font-bold text-brand-700 shadow-card">Home</Link>
        </div>
      </div>
    </main>
  );
}
