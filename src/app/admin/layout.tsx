"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { auth } from "@/lib/firebase";

const navigation = [
  { label: "Dashboard", href: "/admin/dashboard", icon: "⌂" },
  { label: "Tournaments", href: "/admin/tournaments", icon: "🏆" },
  { label: "Teams & Players", href: "/admin/teams", icon: "👥" },
  { label: "Live Scoring", href: "/admin/live-scoring", icon: "🔴" },
  { label: "Live Stream", href: "/admin/live-stream", icon: "📺" },
  { label: "Matches", href: "/admin/matches", icon: "🏏" },
  { label: "Player Profiles", href: "/admin/player-profiles", icon: "🧑" },
  { label: "Scorecards", href: "/admin/scorecards", icon: "📋" },
  { label: "Points Table", href: "/admin/points-table", icon: "📊" },
  { label: "News & Alerts", href: "/admin/news", icon: "📰" },
  { label: "Videos", href: "/admin/videos", icon: "🎬" },
  { label: "Club Information", href: "/admin/club-info", icon: "🏏" },
  { label: "Poster Maker", href: "/admin/poster-maker", icon: "🎨" },
  { label: "Gemini AI", href: "/admin/ai-tools", icon: "🤖" },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const isLoginPage = pathname === "/admin";

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setChecking(false);

      if (!currentUser) {
        router.replace("/admin");
      }
    });

    return () => unsubscribe();
  }, [isLoginPage, router]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await signOut(auth);
    router.replace("/admin");
  }

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (checking || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef2f7]">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-[#102b60] border-t-[#ffd43b]" />
          <p className="mt-4 text-sm font-bold text-[#102b60]">
            Loading Admin Panel...
          </p>
        </div>
      </div>
    );
  }

  const currentPage =
    navigation.find((item) => pathname === item.href)?.label || "Admin Panel";

  return (
    <div id="rcb-admin-shell" className="min-h-screen bg-[#eef2f7] text-[#172b4d]">
      <style id="rcb-dashboard-fix-style" dangerouslySetInnerHTML={{ __html: "html body #rcb-admin-shell main[data-rcb-path^=\"/admin/dashboard\"] :is(h1,h2,h3,h4),html body.is-admin-route #rcb-admin-shell main[data-rcb-path^=\"/admin/dashboard\"] :is(h1,h2,h3,h4),html body #rcb-admin-shell main .bg-white :is(h1,h2,h3,h4),html body.is-admin-route #rcb-admin-shell main .bg-white :is(h1,h2,h3,h4),html body.is-admin-route #rcb-admin-shell main[data-rcb-path^=\"/admin/dashboard\"] :is(.text-white,.text-slate-100):not(button){color:#102448!important;-webkit-text-fill-color:#102448!important;opacity:1!important;}html body #rcb-admin-shell main :is(.bg-slate-900,.bg-slate-800,.bg-blue-600,.bg-blue-700,.bg-emerald-600,.bg-red-600,[class*=\"bg-[#0\"],[class*=\"bg-[#1\"]) :is(h1,h2,h3,h4,p,span,.text-white),html body.is-admin-route #rcb-admin-shell main :is(.bg-slate-900,.bg-slate-800,.bg-blue-600,.bg-blue-700,.bg-emerald-600,.bg-red-600,[class*=\"bg-[#0\"],[class*=\"bg-[#1\"]) :is(h1,h2,h3,h4,p,span,.text-white){color:#fff!important;-webkit-text-fill-color:#fff!important;}" }} />
      <style id="rcb-sidebar-fix-style" dangerouslySetInnerHTML={{ __html: "html body #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"0\"], html body #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"0\"] span[data-rcb-lbl=\"0\"], html body.is-admin-route #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"0\"], html body.is-admin-route #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"0\"] span[data-rcb-lbl=\"0\"] {   color: #ffffff !important; -webkit-text-fill-color: #ffffff !important; opacity: 1 !important; visibility: visible !important; } html body #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"1\"], html body #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"1\"] span[data-rcb-lbl=\"1\"], html body.is-admin-route #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"1\"], html body.is-admin-route #rcb-admin-shell nav[data-rcb-sidebar=\"1\"] a[data-rcb-active=\"1\"] span[data-rcb-lbl=\"1\"] {   color: #102448 !important; -webkit-text-fill-color: #102448 !important; opacity: 1 !important; visibility: visible !important; }" }} />
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[255px] flex-col bg-gradient-to-b from-[#061538] to-[#0d2b6b] text-white shadow-xl lg:flex">
        <Link
          href="/admin/dashboard"
          className="flex h-[76px] items-center gap-3 border-b border-white/10 px-5"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#ffd43b] text-2xl text-[#071b42]">
            🏏
          </div>
          <div>
            <p className="text-sm font-black tracking-wide">ROYAL CRICKET</p>
            <p className="text-xs font-bold text-[#ffd43b]">BEDAULI ADMIN</p>
          </div>
        </Link>

        <div className="px-5 pb-3 pt-6 text-[10px] font-black uppercase tracking-[2px] text-blue-200/60">
          Main Navigation
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-5" data-rcb-sidebar="1">
          {navigation.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                pathname.startsWith(item.href + "/"));

            return (
              <Link
                key={item.href} style={{ color: active ? "#102448" : "#ffffff" }} data-rcb-active={active ? "1" : "0"}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold transition ${
                  active
                    ? "bg-[#ffd43b] text-[#102448] shadow-lg"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="w-6 text-center text-lg">{item.icon}</span>
                <span data-rcb-lbl={active ? "1" : "0"} style={{ color: active ? "#102448" : "#ffffff", opacity: 1 }}>{item.label}</span>
                {active && <span className="ml-auto">›</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link
            href="/"
            className="mb-3 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-bold text-blue-100 hover:bg-white/10"
          >
            <span>🌐</span> Visit Public Website
          </Link>
          <button
            onClick={handleLogout}
            className="w-full rounded-xl border border-white/20 px-4 py-3 text-left text-sm font-bold text-white hover:bg-red-500/20"
          >
            ↪ Sign Out
          </button>
          <p className="mt-3 text-center text-[10px] text-blue-200/50">
            ROYAL CRICKET BEDAULI © 2026
          </p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[255px]">
        <header className="sticky top-0 z-30 flex h-[66px] items-center justify-between border-b border-[#dce3ed] bg-[#081b41] px-4 text-white shadow-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="rounded-lg border border-white/20 px-3 py-2 text-xl lg:hidden"
              aria-label="Toggle menu"
            >
              ☰
            </button>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#ffd43b]">
                Royal Cricket Bedauli
              </p>
              <h1 className="text-sm font-extrabold sm:text-base">
                {currentPage}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-xs font-bold text-green-300 sm:flex">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Admin Online
            </span>
            <div className="hidden max-w-[190px] truncate text-right sm:block">
              <p className="text-xs font-bold">{user.email}</p>
              <p className="text-[10px] text-[#ffd43b]">Administrator</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffd43b] font-black text-[#102448]">
              A
            </div>
          </div>
        </header>

        {menuOpen && (
          <div className="fixed inset-0 z-50 bg-[#061538] text-white lg:hidden">
            <div className="flex h-[66px] items-center justify-between border-b border-white/10 px-5">
              <span className="font-black text-[#ffd43b]">ROYAL CRICKET</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="text-3xl"
                aria-label="Close menu"
              >
                ×
              </button>
            </div>
            <nav className="space-y-1 overflow-y-auto p-4" data-rcb-sidebar="1">
              {navigation.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href} style={{ color: active ? "#102448" : "#ffffff" }} data-rcb-active={active ? "1" : "0"}
                    href={item.href}
                    className={`flex items-center gap-4 rounded-xl px-4 py-3 font-bold ${
                      active
                        ? "bg-[#ffd43b] text-[#102448]"
                        : "text-white hover:bg-white/10"
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    <span data-rcb-lbl={active ? "1" : "0"} style={{ color: active ? "#102448" : "#ffffff", opacity: 1 }}>{item.label}</span>
                  </Link>
                );
              })}
              <Link href="/" className="block rounded-xl px-4 py-3 font-bold text-blue-200">
                🌐 Visit Website
              </Link>
              <button
                onClick={handleLogout}
                className="mt-3 w-full rounded-xl bg-red-600 px-4 py-3 text-left font-bold"
              >
                ↪ Sign Out
              </button>
            </nav>
          </div>
        )}

        <main data-rcb-path={pathname} className="admin-content mx-auto min-h-[calc(100vh-66px)] max-w-[1440px] px-3 py-5 pb-24 sm:px-6 sm:py-7 lg:px-8 lg:pb-8">
          {children}
        </main>

        <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#071636] text-white shadow-[0_-5px_20px_rgba(0,0,0,0.15)] lg:hidden">
          {navigation.slice(0, 5).map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[62px] flex-col items-center justify-center gap-1 px-1 text-center ${
                  active ? "text-[#ffd43b]" : "text-blue-100"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span className="text-[9px] font-bold">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
