"use client";

import { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
      router.replace("/admin/dashboard");
    } catch {
      setMessage("Login failed. Please check your email and password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#e9f0ed] px-4 py-8">
      <div className="absolute left-0 top-0 h-2 w-full bg-gradient-to-r from-[#007a5e] via-[#009270] to-[#ffd43b]" />

      <div className="pointer-events-none absolute -left-20 top-20 h-64 w-64 rounded-full bg-emerald-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-yellow-200/40 blur-3xl" />

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white bg-white shadow-2xl">
        <div className="bg-gradient-to-r from-[#08775f] to-[#009270] px-6 py-8 text-center text-white">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-white/30 bg-white text-5xl shadow-lg">
            🏏
          </div>
          <h1 className="mt-4 text-2xl font-black tracking-wide">
            ROYAL CRICKET
          </h1>
          <p className="mt-1 text-sm font-extrabold tracking-[3px] text-[#ffd43b]">
            BEDAULI
          </p>
          <p className="mt-3 text-xs text-emerald-50">
            Official Administrator Login
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5 p-6 sm:p-8">
          <div className="text-center">
            <h2 className="text-xl font-extrabold text-[#17345c]">
              Admin Panel Access
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Sign in to manage Royal Cricket Bedauli
            </p>
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-gray-700">
              Email Address
            </label>
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-[#009270] focus:bg-white focus:ring-2 focus:ring-emerald-100"
              placeholder="Enter admin email"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-bold text-gray-700">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 pr-16 text-sm text-gray-900 outline-none transition focus:border-[#009270] focus:bg-white focus:ring-2 focus:ring-emerald-100"
                placeholder="Enter admin password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#009270]"
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          {message && (
            <p className="rounded-lg bg-red-50 p-3 text-center text-xs font-semibold text-red-600">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#009270] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#007a5e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "PLEASE WAIT..." : "LOGIN TO ADMIN PANEL →"}
          </button>

          <p className="text-center text-[11px] text-gray-400">
            Secure access • Royal Cricket Bedauli
          </p>
        </form>
      </div>
    </main>
  );
}
