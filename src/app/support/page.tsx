"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { addDoc, collection, doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";

type ClubInfo = {
  name: string;
  location: string;
  ground: string;
  phone: string;
  whatsapp: string;
  email: string;
  president: string;
  presidentPhone: string;
  vicePresident: string;
  vicePresidentPhone: string;
  manager: string;
  managerPhone: string;
};

const DEFAULT_CLUB: ClubInfo = {
  name: "ROYAL CRICKET BEDAULI",
  location: "Bedauli, Kapilvastu, Nepal",
  ground: "Bedauli Cricket Ground",
  phone: "",
  whatsapp: "",
  email: "",
  president: "",
  presidentPhone: "",
  vicePresident: "",
  vicePresidentPhone: "",
  manager: "",
  managerPhone: "",
};

const FAQS = [
  {
    q: "Live score update nahi ho raha hai, kya karein?",
    a: "Page ko ek baar refresh karein. Agar match chal raha hai aur score ruka hua hai, toh niche diye gaye form ya phone number se club management ko inform karein.",
  },
  {
    q: "Apni team ya player ka naam kaise register karwayein?",
    a: "Tournament registration ke liye Club President ya Manager se phone/WhatsApp par sampark karein, ya niche message bhejein.",
  },
  {
    q: "Points Table ya Match Schedule mein galti ho toh?",
    a: "Match ka naam aur sahi detail niche Support Form mein bhej dein—admin turant verify karke update kar dega.",
  },
];

export default function PublicSupportPage() {
  const [info, setInfo] = useState<ClubInfo>(DEFAULT_CLUB);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("Live Score Issue");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, "settings", "clubInfo"), (snap) => {
      if (snap.exists()) setInfo({ ...DEFAULT_CLUB, ...(snap.data() as Partial<ClubInfo>) });
    });
    return () => unsub();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSending(true);
    setSent(false);
    try {
      await addDoc(collection(db, "support_messages"), {
        name: name.trim(),
        phone: phone.trim(),
        topic,
        message: message.trim(),
        status: "open",
        createdAt: Date.now(),
      });
      setName("");
      setPhone("");
      setMessage("");
      setSent(true);
    } catch {
      alert("Message send nahi ho saka. Dobara try karein.");
    } finally {
      setSending(false);
    }
  }

  const leaders = [
    { role: "President", name: info.president, phone: info.presidentPhone },
    { role: "Vice President", name: info.vicePresident, phone: info.vicePresidentPhone },
    { role: "Manager", name: info.manager, phone: info.managerPhone },
  ].filter((l) => l.name || l.phone);

  return (
    <main className="min-h-screen bg-[#f2f5f7] pb-24">
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#009270] px-4 py-3 shadow-md">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#fef08a" }}>
            ROYAL CRICKET BEDAULI
          </p>
          <h1 className="text-base font-black" style={{ color: "#ffffff" }}>
            🎧 Support & Help Desk
          </h1>
        </div>
        <Link
          href="/"
          className="rounded-full bg-white px-4 py-1.5 text-xs font-black shadow-sm"
          style={{ color: "#007a5e" }}
        >
          Home
        </Link>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-3 pt-4">
        {/* Hero Help Banner */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 bg-gradient-to-r from-[#009270] via-[#0b2a5b] to-[#eab308]" />
          <div className="p-4">
            <h2 className="text-base font-black" style={{ color: "#0f172a" }}>
              Website & Tournament Assistance
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: "#475569" }}>
              Live score, match schedule, team registration ya points table mein koi bhi dikkat ho toh niche diye gaye options se club management se sampark karein.
            </p>

            {/* Quick Contact Buttons */}
            <div className="mt-3 flex flex-wrap gap-2">
              {info.phone && (
                <a
                  href={`tel:${info.phone}`}
                  className="rounded-xl bg-[#009270] px-3.5 py-2 text-xs font-black shadow-sm"
                  style={{ color: "#ffffff" }}
                >
                  📞 Call Club
                </a>
              )}
              {info.whatsapp && (
                <a
                  href={
                    info.whatsapp.startsWith("http")
                      ? info.whatsapp
                      : `https://wa.me/${info.whatsapp.replace(/\D/g, "")}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#16a34a] px-3.5 py-2 text-xs font-black shadow-sm"
                  style={{ color: "#ffffff" }}
                >
                  💬 WhatsApp
                </a>
              )}
              {info.email && (
                <a
                  href={`mailto:${info.email}`}
                  className="rounded-xl bg-[#0b2a5b] px-3.5 py-2 text-xs font-black shadow-sm"
                  style={{ color: "#ffffff" }}
                >
                  ✉️ Email Us
                </a>
              )}
              <Link
                href="/club-info"
                className="rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-black"
                style={{ color: "#0f172a" }}
              >
                🏏 Full Club Info →
              </Link>
            </div>
          </div>
        </section>

        {/* Club Management Direct Contacts */}
        {leaders.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-black uppercase tracking-wider" style={{ color: "#0b2a5b" }}>
              👥 Club Management Contacts
            </h3>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {leaders.map((l) => (
                <div key={l.role} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-black uppercase tracking-wider" style={{ color: "#007a5e" }}>
                    {l.role}
                  </p>
                  <p className="mt-0.5 text-sm font-black" style={{ color: "#0f172a" }}>
                    {l.name || "—"}
                  </p>
                  {l.phone && (
                    <a
                      href={`tel:${l.phone}`}
                      className="mt-2 inline-block rounded-lg bg-[#009270] px-2.5 py-1 text-[11px] font-bold"
                      style={{ color: "#ffffff" }}
                    >
                      📞 {l.phone}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Send Support Message Form */}
        <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-xs font-black uppercase tracking-wider" style={{ color: "#007a5e" }}>
            ✉️ Send a Message / Report Issue
          </h3>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aapka Naam *"
              required
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#009270]"
              style={{ color: "#0f172a" }}
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone / WhatsApp Number"
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#009270]"
              style={{ color: "#0f172a" }}
            />
          </div>

          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-bold outline-none focus:border-[#009270]"
            style={{ color: "#0f172a" }}
          >
            <option>Live Score Issue</option>
            <option>Team / Player Registration</option>
            <option>Match Schedule / Points Table</option>
            <option>General Inquiry</option>
          </select>

          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Apni dikkat ya sawal yahan likhein *"
            required
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-semibold outline-none focus:border-[#009270]"
            style={{ color: "#0f172a" }}
          />

          {sent && (
            <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-black" style={{ color: "#007a5e" }}>
              ✅ Aapka message club management tak pahunch gaya hai!
            </p>
          )}

          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-xl bg-[#009270] py-2.5 text-xs font-black uppercase tracking-wider shadow-sm disabled:opacity-50"
            style={{ color: "#ffffff" }}
          >
            {sending ? "Sending..." : "Submit Request"}
          </button>
        </form>

        {/* Quick FAQs */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-4 py-3">
            <h3 className="text-xs font-black uppercase tracking-wider" style={{ color: "#0b2a5b" }}>
              ❓ Quick Help (FAQs)
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-2 text-left text-xs font-black"
                    style={{ color: "#0f172a" }}
                  >
                    <span>{item.q}</span>
                    <span style={{ color: "#007a5e" }}>{isOpen ? "▲" : "▼"}</span>
                  </button>
                  {isOpen && (
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: "#475569" }}>
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Footer Club Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
          <p className="text-xs font-black" style={{ color: "#0f172a" }}>🏏 {info.name}</p>
          <p className="mt-0.5 text-[11px] font-bold" style={{ color: "#007a5e" }}>📍 {info.location}</p>
          <p className="mt-0.5 text-[11px]" style={{ color: "#64748b" }}>🏟️ {info.ground || "Bedauli Cricket Ground"}</p>
        </section>
      </div>
    </main>
  );
}
