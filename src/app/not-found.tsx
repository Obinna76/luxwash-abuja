import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-linear-to-b from-white to-brand-50 px-4 text-center">
      <div>
        <div className="mb-6 flex justify-center"><Logo /></div>
        <p className="text-6xl font-extrabold text-brand-700">404</p>
        <h1 className="mt-2 text-xl font-extrabold text-brand-900">This page could not be found</h1>
        <p className="mt-1 text-sm text-brand-900/60">The link may be old or mistyped.</p>
        <Link href="/" className="whitespace-nowrap mt-6 inline-block rounded-full bg-brand-700 px-4 py-2.5 text-sm font-bold text-white">
          Back to home
        </Link>
      </div>
    </main>
  );
}
