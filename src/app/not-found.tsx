import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f3f7f5] px-4">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-lg">
        <div className="mb-4 text-7xl font-black text-[#009270]">404</div>

        <h1 className="text-2xl font-black text-[#082b25]">
          Page Not Found
        </h1>

        <p className="mt-3 text-sm leading-6 text-gray-600">
          Sorry! The page you are looking for does not exist or may have moved.
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-[#009270] px-6 py-3 text-sm font-bold text-white hover:bg-[#007a5e]"
          >
            Go to Home
          </Link>

          <Link
            href="/live-score"
            className="rounded-lg border border-[#009270] px-6 py-3 text-sm font-bold text-[#009270] hover:bg-green-50"
          >
            Live Score
          </Link>
        </div>

        <p className="mt-8 text-xs font-bold tracking-widest text-gray-400">
          ROYAL CRICKET BEDAULI
        </p>
        <p className="mt-1 text-xs text-gray-400">
          Bedauli, Kapilvastu, Nepal
        </p>
      </div>
    </main>
  );
}
