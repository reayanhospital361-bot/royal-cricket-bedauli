"use client";
import CricbuzzMenu from "@/components/CricbuzzMenu";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Home", "/"],
  ["Matches", "/matches"],
  ["Live Score", "/live-score"],
  ["Series", "/tournaments"],
  ["Points Table", "/points-table"],
  ["Teams", "/teams"],
  ["Players", "/players"],
  ["Scorecards", "/scorecards"],
  ["Records", "/records"],
  ["Videos", "/videos"],
  ["Club Info", "/club-info"],
  ["News", "/news"],
];

export function PublicNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      <div className="bg-[#007a5e] px-3 py-1.5 text-center text-[10px] font-bold tracking-[0.12em] text-white sm:text-xs">
          <CricbuzzMenu />
        ROYAL CRICKET BEDAULI • BEDAULI, KAPILVASTU, NEPAL
      </div>

      <div className="mx-auto flex max-w-[1180px] items-center justify-between gap-3 px-3 py-3 sm:px-5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <img
            src="/logo-sm.webp?v=5"
            alt="Royal Cricket Bedauli"
            width={256}
            height={171}
            fetchPriority="high"
            decoding="async"
            className="h-10 w-10 shrink-0 object-contain sm:h-12 sm:w-12"
           />
          <span className="min-w-0">
            <span className="block truncate text-base font-black leading-tight tracking-tight text-[#073b4c] sm:text-xl">
              ROYAL CRICKET
            </span>
            <span className="block text-[10px] font-black tracking-[0.28em] text-[#d69b10] sm:text-xs">
              BEDAULI
            </span>
            <span className="hidden text-[9px] font-semibold text-gray-500 sm:block">
              Bedauli, Kapilvastu, Nepal
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/live-score"
            className="hidden items-center rounded-md bg-red-600 px-3 py-2 text-xs font-black text-white shadow-sm transition hover:bg-red-700 sm:inline-flex"
          >
            <span className="mr-2 animate-pulse">●</span>
            LIVE SCORES
          </Link>
          <Link
            href="/admin"
            className="rounded-md bg-[#ffd43b] px-3 py-2 text-[10px] font-black text-[#174b1d] shadow-sm transition hover:bg-yellow-300 sm:px-4 sm:text-xs"
          >
            OWNER LOGIN
          </Link>
        </div>
      </div>

      <nav className="hidden border-y border-[#007a5e] bg-[#009270] md:block">
        <div className="mx-auto flex max-w-[1180px] items-center gap-1 overflow-x-auto px-3 py-1.5 sm:px-5">
          {links.map(([name, url]) => {
            const active =
              pathname === url ||
              (url !== "/" && pathname.startsWith(url + "/"));

            return (
              <Link
                key={url}
                href={url}
                className={`shrink-0 rounded px-3 py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-white text-[#007a5e] shadow-sm"
                    : "text-white hover:bg-[#007a5e]"
                }`}
              >
                {name}
              </Link>
            );
          })}
        </div>
      <Link href="/player-hub" className="font-semibold transition hover:text-amber-300">Player Hub</Link>
</nav>

      <nav className="border-b border-gray-200 bg-white md:hidden">
        <div className="flex items-center gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {links.map(([name, url]) => {
            const active =
              pathname === url ||
              (url !== "/" && pathname.startsWith(url + "/"));

            return (
              <Link
                key={url}
                href={url}
                className={`shrink-0 rounded-full px-3 py-2 text-[11px] font-extrabold ${
                  active
                    ? "bg-[#009270] text-white"
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {name}
              </Link>
            );
          })}
        </div>
      </nav>
    
          <a href="/login" className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#009270] shadow-sm hover:bg-emerald-50">Log In</a>
        </header>
  );
}

export function PublicShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#eef1ef] text-gray-900">
      <PublicNav />

      <main className="mx-auto min-h-[75vh] w-full max-w-[1180px] px-3 py-5 sm:px-5 md:py-7">
        <div className="mb-5 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
          <div className="h-1 bg-[#ffd43b]" />
          <div className="border-l-4 border-[#009270] px-4 py-4 sm:px-6">
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#009270]">
              ROYAL CRICKET BEDAULI
            </p>
            <h1 className="text-xl font-black text-[#173b32] sm:text-2xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs leading-5 text-gray-500 sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {children}
      </main>

      <footer className="mt-8 border-t-4 border-[#ffd43b] bg-[#007a5e] px-4 py-7 text-center text-white">
        <p className="text-base font-black tracking-wide">
          ROYAL CRICKET BEDAULI
        </p>
        <p className="mt-1 text-xs text-green-100">
          Bedauli, Kapilvastu, Nepal
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs font-semibold text-green-100">
          <Link href="/matches">Matches</Link>
          <Link href="/points-table">Points Table</Link>
          <Link href="/teams">Teams</Link>
          <Link href="/players">Players</Link>
          <Link href="/news">News</Link>
          <Link href="/videos">Videos</Link>
          <Link href="/admin">Admin</Link>
        </div>
        <p className="mt-4 text-[10px] text-green-200">
          © 2026 Royal Cricket Bedauli. All Rights Reserved.
        </p>
      </footer>
    </div>
  );
}
