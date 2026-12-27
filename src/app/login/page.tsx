"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { db } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [agreed, setAgreed] = useState(false);
  const [notRobot, setNotRobot] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPasswordStep, setShowPasswordStep] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);

  useEffect(() => {
    const auth = getAuth(db.app);
    return onAuthStateChanged(auth, (u) => setUser(u));
  }, []);

  const canContinue = agreed && notRobot && identifier.trim().length >= 3 && !loading;

  async function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!agreed) return setError("Kripya Privacy Notice aur Terms accept karein.");
    if (!notRobot) return setError("Kripya 'I'm not a robot' par tick karein.");
    const cleanId = identifier.trim();
    if (!cleanId) return setError("Email ID ya Mobile Number enter karein.");
    if (!showPasswordStep) return setShowPasswordStep(true);
    if (password.length < 6) return setError("Password kam se kam 6 characters ka hona chahiye.");

    const emailToUse = cleanId.includes("@")
      ? cleanId
      : `${cleanId.replace(/\D/g, "")}@royalcricketbedauli.app`;

    setLoading(true);
    try {
      const auth = getAuth(db.app);
      if (mode === "login") {
        await signInWithEmailAndPassword(auth, emailToUse, password);
      } else {
        await createUserWithEmailAndPassword(auth, emailToUse, password);
      }
      router.push("/");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Login fail ho gaya.";
      setError(msg.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    if (!agreed) return setError("Pehle Privacy Notice & Terms par tick karein.");
    setLoading(true);
    try {
      await signInWithPopup(getAuth(db.app), new GoogleAuthProvider());
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message.replace("Firebase: ", "") : "Google sign-in fail ho gaya.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#e5e7eb] text-slate-900 pb-20">
      <header className="bg-[#009270] px-4 py-3 text-white shadow-sm">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png?v=3" alt="Royal Cricket Bedauli" className="h-8 w-8 rounded-full border border-yellow-300 bg-white object-cover" />
            <span className="text-base font-black tracking-tight text-white">Royal Cricket Bedauli</span>
          </Link>
          <Link href="/" className="rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-[#009270]">HOME</Link>
        </div>
      </header>

      <div className="border-b border-slate-200 bg-white px-4 py-3.5">
        <label className="mx-auto flex max-w-md cursor-pointer items-center justify-center gap-2.5 text-xs text-slate-600">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="h-4 w-4 accent-[#009270]" />
          <span>
            I agree to the{" "}
            <button type="button" onClick={() => setLegalModal("privacy")} className="font-medium text-blue-600 underline">Privacy Notice</button>
            {" "}and{" "}
            <button type="button" onClick={() => setLegalModal("terms")} className="font-medium text-blue-600 underline">Terms of Service</button>
          </span>
        </label>
      </div>

      <div className="mx-auto max-w-md px-5 pt-7">
        {user ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-extrabold">{user.displayName || "Royal Cricket Member"}</h1>
            <p className="mt-1 text-xs text-slate-500">{user.email}</p>
            <div className="mt-5 flex flex-col gap-2.5">
              <Link href="/" className="w-full rounded bg-[#009270] py-2.5 text-sm font-bold text-white">Go to Live Scores</Link>
              <button type="button" onClick={() => signOut(getAuth(db.app))} className="w-full rounded border border-slate-300 py-2.5 text-sm font-bold">Log Out</button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="mb-5 text-center text-xl font-extrabold">{mode === "login" ? "Log In" : "Sign Up"}</h1>
            <form onSubmit={handleContinue} className="space-y-4">
              <input type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="Email Id/ Mobile Number" className="w-full rounded border border-slate-300 bg-white px-3.5 py-3 text-sm focus:border-[#009270] focus:outline-none" />
              {(showPasswordStep || mode === "signup") && (
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter Password (min 6 chars)" className="w-full rounded border border-slate-300 bg-white px-3.5 py-3 text-sm focus:border-[#009270] focus:outline-none" />
              )}
              <div className="mx-auto flex max-w-[304px] items-center justify-between rounded border border-slate-300 bg-[#f9f9f9] px-3.5 py-3 shadow-sm">
                <label className="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-800">
                  <input type="checkbox" checked={notRobot} onChange={(e) => setNotRobot(e.target.checked)} className="h-6 w-6 accent-[#009270]" />
                  <span>I&apos;m not a robot</span>
                </label>
                <span className="text-[10px] font-bold text-blue-600">✓ Verify</span>
              </div>
              {error && <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-center text-xs font-semibold text-red-700">{error}</div>}
              <button type="submit" disabled={loading} className={`w-full rounded py-3 text-sm font-bold text-white ${canContinue ? "bg-[#009270]" : "bg-[#7acbb3]"}`}>
                {loading ? "Please wait..." : mode === "login" ? "Continue" : "Create Account"}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-slate-700">
              {mode === "login" ? "Don't have an account? " : "Already have an account? "}
              <button type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setShowPasswordStep(true); setError(""); }} className="font-semibold text-blue-600 underline">
                {mode === "login" ? "Sign Up" : "Log In"}
              </button>
            </p>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-300" />
              <span className="text-xs font-semibold text-slate-500">OR</span>
              <div className="h-px flex-1 bg-slate-300" />
            </div>

            <div className="space-y-3">
              <button type="button" onClick={handleGoogleLogin} disabled={loading} className="w-full rounded-md border border-slate-800 bg-white py-2.5 text-sm font-bold text-slate-900 shadow-sm">
                G  Continue with Google
              </button>
              <button type="button" onClick={() => setError("Apple Sign-In jald hi available hoga. Abhi Google ya Email use karein.")} className="w-full rounded-md border border-slate-800 bg-white py-2.5 text-sm font-bold text-slate-900 shadow-sm">
                  Continue with Apple
              </button>
            </div>
          </>
        )}
      </div>

      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl">
            <h2 className="text-base font-extrabold">{legalModal === "privacy" ? "Privacy Notice" : "Terms of Service"}</h2>
            <p className="mt-2 text-xs text-slate-600">
              {legalModal === "privacy"
                ? "Royal Cricket Bedauli aapki login details sirf club account aur live updates ke liye use karta hai."
                : "Platform use karke aap Royal Cricket Bedauli ke tournament rules aur policies se agree karte hain."}
            </p>
            <button type="button" onClick={() => setLegalModal(null)} className="mt-4 w-full rounded bg-[#009270] py-2 text-xs font-bold text-white">Close</button>
          </div>
        </div>
      )}
    </main>
  );
}
