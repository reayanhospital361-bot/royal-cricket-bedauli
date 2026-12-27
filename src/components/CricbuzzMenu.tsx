"use client";

import { useState } from "react";
import Link from "next/link";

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
    { label: "About Us (Club Info)", href: "/club-info", icon: "ℹ️" },
    { label: "Admin Panel", href: "/admin", icon: "⚙️" },
  ],
];

export default function CricbuzzMenu() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open Menu"
        className="flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/15"
      >
        <span className="text-xl leading-none">☰</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex">
          <div className="flex h-full w-[82%] max-w-[320px] flex-col bg-[#e5e7eb] text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between bg-[#009270] px-4 py-3.5 text-white">
              <span className="text-lg font-extrabold tracking-wide">Menu</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Menu"
                className="px-1 text-xl font-bold text-white"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto pb-8">
              {MENU_GROUPS.map((group, idx) => (
                <div key={idx} className="mb-2.5 bg-white shadow-sm">
                  {group.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3.5 border-b border-slate-100 px-4 py-3.5 text-sm font-medium text-slate-800 last:border-b-0 hover:bg-slate-50"
                    >
                      <span className="w-5 text-center text-base">{item.icon}</span>
                      <span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div
            onClick={() => setOpen(false)}
            className="flex-1 bg-black/55 backdrop-blur-[1px]"
          />
        </div>
      )}
    </>
  );
}
