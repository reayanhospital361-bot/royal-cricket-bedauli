"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const MENU_GROUPS = [
  [{ label: "My Account", href: "/login", icon: "👤" }],
  [
    { label: "Browse Series", href: "/tournaments", icon: "🏆" },
    { label: "Browse Team", href: "/teams", icon: "👥" },
    { label: "Browse Player", href: "/players", icon: "🏏" },
  ],
  [
    { label: "Schedule", href: "/matches", icon: "📅" },
    { label: "Archives & Scorecards", href: "/scorecards", icon: "🕒" },
  ],
  [
    { label: "Points Table", href: "/points-table", icon: "📊" },
    { label: "Live Score", href: "/live-score", icon: "🔴" },
    { label: "Live Stream", href: "/live-stream", icon: "📺" },
  ],
  [
    { label: "Videos & Photos", href: "/videos", icon: "🎬" },
    { label: "Rankings", href: "/rankings", icon: "📈" },
    { label: "Records", href: "/records", icon: "🏅" },
  ],
  [
    { label: "Get Support", href: "/support", icon: "❓" },
    { label: "News", href: "/news", icon: "📰" },
    { label: "Services", href: "/services", icon: "📢" },
  ],
  [
    { label: "About Us", href: "/club-info", icon: "ℹ️" },
    { label: "Terms of Service", href: "/terms", icon: "📜" },
    { label: "Admin Panel", href: "/admin", icon: "⚙️" },
  ],
];

export default function MenuPage() {
  const router = useRouter();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const getSavedPrompt = () => (typeof window !== "undefined" ? (window as unknown as { __deferredInstallPrompt?: BeforeInstallPromptEvent }).__deferredInstallPrompt || null : null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleGetApp() {
    const promptEvent = installPrompt || getSavedPrompt();
    if (promptEvent) {
      await promptEvent.prompt();
      setInstallPrompt(null);
      (window as unknown as { __deferredInstallPrompt?: BeforeInstallPromptEvent }).__deferredInstallPrompt = undefined;
    } else {
      setShowGuide(true);
    }
  }

  return (
    <main className="min-h-screen bg-[#e5e7eb] pb-20 text-slate-900">
      <header className="sticky top-0 z-40 bg-[#009270] px-4 py-3.5 text-white shadow-sm">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <span className="text-lg font-extrabold tracking-wide">Menu</span>
          <button type="button" onClick={() => router.back()} aria-label="Close Menu" className="px-1 text-xl font-bold text-white">
            ✕
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-2xl pt-0.5">
        <div className="mb-2.5 bg-white shadow-sm">
          <button
            type="button"
            onClick={handleGetApp}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-sm font-bold text-[#009270] hover:bg-emerald-50"
          >
            <span className="flex items-center gap-3.5">
              <span className="w-5 text-center text-base">📱</span>
              <span>Get App (Install Royal Cricket)</span>
            </span>
            <span className="rounded-full bg-[#009270] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
              INSTALL
            </span>
          </button>
        </div>

        {MENU_GROUPS.map((group, idx) => (
          <div key={idx} className="mb-2.5 bg-white shadow-sm">
            {group.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3.5 border-b border-slate-100 px-4 py-3.5 text-sm font-medium text-slate-800 last:border-b-0 hover:bg-slate-50"
              >
                <span className="w-5 text-center text-base">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </div>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h2 className="text-base font-extrabold text-slate-900">📱 Install Royal Cricket App</h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              <strong>Android (Chrome):</strong> Upar right corner mein <strong>⋮ (3 dots)</strong> par tap karein aur <strong>&quot;Install app&quot;</strong> ya <strong>&quot;Add to Home screen&quot;</strong> select karein.
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              <strong>iPhone (Safari):</strong> Neeche <strong>Share</strong> icon par tap karein aur <strong>&quot;Add to Home Screen&quot;</strong> select karein.
            </p>
            <button type="button" onClick={() => setShowGuide(false)} className="mt-4 w-full rounded bg-[#009270] py-2 text-xs font-bold text-white">
              OK, Got It
            </button>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-5 py-1.5 text-center text-[11px] font-medium text-slate-600">
          <Link href="/" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏠</span><span>Home</span></Link>
          <Link href="/matches" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏏</span><span>Matches</span></Link>
          <Link href="/tournaments" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">🏆</span><span>Series</span></Link>
          <Link href="/videos" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">▶️</span><span>Videos</span></Link>
          <Link href="/news" className="flex flex-col items-center gap-0.5 hover:text-[#009270]"><span className="text-base">📰</span><span>News</span></Link>
        </div>
      </nav>
    </main>
  );
}
