"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type Stats = {
  matches: number;
  teams: number;
  players: number;
  tournaments: number;
  live: number;
  upcoming: number;
  completed: number;
};

const initialStats: Stats = {
  matches: 0,
  teams: 0,
  players: 0,
  tournaments: 0,
  live: 0,
  upcoming: 0,
  completed: 0,
};

const cards = [
  {
    icon: "🏆",
    title: "Tournament Management",
    detail: "Create tournaments, manage formats and playoff stages.",
    href: "/admin/tournaments",
    color: "from-blue-600 to-blue-800",
    light: "bg-blue-50",
  },
  {
    icon: "👥",
    title: "Team Management",
    detail: "Manage registered teams and their players.",
    href: "/admin/teams",
    color: "from-emerald-500 to-emerald-700",
    light: "bg-emerald-50",
  },
  {
    icon: "🔴",
    title: "Live Scoring",
    detail: "Manage ball-by-ball scores and match innings.",
    href: "/admin/live-scoring",
    color: "from-orange-500 to-red-600",
    light: "bg-orange-50",
  },
  {
    icon: "🏏",
    title: "Match Management",
    detail: "Create, edit and manage cricket matches.",
    href: "/admin/matches",
    color: "from-purple-500 to-purple-800",
    light: "bg-purple-50",
  },
  {
    icon: "📋",
    title: "Scorecards",
    detail: "View batting, bowling and match scorecards.",
    href: "/admin/scorecards",
    color: "from-cyan-500 to-cyan-800",
    light: "bg-cyan-50",
  },
  {
    icon: "📊",
    title: "Points Table",
    detail: "View standings, points and net run rate.",
    href: "/admin/points-table",
    color: "from-amber-500 to-orange-700",
    light: "bg-amber-50",
  },
  {
    icon: "📰",
    title: "News & Alerts",
    detail: "Publish and manage cricket club news.",
    href: "/admin/news",
    color: "from-pink-500 to-rose-700",
    light: "bg-pink-50",
  },
  {
    icon: "🎬",
    title: "Video Management",
    detail: "Add, edit and publish cricket videos.",
    href: "/admin/videos",
    color: "from-indigo-500 to-indigo-800",
    light: "bg-indigo-50",
  },
  {
    icon: "🧑",
    title: "Player Profiles",
    detail: "Manage player profiles and information.",
    href: "/admin/player-profiles",
    color: "from-teal-500 to-teal-800",
    light: "bg-teal-50",
  },
  {
    icon: "🎨",
    title: "Poster Maker",
    detail: "Manage player profiles and information.",
    href: "/admin/poster-maker",
    color: "from-teal-500 to-teal-800",
    light: "bg-teal-50",
  },
  {
    icon: "🤖",
    title: "Gemini AI",
    detail: "Manage player profiles and information.",
    href: "/admin/ai-tools",
    color: "from-teal-500 to-teal-800",
    light: "bg-teal-50",
  },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(initialStats);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let matchesLoaded = false;
    let teamsLoaded = false;
    let tournamentsLoaded = false;

    const updateLoading = () => {
      if (matchesLoaded && teamsLoaded && tournamentsLoaded) {
        setLoading(false);
      }
    };

    const stopMatches = onSnapshot(
      collection(db, "publicMatches"),
      (snapshot) => {
        const allMatches = snapshot.docs.map((item) => item.data());

        setStats((previous) => ({
          ...previous,
          matches: allMatches.length,
          live: allMatches.filter((m) => m.status === "Live").length,
          upcoming: allMatches.filter((m) => m.status === "Upcoming").length,
          completed: allMatches.filter((m) => m.status === "Completed").length,
        }));

        matchesLoaded = true;
        updateLoading();
      },
      (error) => {
        console.error("Dashboard matches error:", error);
        matchesLoaded = true;
        updateLoading();
      }
    );

    const stopTeams = onSnapshot(
      collection(db, "teams"),
      (snapshot) => {
        let playerCount = 0;

        snapshot.docs.forEach((item) => {
          const data = item.data();
          if (Array.isArray(data.players)) {
            playerCount += data.players.length;
          }
        });

        setStats((previous) => ({
          ...previous,
          teams: snapshot.size,
          players: playerCount,
        }));

        teamsLoaded = true;
        updateLoading();
      },
      (error) => {
        console.error("Dashboard teams error:", error);
        teamsLoaded = true;
        updateLoading();
      }
    );

    const stopTournaments = onSnapshot(
      collection(db, "tournaments"),
      (snapshot) => {
        setStats((previous) => ({
          ...previous,
          tournaments: snapshot.size,
        }));

        tournamentsLoaded = true;
        updateLoading();
      },
      (error) => {
        console.error("Dashboard tournaments error:", error);
        tournamentsLoaded = true;
        updateLoading();
      }
    );

    return () => {
      stopMatches();
      stopTeams();
      stopTournaments();
    };
  }, []);

  const statCards = [
    {
      title: "TOTAL MATCHES",
      value: stats.matches,
      icon: "🏏",
      color: "from-blue-600 to-blue-800",
    },
    {
      title: "TOTAL TEAMS",
      value: stats.teams,
      icon: "👥",
      color: "from-emerald-500 to-emerald-700",
    },
    {
      title: "REGISTERED PLAYERS",
      value: stats.players,
      icon: "🧑",
      color: "from-purple-500 to-purple-800",
    },
    {
      title: "TOTAL TOURNAMENTS",
      value: stats.tournaments,
      icon: "🏆",
      color: "from-orange-500 to-orange-700",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative min-h-[230px] overflow-hidden rounded-2xl bg-[#071a3d] shadow-xl">
        <div className="absolute inset-0 bg-gradient-to-r from-[#061538] via-[#0c2e64] to-[#087b68] opacity-95" style={{ backgroundImage: "linear-gradient(120deg, rgba(11, 29, 64, 0.78), rgba(0, 122, 94, 0.70)), url(https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1400&q=80)", backgroundSize: "cover", backgroundPosition: "center" }} />
        <div className="absolute -right-8 -top-16 text-[230px] opacity-[0.09]">
          🏏
        </div>
        <div className="relative z-10 max-w-3xl px-5 py-8 text-white sm:px-9 sm:py-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ffd43b]/40 bg-[#ffd43b]/10 px-3 py-1 text-[10px] font-black uppercase tracking-[2px] text-[#ffd43b]">
            ★ Official Club Administration
          </div>
          <h2 className="mt-4 text-2xl font-black leading-tight text-white sm:text-4xl" style={{ color: "#ffffff" }}>
            <span data-rcb-hero-title="1" style={{ color: "#ffffff", WebkitTextFillColor: "#ffffff", textShadow: "0 2px 10px rgba(0,0,0,0.45)" }}>ROYAL CRICKET BEDAULI</span>
          </h2>
          <p className="mt-2 text-sm font-semibold text-blue-100 sm:text-base">
            Welcome to Your Admin Control Center
          </p>
          <p className="mt-2 max-w-xl text-xs leading-6 text-blue-100/80 sm:text-sm">
            Manage tournaments, teams, players, matches and live cricket
            scoring from one professional platform.
          </p>
          <Link
            href="/admin/live-scoring"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#ffd43b] px-5 py-3 text-xs font-black text-[#102448] shadow-lg transition hover:bg-yellow-300"
          >
            🏏 OPEN LIVE SCORING →
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[2px] text-[#087b68]">
              Live Firebase Data
            </p>
            <h2 className="mt-1 text-xl font-black text-[#102448] sm:text-2xl">
              Club Statistics
            </h2>
          </div>
          <span className="flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-2 text-[10px] font-black text-green-700">
            <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />
            LIVE UPDATING
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {statCards.map((item) => (
            <div
              key={item.title}
              className="overflow-hidden rounded-2xl border border-[#dce3ed] bg-white shadow-sm"
            >
              <div className={`h-1.5 bg-gradient-to-r ${item.color}`} />
              <div className="flex items-center justify-between gap-2 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="text-[9px] font-black tracking-wide text-gray-500 sm:text-[10px]">
                    {item.title}
                  </p>
                  <p className="mt-2 text-2xl font-black tabular-nums text-[#102448] sm:text-3xl">
                    {loading ? "..." : item.value.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-1 text-[9px] font-semibold text-gray-400">
                    Firebase Records
                  </p>
                </div>
                <div className="text-2xl sm:text-4xl">{item.icon}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-[#dce3ed] bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-[#087b68]">
              Match Center
            </p>
            <h3 className="mt-1 text-base font-black text-[#102448]">
              Match Status Overview
            </h3>
          </div>
          <Link href="/admin/matches" className="text-[10px] font-black text-[#087b68]">
            VIEW MATCHES →
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl bg-red-50 p-3 text-center">
            <p className="text-[9px] font-black text-red-600">LIVE</p>
            <p className="mt-1 text-2xl font-black text-red-700">
              {loading ? "..." : stats.live}
            </p>
          </div>
          <div className="rounded-xl bg-blue-50 p-3 text-center">
            <p className="text-[9px] font-black text-blue-600">UPCOMING</p>
            <p className="mt-1 text-2xl font-black text-blue-700">
              {loading ? "..." : stats.upcoming}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-center">
            <p className="text-[9px] font-black text-emerald-600">COMPLETED</p>
            <p className="mt-1 text-2xl font-black text-emerald-700">
              {loading ? "..." : stats.completed}
            </p>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <p className="text-[10px] font-black uppercase tracking-[2px] text-[#087b68]">
            Administration
          </p>
          <h2 className="mt-1 text-xl font-black text-[#102448] sm:text-2xl">
            Management Dashboard
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className="group overflow-hidden rounded-2xl border border-[#dce3ed] bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl"
            >
              <div className={`h-1.5 bg-gradient-to-r ${card.color}`} />
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${card.light} text-2xl`}>
                    {card.icon}
                  </div>
                  <span className="text-xl font-black text-gray-300 transition group-hover:translate-x-1 group-hover:text-[#087b68]">
                    →
                  </span>
                </div>
                <h3 className="mt-4 text-base font-black text-[#102448]">
                  {card.title}
                </h3>
                <p className="mt-2 min-h-[40px] text-xs leading-5 text-gray-500">
                  {card.detail}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                  <span className="text-[10px] font-black tracking-wide text-[#087b68]">
                    OPEN MANAGEMENT
                  </span>
                  <span className="text-xs font-black text-[#087b68]">→</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#dce3ed] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-black text-[#102448]">
            ⚡ QUICK ACTIONS
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href="/admin/matches" className="rounded-xl bg-blue-50 p-4 text-center text-xs font-black text-blue-800 hover:bg-blue-100">
              ➕ Create Match
            </Link>
            <Link href="/admin/teams" className="rounded-xl bg-emerald-50 p-4 text-center text-xs font-black text-emerald-800 hover:bg-emerald-100">
              👥 Manage Teams
            </Link>
            <Link href="/admin/tournaments" className="rounded-xl bg-amber-50 p-4 text-center text-xs font-black text-amber-800 hover:bg-amber-100">
              🏆 Add Tournament
            </Link>
            <Link href="/admin/news" className="rounded-xl bg-pink-50 p-4 text-center text-xs font-black text-pink-800 hover:bg-pink-100">
              📰 Publish News
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-[#dce3ed] bg-white p-5 shadow-sm">
          <h3 className="text-sm font-black text-[#102448]">
            🏟️ CLUB INFORMATION
          </h3>
          <div className="mt-4 flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#071a3d] text-3xl">
              🏏
            </div>
            <div>
              <p className="text-sm font-black text-[#087b68]">
                ROYAL CRICKET BEDAULI
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Bedauli, Kapilvastu, Nepal
              </p>
            </div>
          </div>
          <p className="mt-4 rounded-xl bg-[#f1f5f9] p-4 text-xs leading-6 text-gray-600">
            Official cricket club management portal. Maintain club records,
            organize tournaments, manage matches and publish updates to the
            public website.
          </p>
        </div>
      </section>

      <footer className="pb-2 pt-3 text-center text-[10px] font-semibold text-gray-400">
        © 2026 ROYAL CRICKET BEDAULI • BEDAULI, KAPILVASTU, NEPAL
      </footer>
    </div>
  );
}
