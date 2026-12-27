"use client";

import Link from "next/link";

export default function CricbuzzMenu() {
  return (
    <Link
      href="/menu"
      aria-label="Open Menu"
      className="flex h-9 w-9 items-center justify-center rounded-md text-white hover:bg-white/15"
    >
      <span className="text-xl leading-none">☰</span>
    </Link>
  );
}
